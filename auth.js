/* Inspiramy V3.2 - primera etapa: acceso autenticado a Supabase */
(() => {
'use strict';
const URL_BASE='https://ydvvrokecjthnzbsauki.supabase.co';
const KEY='sb_publishable_QZwB7ZZxWUecQMF-auAqJA_UWbL0iLX';
let session=null, refreshTimer=null;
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
function clearSession(){session=null;sessionStorage.removeItem('inspiramy_auth_session');if(refreshTimer)clearTimeout(refreshTimer);refreshTimer=null;}
function remember(s){session=s;sessionStorage.setItem('inspiramy_auth_session',JSON.stringify(s));if(refreshTimer)clearTimeout(refreshTimer);const delay=Math.max(30000,Math.min(3300000,(s.expires_in||3600)*1000-120000));refreshTimer=setTimeout(()=>refreshSession().catch(()=>logout()),delay);}
async function refreshSession(){if(!session?.refresh_token)throw new Error('Sesión vencida');const s=await request('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:JSON.stringify({refresh_token:session.refresh_token})});remember(s);return s;}
async function authorized(){const r=await request('/rest/v1/usuarios?select=id,nombre,rol,activo&limit=1',{headers:{Authorization:'Bearer '+session.access_token}});if(!Array.isArray(r)||!r.some(u=>u.activo===true))throw new Error('Tu cuenta todavía no está autorizada en Inspiramy.');return r[0];}
function showLogin(message=''){
 app.hidden=true;root.hidden=false;
 root.innerHTML=`<div class="authCard"><img src="logo-inspiramy.webp" alt="Inspiramy Beauty Salón"><h1>Bienvenida a Inspiramy</h1><p>Inicia sesión para acceder al salón.</p><form id="authForm"><label>Correo electrónico<input type="email" name="email" autocomplete="username" required></label><label>Contraseña<input type="password" name="password" autocomplete="current-password" required></label><p class="authError" id="authError" role="alert">${escapeHtml(message)}</p><button type="submit" id="authSubmit">Entrar a Inspiramy</button></form><small>Acceso exclusivo para cuentas autorizadas</small></div>`;
 document.getElementById('authForm').onsubmit=async e=>{
  e.preventDefault();const b=document.getElementById('authSubmit'),err=document.getElementById('authError');b.disabled=true;b.textContent='Verificando…';err.textContent='';
  try{const f=new FormData(e.target);const s=await request('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email:String(f.get('email')).trim(),password:String(f.get('password'))})});remember(s);await authorized();launch();}
  catch(ex){clearSession();err.textContent=ex.message||'No se pudo iniciar sesión';b.disabled=false;b.textContent='Entrar a Inspiramy';}
 };
}
function launch(){root.hidden=true;app.hidden=false;if(!document.getElementById('inspiramyMainScript')){const script=document.createElement('script');script.id='inspiramyMainScript';script.src='script.js?v=3.2.1';document.body.appendChild(script);}else if(typeof window.render==='function')window.render();let btn=document.getElementById('inspiramyLogout');if(!btn){btn=document.createElement('button');btn.id='inspiramyLogout';btn.type='button';btn.textContent='Cerrar sesión';btn.className='authLogout';document.querySelector('.topRight').appendChild(btn);}btn.onclick=logout;}
async function logout(){const token=session?.access_token;clearSession();if(token)fetch(URL_BASE+'/auth/v1/logout',{method:'POST',headers:{...authHeaders(),Authorization:'Bearer '+token}}).catch(()=>{});location.reload();}
async function start(){showLogin();try{const old=JSON.parse(sessionStorage.getItem('inspiramy_auth_session')||'null');if(!old?.refresh_token)return;session=old;await refreshSession();await authorized();launch();}catch{clearSession();showLogin();}}
start();
})();
