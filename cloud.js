/* Inspiramy V3.2 Etapa 2: persistencia remota. Requiere sesión autorizada. */
window.InspiramyCloud=(()=>{
const BASE='https://ydvvrokecjthnzbsauki.supabase.co/rest/v1/';
const KEY='sb_publishable_QZwB7ZZxWUecQMF-auAqJA_UWbL0iLX';
const token=()=>{const s=JSON.parse(localStorage.getItem('inspiramy_auth_session')||sessionStorage.getItem('inspiramy_auth_session')||'null');if(!s?.access_token)throw Error('Inicia sesión nuevamente');return s.access_token};
async function api(table,method='GET',body=null,query='',prefer='return=minimal'){
 const r=await fetch(BASE+table+query,{method,headers:{apikey:KEY,Authorization:'Bearer '+token(),'Content-Type':'application/json',Prefer:prefer},...(body===null?{}:{body:JSON.stringify(body)})});
 if(!r.ok){const j=await r.json().catch(()=>({}));throw Error(j.message||j.details||'Error al guardar '+table)}
 return r.status===204?null:r.json().catch(()=>null);
}
const statusIn=s=>({llego:'en_atencion',completada:'finalizada',confirmada:'pendiente'}[s]||s||'pendiente');
const statusOut=s=>({en_atencion:'llego',finalizada:'completada'}[s]||s);
const birthday=s=>{const m=/^(\d{1,2})-(\d{1,2})$/.exec(s||'');return m?{cumple_mes:+m[1],cumple_dia:+m[2]}:{cumple_mes:null,cumple_dia:null}};
function clientRow(c){return {id:c.id,folio:c.number||null,nombre:c.name,telefono:c.phone||null,...birthday(c.birthday),como_conocio:c.source||null,intereses:c.interests||[],observaciones:c.referral||null,acepta_privacidad:!!c.privacyAccepted,acepta_promociones:!!c.promosAccepted,fecha_privacidad:c.privacyAccepted?(c.registeredAt||new Date().toISOString()):null,fecha_promociones:c.promosAccepted?(c.registeredAt||new Date().toISOString()):null};}
function appointmentRow(a){return {id:a.id,clienta_id:a.clientId||null,fecha:a.date,hora:a.time,estado:statusIn(a.status),origen:a.channel||null,observaciones:a.notes||null,llegada_en:a.arrivedAt||null,finalizada_en:a.completedAt||null,cancelada_en:a.status==='cancelada'?(a.cancelledAt||new Date().toISOString()):null};}
async function read(){
 const [cs,as,ss,ps]=await Promise.all([api('clientas','GET',null,'?select=*&order=creado_en.asc'),api('citas','GET',null,'?select=*&order=creado_en.asc'),api('cita_servicios','GET',null,'?select=*'),api('pagos','GET',null,'?select=*')]);
 const clients=cs.map(c=>({id:c.id,number:c.folio||'',name:c.nombre,phone:c.telefono||'',birthday:c.cumple_mes&&c.cumple_dia?`${c.cumple_mes}-${c.cumple_dia}`:'',source:c.como_conocio||'',referral:c.observaciones||'',interests:c.intereses||[],privacyAccepted:c.acepta_privacidad,promosAccepted:c.acepta_promociones,registrationComplete:!!c.acepta_privacidad,createdAt:c.creado_en,registeredAt:c.fecha_privacidad}));
 const appointments=as.map(a=>{const services=ss.filter(s=>s.cita_id===a.id).map(s=>({name:s.nombre_servicio,price:+s.precio}));const paid=ps.filter(p=>p.cita_id===a.id);return {id:a.id,clientId:a.clienta_id,date:a.fecha,time:String(a.hora).slice(0,5),services,service:services.map(s=>s.name).join(' + '),price:services.reduce((v,s)=>v+s.price,0),advance:paid.filter(p=>p.tipo==='anticipo').reduce((v,p)=>v+(+p.monto),0),finalPayment:paid.filter(p=>p.tipo==='liquidacion').reduce((v,p)=>v+(+p.monto),0),channel:a.origen||'',status:statusOut(a.estado),notes:a.observaciones||'',arrivedAt:a.llegada_en,completedAt:a.finalizada_en};});
 return {clients,appointments};
}
let queue=Promise.resolve(),snapshot={clients:[],appointments:[]};
function schedule(clients,appointments){const c=structuredClone(clients),a=structuredClone(appointments);queue=queue.catch(()=>{}).then(()=>write(c,a));return queue;}
async function write(clients,appointments){
 try{
  const old=snapshot;
  const oldC=new Map(old.clients.map(c=>[c.id,c]));
  for(const c of clients){if(JSON.stringify(c)!==JSON.stringify(oldC.get(c.id))){await api('clientas','POST',[clientRow(c)],'?on_conflict=id','resolution=merge-duplicates,return=minimal');}}
  const oldA=new Map(old.appointments.map(a=>[a.id,a]));
  for(const a of appointments){if(JSON.stringify(a)===JSON.stringify(oldA.get(a.id)))continue;
   await api('citas','POST',[appointmentRow(a)],'?on_conflict=id','resolution=merge-duplicates,return=minimal');
   const existing=await api('cita_servicios','GET',null,'?select=id&cita_id=eq.'+encodeURIComponent(a.id));
   for(const x of existing)await api('cita_servicios','DELETE',null,'?id=eq.'+x.id);
   const services=(a.services?.length?a.services:[{name:a.service||'Servicio',price:+a.price||0}]).map(s=>({cita_id:a.id,nombre_servicio:s.name,precio:+s.price||0}));
   if(services.length)await api('cita_servicios','POST',services);
   // Conciliación de anticipos y liquidaciones: nunca volver a sumar un pago ya guardado.
   const existingPayments=await api('pagos','GET',null,'?select=*&cita_id=eq.'+encodeURIComponent(a.id));
   for(const [tipo,monto] of [['anticipo',+a.advance||0],['liquidacion',+a.finalPayment||0]]){
    const prev=existingPayments.filter(p=>p.tipo===tipo),total=prev.reduce((n,p)=>n+(+p.monto),0);
    if(Math.abs(total-monto)<0.001)continue;
    // Se conserva el registro del pago existente y se ajusta su monto al editar.
    if(monto>0){if(prev.length){await api('pagos','PATCH',{monto},'?id=eq.'+prev[0].id);for(const p of prev.slice(1))await api('pagos','DELETE',null,'?id=eq.'+p.id);}else await api('pagos','POST',[{cita_id:a.id,monto,tipo,metodo:'no_especificado'}]);}
    else for(const p of prev)await api('pagos','DELETE',null,'?id=eq.'+p.id);
   }
   if(a.status==='completada'&&a.clientId){const hist=await api('historial_servicios','GET',null,'?select=id&cita_id=eq.'+encodeURIComponent(a.id));if(!hist.length){await api('historial_servicios','POST',services.map(s=>({clienta_id:a.clientId,cita_id:a.id,nombre_servicio:s.nombre_servicio,precio:s.precio,detalles_trabajo:a.notes||null,fecha_servicio:a.completedAt||new Date().toISOString()})));}}
   if(!oldA.has(a.id) && a.status!=='cancelada') {
    // El aviso es complementario; nunca impide guardar una cita.
    try {
     const push=await fetch('https://ydvvrokecjthnzbsauki.supabase.co/functions/v1/enviar-notificaciones',{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+token(),'Content-Type':'application/json'},body:JSON.stringify({accion:'nueva_cita',cita_id:a.id})});
     if(!push.ok) console.warn('Aviso nueva cita pendiente',push.status);
    }catch(e){console.warn('No se pudo notificar nueva cita',e);}
   }
  }
  snapshot={clients,appointments};
  document.dispatchEvent(new CustomEvent('inspiramy-cloud-saved'));
 }catch(err){document.dispatchEvent(new CustomEvent('inspiramy-cloud-error',{detail:err.message}));throw err;}
}
function initialize(data){snapshot=structuredClone(data)}
return {read,schedule,initialize};
})();
