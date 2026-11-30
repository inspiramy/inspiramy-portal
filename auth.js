/* Inspiramy V3.2 - primera etapa: acceso autenticado a Supabase */
(() => {
'use strict';
const URL_BASE='https://ydvvrokecjthnzbsauki.supabase.co';
const KEY='sb_publishable_QZwB7ZZxWUecQMF-auAqJA_UWbL0iLX';
let session=null, refreshTimer=null, userProfile=null, lastCheck=0;
const STORAGE_KEY='inspiramy_auth_session';
const PROFILE_KEY='inspiramy_offline_authorized_profile';
const root=document.getElementById('authRoot');
const app=document.querySelector('.app');
const escapeHtml=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const authHeaders=()=>({'apikey':KEY,'Content-Type':'application/json'});
async function request(path,options={}){
 const res=await fetch(URL_BASE+path,{...options,headers:{...authHeaders(),...(options.headers||{})}});
 const body=await res.json().catch(()=>({}));
 if(!res.ok)throw new Error(body.msg||body.error_description||body.message||'No se pudo conectar con Supabase');
 return body;
}
function clearSession(){session=null;userProfile=null;localStorage.removeItem(STORAGE_KEY);sessionStorage.removeItem(STORAGE_KEY);localStorage.removeItem(PROFILE_KEY);window.InspiramyOffline?.clear().catch(()=>{});if(refreshTimer)clearTimeout(refreshTimer);refreshTimer=null;}
function remember(s){const previousId=session?.user?.id;const nextId=s?.user?.id;if(previousId&&nextId&&previousId!==nextId){localStorage.removeItem(PROFILE_KEY);window.InspiramyOffline?.clear().catch(()=>{});}session=s;localStorage.setItem(STORAGE_KEY,JSON.stringify(s));sessionStorage.removeItem(STORAGE_KEY);if(refreshTimer)clearTimeout(refreshTimer);const delay=Math.max(30000,Math.min(3300000,(s.expires_in||3600)*1000-120000));refreshTimer=setTimeout(()=>refreshSession().catch(()=>{setConnection(false);scheduleRetry();}),delay);}
function scheduleRetry(){if(refreshTimer)clearTimeout(refreshTimer);refreshTimer=setTimeout(()=>{if(session)refreshSession().then(()=>checkConnection()).catch(()=>{setConnection(false);scheduleRetry();});},60000);}
function setConnection(ok){window.InspiramyAuth={...(window.InspiramyAuth||{}),name:userProfile?.nombre||'',role:userProfile?.rol||'',connected:ok};document.dispatchEvent(new Event('inspiramy-auth-status'));}
async function checkConnection(){if(!session)return;try{await authorized();lastCheck=Date.now();setConnection(true);}catch(e){setConnection(false);if(/401|JWT|token.*expired/i.test(String(e.message)))await refreshSession().then(()=>authorized()).then(()=>setConnection(true)).catch(()=>{});}}
async function refreshSession(){if(!session?.refresh_token)throw new Error('Sesión vencida');const s=await request('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:JSON.stringify({refresh_token:session.refresh_token})});remember(s);return s;}
async function authorized(){const r=await request('/rest/v1/usuarios?select=id,nombre,rol,activo&limit=1',{headers:{Authorization:'Bearer '+session.access_token}});if(!Array.isArray(r)||!r.some(u=>u.activo===true))throw new Error('Tu cuenta todavía no está autorizada en Inspiramy.');userProfile=r[0];localStorage.setItem(PROFILE_KEY,JSON.stringify({id:session.user?.id,nombre:userProfile.nombre,rol:userProfile.rol,activo:true}));setConnection(true);return r[0];}
function showLogin(message=''){
 app.hidden=true;root.hidden=false;
 root.innerHTML=`<div class="authCard"><img src="logo-inspiramy.webp" alt="Inspiramy Beauty Salón"><h1>Bienvenida a Inspiramy</h1><p>Inicia sesión para acceder al salón.</p><form id="authForm"><label>Correo electrónico<input type="email" name="email" autocomplete="username" required></label><label>Contraseña<input type="password" name="password" autocomplete="current-password" required></label><p class="authError" id="authError" role="alert">${escapeHtml(message)}</p><button type="submit" id="authSubmit">Entrar a Inspiramy</button></form><small>Acceso exclusivo para cuentas autorizadas</small></div>`;
 document.getElementById('authForm').onsubmit=async e=>{
  e.preventDefault();const b=document.getElementById('authSubmit'),err=document.getElementById('authError');b.disabled=true;b.textContent='Verificando…';err.textContent='';
  try{const f=new FormData(e.target);const s=await request('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email:String(f.get('email')).trim(),password:String(f.get('password'))})});remember(s);await authorized();launch();}
  catch(ex){clearSession();err.textContent=ex.message||'No se pudo iniciar sesión';b.disabled=false;b.textContent='Entrar a Inspiramy';}
 };
}
window.InspiramyPushSession=()=>session?{access_token:session.access_token,user_id:session.user?.id}:null;
function launch(){
 root.hidden=true;app.hidden=false;
 if(!document.getElementById('inspiramyMainScript')){
  const script=document.createElement('script');script.id='inspiramyMainScript';script.src='script.js?v=3.6.0';document.body.appendChild(script);
 }else if(typeof window.render==='function')window.render();
 let btn=document.getElementById('inspiramyLogout');
 if(!btn){
  btn=document.createElement('button');btn.id='inspiramyLogout';btn.type='button';
  btn.innerHTML='<span aria-hidden="true">↪</span> Cerrar sesión';btn.className='authLogout';
  document.querySelector('.sideFoot').prepend(btn);
 }
 btn.onclick=logout;
 document.dispatchEvent(new Event("inspiramy-app-ready"));
}

async function logout(){const token=session?.access_token;try{localStorage.removeItem(`inspiramy-actividades-v1-${session?.user?.id}`)}catch{};clearSession();if(token)fetch(URL_BASE+'/auth/v1/logout',{method:'POST',headers:{...authHeaders(),Authorization:'Bearer '+token}}).catch(()=>{});location.reload();}
function restoreOffline(){
 if(!session?.user?.id)return false;
 try{const cached=JSON.parse(localStorage.getItem(PROFILE_KEY)||'null');
  if(cached?.activo===true&&cached.id===session.user.id){userProfile=cached;setConnection(false);launch();return true;}
 }catch(e){}
 return false;
}
async function start(){
 showLogin();
 let old=null;
 try{old=JSON.parse(localStorage.getItem(STORAGE_KEY)||sessionStorage.getItem(STORAGE_KEY)||'null');}catch(e){}
 if(!old?.refresh_token||!old?.user?.id)return;
 session=old;
 // Sin red no se intenta renovar el token: se permite exclusivamente lectura local.
 if(!navigator.onLine){restoreOffline();return;}
 try{
  await refreshSession();
  await authorized();
  launch();
 }catch(e){
  // Fallas de red no equivalen a cerrar sesión ni revocan el perfil ya autorizado.
  if(restoreOffline())return;
  // Solo invalidaciones explícitas de credenciales requieren nuevo acceso.
  if(/invalid.refresh.token|refresh.token.not.found|invalid.grant|user.not.found|session.not.found/i.test(String(e.message))){clearSession();showLogin('Tu sesión venció. Inicia sesión con internet.');return;}
  showLogin('No fue posible verificar el acceso. Conéctate a internet para iniciar sesión.');
 }
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&session&&Date.now()-lastCheck>45000)checkConnection();});
window.addEventListener('online',()=>{if(session)checkConnection();});window.addEventListener('offline',()=>setConnection(false));
start();
})();
