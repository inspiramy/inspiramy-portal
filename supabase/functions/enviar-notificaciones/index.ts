import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "jsr:@supabase/server@1";
import webpush from "npm:web-push@3.6.7";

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
      let body: {accion?:string}={};
      try {body=await req.json()}catch{}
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
