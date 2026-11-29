import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "jsr:@supabase/server@1";
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

export default {
  fetch: withSupabase({ auth: ["user"] }, async (req, ctx) => {
    try {
      if (ctx.authMode !== "user") return Response.json({error:"Se requiere una sesión de usuario."},{status:401});
      const { data: { user }, error: authError } = await ctx.supabase.auth.getUser();
      if (authError || !user?.id) return Response.json({error:"Sesión no válida."},{status:401});
      const { data: usuario, error: profileError } = await ctx.supabase.from("usuarios").select("id,activo").eq("id",user.id).single();
      if (profileError || !usuario?.activo) return Response.json({error:"Usuario no autorizado."},{status:403});
      const publicKey=Deno.env.get("VAPID_PUBLIC_KEY");
      const privateKey=Deno.env.get("VAPID_PRIVATE_KEY");
      const subject=Deno.env.get("VAPID_SUBJECT");
      if(!publicKey||!privateKey||!subject) return Response.json({error:"Falta configurar VAPID."},{status:500});
      let body: {accion?:string,cita_id?:string}={};
      try {body=await req.json()}catch{}
      if(body.accion==="nueva_cita") {
        const citaId=(body as {cita_id?:string}).cita_id;
        if(!citaId || !/^[0-9a-f-]{36}$/i.test(citaId)) return Response.json({error:"Identificador inválido."},{status:400});
        const {data:cita,error:citaError}=await ctx.supabase.from("citas").select("id,clienta_id,fecha,hora,estado").eq("id",citaId).single();
        if(citaError||!cita) return Response.json({error:"Cita no encontrada."},{status:404});
        const {data:clienta}=await ctx.supabase.from("clientas").select("nombre").eq("id",cita.clienta_id).maybeSingle();
        const {data:servicios}=await ctx.supabase.from("cita_servicios").select("nombre_servicio").eq("cita_id",citaId);
        const serviceKey=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
        const url=Deno.env.get("SUPABASE_URL");
        if(!serviceKey||!url) return Response.json({error:"Falta configuración de servicio."},{status:500});
        const admin=createClient(url,serviceKey,{auth:{persistSession:false,autoRefreshToken:false}});
        const {data:profiles}=await admin.from("usuarios").select("id,rol").eq("activo",true);
        // Durante las pruebas, el administrador recibe avisos; cuando la encargada
        // active su teléfono, será la única destinataria operativa.
        const encargadas=(profiles||[]).filter((x:any)=>x.rol==="colaborador"||x.rol==="encargada").map((x:any)=>x.id);
        const admins=(profiles||[]).filter((x:any)=>x.rol==="administrador").map((x:any)=>x.id);
        const {data:targets,error:targetsError}=await admin.from("push_suscripciones").select("id,usuario_id,endpoint,p256dh,auth_key").eq("activo",true).in("usuario_id",encargadas.length?encargadas:admins);
        if(targetsError) return Response.json({error:"No fue posible consultar los dispositivos."},{status:500});
        if(!targets?.length && encargadas.length){
          const fallback=await admin.from("push_suscripciones").select("id,usuario_id,endpoint,p256dh,auth_key").eq("activo",true).in("usuario_id",admins);
          if(fallback.error) return Response.json({error:"No fue posible consultar los dispositivos."},{status:500});
          targets=fallback.data;
        }
        webpush.setVapidDetails(subject,publicKey,privateKey);
        const payload=JSON.stringify({title:"💗 Nueva cita en Inspiramy",body:`${clienta?.nombre||"Clienta"} · ${(servicios||[]).map((x:any)=>x.nombre_servicio).join(" + ")||"Servicio"} · ${cita.fecha} ${String(cita.hora).slice(0,5)}`,tag:"cita-nueva-"+citaId,url:"/"});
        let enviados=0;
        for(const sub of targets||[]){try{await webpush.sendNotification({endpoint:sub.endpoint,keys:{p256dh:sub.p256dh,auth:sub.auth_key}},payload,{TTL:3600});enviados++;}catch(e){console.error("Push nueva cita",e);}}
        return Response.json({ok:true,enviados});
      }
      if(body.accion!=="probar") return Response.json({ok:true,vapidPublicKey:publicKey,estado:"Configuración VAPID disponible"});
      const {data:subscriptions,error:queryError}=await ctx.supabase.from("push_suscripciones").select("id,endpoint,p256dh,auth_key").eq("usuario_id",user.id).eq("activo",true);
      if(queryError){console.error("Error consultando suscripciones:",queryError);return Response.json({error:"No fue posible consultar las suscripciones."},{status:500});}
      if(!subscriptions?.length) return Response.json({error:"No hay dispositivos registrados para tu cuenta."},{status:404});
      webpush.setVapidDetails(subject,publicKey,privateKey);
      // El trabajo se mantiene en el servidor aun si se cierra la PWA.
      const job=(async()=>{
        await new Promise(resolve=>setTimeout(resolve,10000));
        const payload=JSON.stringify({title:"Inspiramy Beauty Salón 💗",body:"¡Prueba de 10 segundos! Tu iPhone recibe notificaciones con Inspiramy cerrada.",tag:"inspiramy-prueba-retardo-"+Date.now()});
        for(const sub of subscriptions){
          try{
            await webpush.sendNotification({endpoint:sub.endpoint,keys:{p256dh:sub.p256dh,auth:sub.auth_key}},payload,{TTL:120});
            console.log("Prueba diferida enviada correctamente");
          }catch(e){
            const status=(e as {statusCode?:number}).statusCode;
            console.error("Error al enviar notificación diferida",status||String(e));
            if(status===404||status===410){
              await ctx.supabase.from("push_suscripciones").update({activo:false}).eq("id",sub.id);
            }
          }
        }
      })();
      EdgeRuntime.waitUntil(job);
      return Response.json({ok:true,programada:true,esperaSegundos:10,dispositivos:subscriptions.length,mensaje:"Notificación programada en el servidor para dentro de 10 segundos."});
    }catch(e){console.error("Error enviando prueba push:",e);return Response.json({error:"Error interno al enviar la prueba."},{status:500})}
  })
};
