function colorByRoomId(id){
  const hues = [212,190,140,260,25,0,100,320,45,280];
  const h = hues[id % hues.length];
  return `hsl(${h} 90% 48%)`;
}

async function readCSV(url){
  try{
    const txt = await fetch(url).then(r=>r.text());
    const lines = txt.trim().split(/\r?\n/);
    const headers = (lines.shift() || '').split(',').map(s=>s.replace(/^"|"$/g,''));
    return lines.filter(Boolean).map(line=>{
      const cols = line.split(',').map(s=>s.replace(/^"|"$/g,''));
      const o = {}; headers.forEach((h,i)=>o[h]=cols[i]); return o;
    });
  }catch(_){ return []; }
}

document.addEventListener('DOMContentLoaded', async () => {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const role = user.role || user.rol;
  const name = user.name || user.nombre;
  if(!user || !role){ location.href = '/'; return; }
  const who = document.getElementById('who');
  if(who) who.textContent = `${name} · ${role}`;
  const logout = document.getElementById('logout');
  if(logout) logout.onclick = () => { localStorage.clear(); location.href='/'; };

  const res = await fetch('/api/aulas');
  const aulas = await res.json();

  const reservas = await readCSV('/data/Reservas.csv').catch(()=>[]);
  const usuarios = await readCSV('/data/Usuarios.csv').catch(()=>[]);
  const userNameById = (id) => {
    const u = usuarios.find(x => String(x.Id) === String(id));
    return u ? (u.Nombre || u.name || u.email || 'Usuario') : 'Usuario';
  };
  const ocupante = (roomId) => {
    const r = reservas.find(x => String(x.Aula_id) === String(roomId) && /activo|active/i.test(x.estado||''));
    return r ? userNameById(r.Usuario_id) : '';
  };

  const container = document.getElementById('aulas');
  if(!container) return;
  container.innerHTML = aulas.map(a => {
    const ocupado = a.is_occupied ? true : (String(a.estado||'').toLowerCase()==='ocupada');
    const estado = ocupado ? 'Ocupada' : 'Libre';
    const c = colorByRoomId(Number(a.id));
    const quien = ocupado ? ocupante(a.id) : '';
    return `
    <div class="aula-card cursor-pointer border border-slate-700 rounded-xl p-4 hover:bg-slate-800/50 transition" data-id="${a.id}" style="border-left:6px solid ${c}">
      <h3 class="font-semibold flex items-center gap-2"><span class="aula-color-dot" style="background:${c}"></span> ${a.nombre || a.name}</h3>
      <p class="text-sm text-slate-400">${a.modulo || a.module || ''}</p>
      <p class="${estado === 'Libre' ? 'text-emerald-400':'text-rose-400'} mt-1">${estado}${quien ? ` · ${quien}`:''}</p>
    </div>`;
  }).join('');

  container.querySelectorAll('.aula-card').forEach(el => {
    el.addEventListener('click', () => {
      const id = el.getAttribute('data-id');
      location.href = '/room.html?id=' + id;
    });
  });

  const toast = document.getElementById('toast');
  if (toast) { toast.classList.remove('hidden'); setTimeout(() => toast.classList.add('hidden'), 3000); }
});
