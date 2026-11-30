/* Inspiramy 3.6 · Calendario independiente de citas. */
window.InspiramyActivities=(()=>{
const BASE='https://ydvvrokecjthnzbsauki.supabase.co/rest/v1/',KEY='sb_publishable_QZwB7ZZxWUecQMF-auAqJA_UWbL0iLX';
let records=[],done=[],month=new Date().toISOString().slice(0,7),loaded=false,updatedAt=null;
const token=()=>{const s=JSON.parse(localStorage.getItem('inspiramy_auth_session')||sessionStorage.getItem('inspiramy_auth_session')||'null');return s?.access_token||null};
const user=()=>{const s=JSON.parse(localStorage.getItem('inspiramy_auth_session')||sessionStorage.getItem('inspiramy_auth_session')||'null');return s?.user?.id||null};
const cacheKey=()=>`inspiramy-actividades-v1-${user()}`;
const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const localDate=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const today=()=>localDate(new Date());
const addDays=(s,n)=>{const d=new Date(s+'T12:00:00');d.setDate(d.getDate()+n);return localDate(d)};
const label=s=>new Date(s+'T12:00:00').toLocaleDateString('es-MX',{day:'numeric',month:'short',year:'numeric'});
const kinds={pago:'💰 Pago',curso:'🎓 Curso',pendiente:'📋 Pendiente',personal:'💗 Personal'};
async function api(table,method='GET',data=null,q=''){
 const t=token();if(!t)throw Error('Inicia sesión con internet');
 const r=await fetch(BASE+table+q,{method,headers:{apikey:KEY,Authorization:'Bearer '+t,'Content-Type':'application/json',Prefer:'return=representation'},...(data===null?{}:{body:JSON.stringify(data)})});
 if(!r.ok){const j=await r.json().catch(()=>({}));throw Error(j.message||`Error ${r.status}`)}return r.status===204?[]:r.json();
}
function store(){try{if(user())localStorage.setItem(cacheKey(),JSON.stringify({records,done,updatedAt}))}catch(e){console.warn('Caché actividades',e)}}
function restore(){try{const x=JSON.parse(localStorage.getItem(cacheKey())||'null');if(x){records=x.records||[];done=x.done||[];updatedAt=x.updatedAt;loaded=true}}catch{}}
async function refresh(){
 if(!user())return;
 if(!navigator.onLine){restore();if(window.page==='calendario')window.render();return}
 try{
  // Las actividades deben mostrarse incluso si falla la consulta del historial de realizadas.
  const a=await api('actividades','GET',null,'?select=*&order=fecha.asc');
  let b=[];
  try{b=await api('actividades_realizadas','GET',null,'?select=*')}
  catch(e){console.warn('No se pudo cargar el historial de actividades realizadas:',e.message);b=done||[]}
  records=a;done=b;loaded=true;updatedAt=new Date().toISOString();store();
  if(document.querySelector('[data-activity-root]')){const root=document.querySelector('[data-activity-root]');root.outerHTML=page();bind()}
  const h=document.querySelector('#activityHome');if(h)h.outerHTML=home();
 }catch(e){restore();console.error('No se pudieron consultar las actividades:',e);
  if(document.querySelector('[data-activity-root]')){document.querySelector('[data-activity-root]').outerHTML=page();bind()}
 }
}
function occurrences(start,end){const result=[];for(const a of records){let date=a.fecha;for(let n=0;n<400&&date<=end;n++){
 if(date>=start)result.push({...a,occurrence:date,completed:done.some(x=>x.actividad_id===a.id&&x.fecha===date)});
 if(a.repeticion==='ninguna')break;
 const d=new Date(a.fecha+'T12:00:00');if(a.repeticion==='semanal')d.setDate(d.getDate()+7*(n+1));
 else if(a.repeticion==='mensual'){d.setMonth(d.getMonth()+n+1,1);d.setDate(Math.min(Number(a.fecha.slice(8)),new Date(d.getFullYear(),d.getMonth()+1,0).getDate()))}
 else if(a.repeticion==='anual'){d.setFullYear(d.getFullYear()+n+1);d.setMonth(Number(a.fecha.slice(5,7))-1,1);d.setDate(Math.min(Number(a.fecha.slice(8)),new Date(d.getFullYear(),d.getMonth()+1,0).getDate()))}
 else break;date=localDate(d);
 }}return result.sort((a,b)=>(a.occurrence+' '+a.hora).localeCompare(b.occurrence+' '+b.hora))}
function card(a){return `<article class="actItem"><div class="actIcon">${safe(kinds[a.categoria]?.split(' ')[0]||'📋')}</div><div class="actInfo"><strong>${safe(a.titulo)}</strong><small>${label(a.occurrence)} · ${safe(a.hora?.slice(0,5)||'Todo el día')} · ${safe(kinds[a.categoria]||a.categoria)}${a.repeticion!=='ninguna'?' · 🔁 '+safe(a.repeticion):''}</small>${a.notas?`<small>${safe(a.notas)}</small>`:''}</div><div class="actActions">${a.completed?'<span class="actDone">✓ Realizada</span>':`<button class="btn light" data-actdone="${safe(a.id)}" data-date="${a.occurrence}">✓ Realizar</button>`}<button class="actEdit" data-actedit="${safe(a.id)}" aria-label="Editar actividad">✎</button></div></article>`}
function home(){const arr=occurrences(today(),addDays(today(),30)).filter(x=>!x.completed).slice(0,5);return `<section class="panel actHome" id="activityHome"><div class="panelHeader"><h2>📋 Mis próximos pendientes</h2><button class="textButton" data-page="calendario">Ver calendario</button></div>${arr.map(card).join('')||'<p class="muted">No hay actividades pendientes próximas.</p>'}</section>`}
function page(){const [y,m]=month.split('-').map(Number),start=month+'-01',end=localDate(new Date(y,m,0)),items=occurrences(start,end);return `<div data-activity-root><div class="pageHeader"><div><div class="eyebrow">ORGANIZACIÓN PERSONAL</div><h1 class="pageTitle">💗 Mi calendario</h1><p class="muted">Pagos, cursos y pendientes, separados de las citas.</p></div></div><div class="panel actPanel"><div class="actToolbar"><button class="btn light" id="actPrev">‹</button><h2>${new Date(y,m-1,1).toLocaleDateString('es-MX',{month:'long',year:'numeric'})}</h2><button class="btn light" id="actNext">›</button></div><button class="btn primary actAdd" id="actAdd">＋ Nueva actividad</button>${!navigator.onLine?'<p class="actOffline">📴 Sin conexión · Solo consulta de actividades descargadas</p>':''}<div class="actList">${items.map(card).join('')||'<p class="muted">No hay actividades para este mes.</p>'}</div></div></div>`}
function bind(){document.querySelector('#actPrev')?.addEventListener('click',()=>move(-1));document.querySelector('#actNext')?.addEventListener('click',()=>move(1));document.querySelector('#actAdd')?.addEventListener('click',()=>edit());document.querySelectorAll('[data-actdone]').forEach(b=>b.onclick=()=>complete(b.dataset.actdone,b.dataset.date));document.querySelectorAll('[data-actedit]').forEach(b=>b.onclick=()=>edit(b.dataset.actedit));}
function move(n){const [y,m]=month.split('-').map(Number);const d=new Date(y,m-1+n,1);month=localDate(d).slice(0,7);const root=document.querySelector('[data-activity-root]');if(root){root.outerHTML=page();bind()}}
function edit(id){if(!navigator.onLine){alert('Conéctate a internet para guardar actividades.');return}const a=records.find(x=>x.id===id);const fields=`<label class="field">Tipo<select name="categoria" required>${Object.entries(kinds).map(([k,v])=>`<option value="${k}" ${a?.categoria===k?'selected':''}>${v}</option>`).join('')}</select></label><label class="field">Actividad<input name="titulo" maxlength="140" required value="${safe(a?.titulo||'')}" placeholder="Ej. Pagar renta"></label><label class="field">Fecha<input type="date" name="fecha" required value="${safe(a?.fecha||today())}"></label><label class="field">Hora<input type="time" name="hora" required value="${safe(a?.hora?.slice(0,5)||'10:00')}"></label><label class="field">Repetición<select name="repeticion">${[['ninguna','No repetir'],['semanal','Cada semana'],['mensual','Cada mes'],['anual','Cada año']].map(([k,v])=>`<option value="${k}" ${a?.repeticion===k?'selected':''}>${v}</option>`).join('')}</select></label><p class="muted">🔔 Avisos: un día antes a las 9:00 a. m. y el mismo día a las 8:00 a. m.</p><label class="field">Notas (opcional)<textarea name="notas">${safe(a?.notas||'')}</textarea></label>${a?'<button type="button" class="btn light" id="actDelete">Eliminar actividad</button>':''}`;
 window.openModal(a?'Editar actividad':'Nueva actividad',fields,async f=>{const btn=document.querySelector('#modalForm button[type="submit"]');btn.disabled=true;try{const obj={categoria:f.get('categoria'),titulo:String(f.get('titulo')).trim(),fecha:f.get('fecha'),hora:f.get('hora'),repeticion:f.get('repeticion'),notas:String(f.get('notas')||'')};if(!obj.titulo)throw Error('Escribe el nombre');if(a)await api('actividades','PATCH',obj,'?id=eq.'+encodeURIComponent(id));else await api('actividades','POST',[obj]);window.closeModal();await refresh();window.render();}catch(e){alert('No se pudo guardar: '+e.message)}finally{btn.disabled=false}});
 const del=document.querySelector('#actDelete');if(del)del.onclick=async()=>{if(!confirm('¿Eliminar esta actividad y todas sus repeticiones?'))return;try{await api('actividades','DELETE',null,'?id=eq.'+encodeURIComponent(id));window.closeModal();await refresh();window.render()}catch(e){alert(e.message)}};
}
async function complete(id,date){if(!navigator.onLine){alert('Necesitas internet para marcar actividades como realizadas.');return}if(!confirm('¿Marcar esta actividad como realizada?'))return;try{await api('actividades_realizadas','POST',[{actividad_id:id,fecha:date}]);await refresh();window.render()}catch(e){alert('No se pudo marcar: '+e.message)}}
document.addEventListener('click',e=>{const target=e.target.closest('#activityHome [data-page],#activityHome [data-actdone],#activityHome [data-actedit]');if(!target)return;if(target.dataset.page){e.preventDefault();window.go(target.dataset.page)}else if(target.dataset.actdone)complete(target.dataset.actdone,target.dataset.date);else if(target.dataset.actedit)edit(target.dataset.actedit)});
window.addEventListener('inspiramy-logout',()=>{records=[];done=[];loaded=false});
return {page,home,bind,refresh};
})();
