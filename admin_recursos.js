async function fetchJSON(url, opts){ const r = await fetch(url, opts); if(!r.ok) throw new Error(await r.text()); return r.json(); }
function colorByRoomId(id){ const hues=[212,190,140,260,25,0,100,320,45,280]; const h=hues[id%hues.length]; return `hsl(${h} 90% 48%)`; }

document.addEventListener('DOMContentLoaded', async () => {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  if((user.role||user.rol) !== 'admin'){ location.href='/'; return; }
  const who = document.getElementById('who'); if(who) who.textContent = `${user.name||''} · admin`;
  const logout = document.getElementById('logout'); if(logout) logout.onclick = () => { localStorage.clear(); location.href='/'; };

  const aulas = await fetchJSON('/api/aulas');
  const selAula = document.getElementById('recAula');
  selAula.innerHTML = aulas.map(a=>`<option value="${a.id}">${a.nombre||a.name}</option>`).join('');

  async function cargarTabla(){
    const rows = await fetchJSON('/api/recursos');
    const cont = document.getElementById('tabla');
    cont.innerHTML = rows.map(r=>{
      const c = colorByRoomId(Number(r.room_id||r.aula_id||0));
      return `<div class="grid grid-cols-6 items-center gap-2 border border-slate-700 rounded-lg px-3 py-2">
        <span class="col-span-2 flex items-center gap-2"><span class="aula-color-dot" style="background:${c}"></span>${r.type||r.tipo||''}</span>
        <span class="font-mono">${r.code||r.codigo||''}</span>
        <span class="capitalize">${r.status||r.estado||'activo'}</span>
        <span>#${r.room_id||r.aula_id||'-'}</span>
        <div class="text-right">
          <button class="px-2 py-1 rounded bg-amber-600 hover:bg-amber-500" data-edit="${r.id}">Editar</button>
          <button class="px-2 py-1 rounded bg-rose-700 hover:bg-rose-600" data-del="${r.id}">Eliminar</button>
        </div>
      </div>`;
    }).join('') || '<div class="text-slate-500">Sin recursos</div>';

    cont.querySelectorAll('[data-edit]').forEach(btn=>{
      btn.onclick = (e)=>{
        const id = Number(btn.getAttribute('data-edit'));
        const r = rows.find(x=>Number(x.id)===id);
        document.getElementById('recId').value = r.id;
        document.getElementById('recTipo').value = r.type || r.tipo || '';
        document.getElementById('recCodigo').value = r.code || r.codigo || '';
        document.getElementById('recEstado').value = r.status || r.estado || 'activo';
        document.getElementById('recAula').value = String(r.room_id||r.aula_id||'');
      };
    });
    cont.querySelectorAll('[data-del]').forEach(btn=>{
      btn.onclick = async ()=>{
        const id = Number(btn.getAttribute('data-del'));
        await fetchJSON('/api/recursos/'+id, { method:'DELETE' });
        showToast(); await cargarTabla();
      };
    });
  }

  function showToast(){ const t=document.getElementById('toast'); t.classList.remove('hidden'); setTimeout(()=>t.classList.add('hidden'), 2000); }

  document.getElementById('formRecurso').addEventListener('submit', async (e)=>{
    e.preventDefault();
    const payload = {
      tipo: document.getElementById('recTipo').value.trim(),
      codigo: document.getElementById('recCodigo').value.trim(),
      estado: document.getElementById('recEstado').value,
      room_id: Number(document.getElementById('recAula').value)
    };
    const id = Number(document.getElementById('recId').value||0);
    if(id){
      await fetchJSON('/api/recursos/'+id, { method:'PUT', headers:{'Content-Type':'application/json'}, body: JSON.stringify(payload)});
    }else{
      await fetchJSON('/api/recursos', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(payload)});
    }
    (e.target).reset(); showToast(); await cargarTabla();
  });

  await cargarTabla();
});
