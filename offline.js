/* Inspiramy V3.5.3: copia local de consulta, aislada por cuenta autorizada. */
window.InspiramyOffline=(()=>{
 const DB='inspiramy-agenda-offline-v1',STORE='agenda';
 const uid=()=>window.InspiramyPushSession?.()?.user_id||null;
 const open=()=>new Promise((resolve,reject)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore(STORE);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
 async function operation(mode,callback){const db=await open();try{return await new Promise((resolve,reject)=>{const tx=db.transaction(STORE,mode),req=callback(tx.objectStore(STORE));req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}finally{db.close()}}
 function endDate(){const d=new Date();d.setDate(d.getDate()+29);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
 const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
 async function save(data){const id=uid();if(!id||!navigator.onLine)return;const start=today(),end=endDate();const appointments=data.appointments.filter(a=>a.date>=start&&a.date<=end).map(a=>({id:a.id,clientId:a.clientId,date:a.date,time:a.time,status:a.status,services:(a.services||[]).map(s=>({name:s.name,price:s.price})),service:a.service,price:a.price,advance:a.advance,finalPayment:a.finalPayment}));const ids=new Set(appointments.map(a=>a.clientId));const clients=data.clients.filter(c=>ids.has(c.id)).map(c=>({id:c.id,name:c.name}));await operation('readwrite',s=>s.put({clients,appointments,updatedAt:new Date().toISOString(),start,end},id));}
 async function read(){const id=uid();if(!id)return null;const data=await operation('readonly',s=>s.get(id));if(!data)return null;const start=today();return {...data,appointments:data.appointments.filter(a=>a.date>=start)};}
 async function clear(){await new Promise((resolve)=>{const r=indexedDB.deleteDatabase(DB);r.onsuccess=r.onerror=r.onblocked=()=>resolve()})}
 function offline(){return !navigator.onLine||window.InspiramyAuth?.connected===false}
 function banner(updatedAt){let el=document.getElementById('inspiramyOfflineBanner');if(!el){el=document.createElement('div');el.id='inspiramyOfflineBanner';document.body.appendChild(el)}el.hidden=false;el.textContent='📴 Agenda sin conexión · Solo consulta · Última sincronización: '+(updatedAt?new Date(updatedAt).toLocaleString('es-MX'):'sin copia disponible');document.body.classList.add('inspiramyOfflineMode')}
 function online(){document.getElementById('inspiramyOfflineBanner')?.setAttribute('hidden','');document.body.classList.remove('inspiramyOfflineMode')}
 // Bloquea las acciones de escritura mientras no exista conexión.
 document.addEventListener('click',e=>{if(!document.body.classList.contains('inspiramyOfflineMode'))return;const target=e.target.closest('button,[data-action],[data-arrived],[data-finish],[data-welcome]');if(!target)return;const action=target.matches('[data-action],[data-arrived],[data-finish],[data-welcome],[data-edit-home]')||/nueva cita|agregar|editar|cancelar cita|finalizar|guardar|cobrar|llegó|registro de bienvenida/i.test(target.textContent||'');if(action){e.preventDefault();e.stopImmediatePropagation();alert('Sin internet: puedes consultar las citas descargadas. Para registrar o modificar, vuelve a conectarte.')}},true);
 document.addEventListener('submit',e=>{if(document.body.classList.contains('inspiramyOfflineMode')){e.preventDefault();e.stopImmediatePropagation();alert('No se pueden guardar cambios sin internet.')}},true);
 return {save,read,clear,offline,banner,online};
})();
