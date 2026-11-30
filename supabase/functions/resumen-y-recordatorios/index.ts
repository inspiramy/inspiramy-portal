import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import {createClient} from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

Deno.serve(async req=>{
 try{
  const secret=Deno.env.get('INSPIRAMY_CRON_SECRET');
  if(!secret || req.headers.get('x-inspiramy-cron')!==secret) return Response.json({error:'No autorizado'},{status:401});
  const url=Deno.env.get('SUPABASE_URL')!,key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  const pub=Deno.env.get('VAPID_PUBLIC_KEY')!,priv=Deno.env.get('VAPID_PRIVATE_KEY')!,subject=Deno.env.get('VAPID_SUBJECT')!;
  if(!pub||!priv||!subject) throw Error('Faltan secretos VAPID');
  webpush.setVapidDetails(subject,pub,priv);
  const now=new Date();
  const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Tijuana',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now);
  const v=(k:string)=>parts.find(p=>p.type===k)!.value;
  const date=`${v('year')}-${v('month')}-${v('day')}`,time=`${v('hour')}:${v('minute')}`;
  const {data:profiles,error:pe}=await db.from('usuarios').select('id,rol').eq('activo',true);if(pe)throw pe;
  const main=(profiles||[]).filter(x=>['colaborador','encargada'].includes(x.rol)).map(x=>x.id);
  const backup=(profiles||[]).filter(x=>x.rol==='administrador').map(x=>x.id);
  let {data:subs,error:se}=await db.from('push_suscripciones').select('id,usuario_id,endpoint,p256dh,auth_key').eq('activo',true).in('usuario_id',main.length?main:backup);
  if(se)throw se;
  if(!subs?.length && main.length){const res=await db.from('push_suscripciones').select('id,usuario_id,endpoint,p256dh,auth_key').eq('activo',true).in('usuario_id',backup);if(res.error)throw res.error;subs=res.data;}
  const {data:citas,error:ce}=await db.from('citas').select('id,clienta_id,fecha,hora,estado').eq('fecha',date);if(ce)throw ce;
  const valid=(citas||[]).filter(c=>!['cancelada','finalizada','completada'].includes(c.estado));
  const {data:clients,error:cle}=await db.from('clientas').select('id,nombre,cumple_dia,cumple_mes');if(cle)throw cle;
  const names=new Map((clients||[]).map(c=>[c.id,c.nombre]));
  const birthday=(clients||[]).filter(c=>Number(c.cumple_dia)===Number(v('day'))&&Number(c.cumple_mes)===Number(v('month'))).map(c=>c.nombre);
  let sent=0;
  async function notify(tag:string,title:string,body:string){
   for(const sub of subs||[]){
    // Evita duplicados incluso si el cron vuelve a ejecutarse.
    const {data:claim,error:claimError}=await db.from('push_envios').insert({clave:tag,usuario_id:sub.usuario_id,endpoint:sub.endpoint}).select('id').maybeSingle();
    if(claimError){if(claimError.code==='23505')continue;throw claimError;}
    try{await webpush.sendNotification({endpoint:sub.endpoint,keys:{p256dh:sub.p256dh,auth:sub.auth_key}},JSON.stringify({title,body,tag,url:'/'}),{TTL:3600});sent++;}
    catch(e){console.error('Error push',e);await db.from('push_envios').delete().eq('id',claim!.id);const status=(e as {statusCode?:number}).statusCode;if(status===404||status===410)await db.from('push_suscripciones').update({activo:false}).eq('id',sub.id);}
   }
  }
  if(time==='08:00'){
   const agenda=valid.sort((a,b)=>String(a.hora).localeCompare(String(b.hora))).slice(0,5).map(c=>`${String(c.hora).slice(0,5)} ${names.get(c.clienta_id)||'Clienta'}`).join(' · ');
   await notify('resumen:'+date,'💗 Buenos días, Saray',`Hoy: ${valid.length} cita(s). ${agenda||'Sin citas programadas'}. 🎂 Cumpleaños: ${birthday.join(', ')||'ninguno'}.`);
  }
  for(const cita of valid){
   const hour=String(cita.hora).slice(0,5);const [h,m]=hour.split(':').map(Number);
   const reminder=`${String((h+23)%24).padStart(2,'0')}:${String(m).padStart(2,'0')}`;
   if(reminder===time && h>=1) await notify(`recordatorio:${cita.id}:${date}:${hour}`,'⏰ Cita en una hora',`${names.get(cita.clienta_id)||'Clienta'} · ${hour}`);
  }
  // Inspiramy V3.6: avisos para actividades personales y pagos.
  // Se calcula la ocurrencia de cada repetición sin crear registros duplicados.
  if(time==='09:00'||time==='08:00'){
   const {data:activities,error:ae}=await db.from('actividades').select('id,titulo,categoria,fecha,repeticion');if(ae)throw ae;
   const {data:completed,error:de}=await db.from('actividades_realizadas').select('actividad_id,fecha');if(de)throw de;
   const doneSet=new Set((completed||[]).map(x=>`${x.actividad_id}:${x.fecha}`));
   const fmt=(d:Date)=>`${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,'0')}-${String(d.getUTCDate()).padStart(2,'0')}`;
   const target=new Date(date+'T12:00:00Z');if(time==='09:00')target.setUTCDate(target.getUTCDate()+1);
   const due=fmt(target);
   const occurs=(a:{fecha:string,repeticion:string},day:string)=>{
    if(day<a.fecha)return false;if(day===a.fecha)return true;if(a.repeticion==='ninguna')return false;
    const start=new Date(a.fecha+'T12:00:00Z'),end=new Date(day+'T12:00:00Z');
    const days=Math.round((end.getTime()-start.getTime())/86400000);
    if(a.repeticion==='semanal')return days%7===0;
    const originalDay=start.getUTCDate();
    if(a.repeticion==='mensual')return end.getUTCDate()===Math.min(originalDay,new Date(Date.UTC(end.getUTCFullYear(),end.getUTCMonth()+1,0)).getUTCDate());
    if(a.repeticion==='anual')return end.getUTCMonth()===start.getUTCMonth()&&end.getUTCDate()===Math.min(originalDay,new Date(Date.UTC(end.getUTCFullYear(),end.getUTCMonth()+1,0)).getUTCDate());
    return false;
   };
   for(const a of activities||[]){if(!occurs(a,due)||doneSet.has(`${a.id}:${due}`))continue;
    const title=time==='09:00'?'🔔 Actividad de mañana':'📅 Actividad de hoy';
    await notify(`actividad:${a.id}:${due}:${time}`,title,`${a.titulo} · ${due}`);
   }
  }
  return Response.json({ok:true,date,time,avisosEnviados:sent});
 }catch(e){console.error('Error cron Inspiramy',e);return Response.json({error:'Error en tarea programada'},{status:500});}
});
