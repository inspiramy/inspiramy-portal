/* Inspiramy V3.3.0 - registro de dispositivos; NO envía notificaciones todavía. */
(()=>{'use strict';
const BASE='https://ydvvrokecjthnzbsauki.supabase.co';
const KEY='sb_publishable_QZwB7ZZxWUecQMF-auAqJA_UWbL0iLX';
const id='inspiramyPushSetup';
function status(message){const el=document.getElementById('inspiramyPushStatus');if(el)el.textContent=message;}
function supported(){return 'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window&&window.isSecureContext;}
function installed(){return window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone===true;}
function keyBytes(str){const s=str.replace(/-/g,'+').replace(/_/g,'/');const raw=atob(s+'='.repeat((4-s.length%4)%4));return Uint8Array.from(raw,c=>c.charCodeAt(0));}
async function run(){const btn=document.getElementById('inspiramyPushButton');btn.disabled=true;try{
 if(!supported())throw Error('Este navegador no admite notificaciones Web Push.');
 if(!installed())throw Error('En iPhone, abre Inspiramy desde el icono agregado a la pantalla de inicio.');
 if(Notification.permission==='denied')throw Error('Las notificaciones están bloqueadas. Actívalas en Configuración del iPhone.');
 const session=window.InspiramyPushSession?.();if(!session?.access_token||!session.user_id)throw Error('Inicia sesión nuevamente en Inspiramy.');
 status('Verificando Supabase…');
 const r=await fetch(BASE+'/functions/v1/enviar-notificaciones',{method:'POST',headers:{'apikey':KEY,'Authorization':'Bearer '+session.access_token,'Content-Type':'application/json'},body:'{}'});
 const result=await r.json().catch(()=>({}));if(!r.ok||!result.ok||!result.vapidPublicKey)throw Error(result.error||'No se pudo verificar la función de Supabase (HTTP '+r.status+').');
 const registration=await navigator.serviceWorker.ready;
 let subscription=await registration.pushManager.getSubscription();
 if(subscription){const existingKey=subscription.options?.applicationServerKey;const desired=keyBytes(result.vapidPublicKey);if(existingKey&&Array.from(new Uint8Array(existingKey)).join(',')!==Array.from(desired).join(',')){await subscription.unsubscribe();subscription=null;}}
 if(!subscription){status('Solicitando permiso al iPhone…');const permission=await Notification.requestPermission();if(permission!=='granted')throw Error('No se concedió permiso para recibir notificaciones.');subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:keyBytes(result.vapidPublicKey)});}
 const sub=subscription.toJSON();if(!sub.endpoint||!sub.keys?.p256dh||!sub.keys?.auth)throw Error('El iPhone no devolvió una suscripción válida.');
 status('Registrando este iPhone…');
 const save=await fetch(BASE+'/rest/v1/push_suscripciones?on_conflict=endpoint',{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+session.access_token,'Content-Type':'application/json',Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({usuario_id:session.user_id,endpoint:sub.endpoint,p256dh:sub.keys.p256dh,auth_key:sub.keys.auth,activo:true,actualizado_en:new Date().toISOString()})});
 if(!save.ok){const e=await save.json().catch(()=>({}));throw Error(e.message||e.error||'No se pudo registrar el iPhone (HTTP '+save.status+').');}
 status('✓ Este iPhone quedó registrado. Ya puedes enviar una prueba.');
 }catch(e){status('⚠ '+(e.message||'No fue posible activar las notificaciones.'));}finally{btn.disabled=false;btn.textContent='Activar / verificar notificaciones';}}
async function testPush(){const btn=document.getElementById('inspiramyPushTestButton');btn.disabled=true;try{const session=window.InspiramyPushSession?.();if(!session?.access_token)throw Error('Inicia sesión nuevamente.');status('Programando prueba de 10 segundos…');const response=await fetch(BASE+'/functions/v1/enviar-notificaciones',{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},body:JSON.stringify({accion:'probar'})});const data=await response.json().catch(()=>({}));if(!response.ok||!data.ok)throw Error(data.error||'Falló el envío (HTTP '+response.status+').');status('✓ Prueba programada para dentro de 10 segundos en '+data.dispositivos+' dispositivo(s). ¡Bloquea el iPhone ahora!');}catch(e){status('⚠ '+(e.message||'No fue posible enviar la prueba.'));}finally{btn.disabled=false;}}
function mount(){const foot=document.querySelector('.sideFoot');if(!foot||document.getElementById(id))return;const panel=document.createElement('div');panel.id=id;panel.className='inspiramyPushPanel';panel.innerHTML='<strong>🔔 Notificaciones en este iPhone</strong><button type="button" id="inspiramyPushButton">Activar / verificar notificaciones</button><button type="button" id="inspiramyPushTestButton">Prueba con 10 segundos</button><small id="inspiramyPushStatus" role="status">Actívalas una vez en cada iPhone. El envío automático se configurará después.</small>';foot.insertBefore(panel,foot.firstChild);panel.querySelector('#inspiramyPushButton').addEventListener('click',run);panel.querySelector('#inspiramyPushTestButton').addEventListener('click',testPush);if(!supported())status('Este navegador no admite Web Push.');else if(!installed())status('En iPhone, abre la app desde la pantalla de inicio.');else if(Notification.permission==='granted')status('Permiso concedido. Pulsa para registrar o verificar este iPhone.');}
document.addEventListener('inspiramy-app-ready',mount);if(!document.querySelector('.app')?.hidden)mount();
})();
