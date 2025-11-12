function colorByRoomId(id){
  const hues = [212, 190, 140, 260, 25, 0, 100, 320, 45, 280]; // intensos
  const h = hues[id % hues.length];
  return `hsl(${h} 90% 48%)`;
}
function getOriginMap(){ try{ return JSON.parse(localStorage.getItem('originRoomByCode')||'{}'); }catch(_){ return {}; } }
function setOriginMap(map){ localStorage.setItem('originRoomByCode', JSON.stringify(map)); }

document.addEventListener('DOMContentLoaded', async () => {
  const params = new URLSearchParams(location.search);
  const roomId = Number(params.get('id'));
  if(!roomId){ location.href='/dashboard.html'; return; }

  // Usuario y logout
  const u = JSON.parse(localStorage.getItem('user') || '{}');
  const who = document.getElementById('who');
  if(who) who.textContent = `${u.name || u.nombre || 'Usuario'} · ${u.role || u.rol || ''}`;
  const logout = document.getElementById('logout');
  if(logout) logout.onclick = () => { localStorage.clear(); location.href = '/'; };

  // Aulas
  let aulas = [];
  try{ aulas = await fetch('/api/aulas').then(r=>r.json()); }catch(_){ aulas = []; }
  const aula = aulas.find(a => Number(a.id) === roomId);
  const title = document.getElementById('roomTitle');
  if(title){
    title.textContent = aula ? (a.nombre || a.name || 'Aula') : 'Aula';
    title.style.borderLeft = `8px solid ${colorByRoomId(roomId)}`;
    title.style.paddingLeft = '12px';
  }

  // Recursos del aula actual
  let recursos = [];
  try{ recursos = await fetch(`/api/aulas/${roomId}/recursos`).then(r=>r.json()); }catch(_){ recursos = []; }

  // Persistir color de origen por código (solo primera vez visto)
  const originMap = getOriginMap();
  recursos.forEach(r => {
    const code = r.codigo || r.code;
    if(code && !originMap[code]) originMap[code] = roomId;
  });
  setOriginMap(originMap);

  // Popular selects: préstamo y daño
  const opts = recursos.map(r => {
    const label = `${r.tipo || r.type || 'Recurso'} · ${r.codigo || r.code || ''} · ${r.estado || r.status || '-'}`;
    const value = r.id ?? r.codigo ?? label;
    return `<option value="${String(value)}">${label}</option>`;
  }).join('');
  const loanResource = document.getElementById('loanResource');
  const damageResource = document.getElementById('damageResource');
  if(loanResource) loanResource.innerHTML = opts || '<option disabled>No hay recursos</option>';
  if(damageResource) damageResource.innerHTML = opts || '<option disabled>No hay recursos</option>';

  // Popular aulas destino en préstamo
  const loanFromRoom = document.getElementById('loanFromRoom');
  if(loanFromRoom){
    loanFromRoom.innerHTML = aulas.map(a => `<option value="${a.id}">${a.nombre || a.name}</option>`).join('');
    loanFromRoom.value = String(roomId);
  }

  // Listbox inferior (si existe)
  const listbox = document.getElementById('recursosListbox');
  if(listbox){ listbox.innerHTML = opts || ''; }

  // Lista visual final con iconos y color de origen
  const cont = document.getElementById('estadoRecursosList');
  if(cont){
    cont.innerHTML = (recursos || []).map(r => {
      const code = r.codigo || r.code || '';
      const origId = Number((getOriginMap()||{})[code] || roomId);
      const c = colorByRoomId(origId);
      const estado = (r.estado || r.status || 'activo').toLowerCase();
      const badge = estado.includes('dañ') || estado.includes('damage') ? 'bg-rose-600' :
                    estado.includes('prest') || estado.includes('loan') ? 'bg-amber-500' :
                    'bg-emerald-600';
      const icon = badge.includes('rose') ? '🔴' : badge.includes('amber') ? '🟡' : '🟢';
      return `<div class="flex items-center justify-between border border-slate-700 rounded-lg px-3 py-2">
        <div class="flex items-center gap-3">
          <span class="aula-color-dot" style="background:${c}"></span>
          <span class="text-slate-100">${r.tipo || r.type || 'Recurso'}</span>
          <span class="text-slate-400">·</span>
          <span class="font-mono">${code}</span>
        </div>
        <span class="text-xs px-2 py-1 rounded ${badge} text-white">${icon} ${estado}</span>
      </div>`;
    }).join('') || '<div class="text-slate-500">Sin recursos</div>';
  }

  // Toast de carga en este room (opcional)
  const toast = document.getElementById('toast');
  if (toast) { toast.classList.remove('hidden'); setTimeout(() => toast.classList.add('hidden'), 3000); }
});
