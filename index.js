let usuariosMap = {};
async function cargarTodo(){
  let { data:users } = await supabaseClient.from('usuarios').select('*');
  (users||[]).forEach(u=> usuariosMap[u.usuario]=u);
  let yo = getUser();
  if(yo && usuariosMap[yo.usuario]){
    document.getElementById('topAvatar').src = usuariosMap[yo.usuario].foto_perfil||'https://via.placeholder.com/100';
    document.getElementById('miAvatar').src = usuariosMap[yo.usuario].foto_perfil||'https://via.placeholder.com/100';
  }

  // HISTORIAS
  let { data:hist } = await supabaseClient.from('historias').select('*').order('creado_en',{ascending:false}).limit(20);
  document.getElementById('stories').innerHTML = (!hist||!hist.length) ? 'Sin historias - Sé el primero' : hist.map(h=>{
    let u = usuariosMap[h.usuario]||{};
    return `<div class="story" onclick="verHistoria(${h.id})"><img src="${h.foto_url||u.foto_perfil||'https://via.placeholder.com/200'}"><img class="avatar" src="${u.foto_perfil||'https://via.placeholder.com/100'}"><b>${u.nombres||h.usuario}</b></div>`;
  }).join('');

  // CONTACTOS MESSENGER
  document.getElementById('contactos').innerHTML = (users||[]).slice(0,8).map(u=>`<div class="flex" style="margin-bottom:10px;cursor:pointer" onclick="ir('chat.html?u=${u.usuario}')"><img class="avatar" src="${u.foto_perfil||'https://via.placeholder.com/100'}"><b>${u.nombres||u.usuario}</b></div>`).join('');

  // FEED - TRABAJOS + VENTAS JUNTOS
  let { data:posts } = await supabaseClient.from('publicaciones').select('*').order('creado_en',{ascending:false}).limit(30);
  let { data:ventas } = await supabaseClient.from('ventas').select('*').order('creado_en',{ascending:false}).limit(30);
  let todo = [];
  (posts||[]).forEach(p=> todo.push({...p, _tipo:'trabajo'}));
  (ventas||[]).forEach(v=> todo.push({...v, _tipo:'venta'}));
  todo.sort((a,b)=> new Date(b.creado_en)-new Date(a.creado_en));

  document.getElementById('feed').innerHTML = !todo.length ? 'Sin publicaciones' : todo.map(p=>{
    let u = usuariosMap[p.usuario]||{};
    let fotos = p.foto_url ? p.foto_url.split(',').filter(f=>f) : [];
    return `<div class="card">
      <div class="flex"><img class="avatar" src="${u.foto_perfil||'https://via.placeholder.com/100'}" onclick="ir('perfil.html?u=${p.usuario}')"><div><b onclick="ir('perfil.html?u=${p.usuario}')" style="cursor:pointer">${u.nombres||p.usuario} ${u.apellidos||''}</b><br><small>@${p.usuario} • 📍 ${p.ubicacion||p.direccion||''} • ${p._tipo==='venta'?'🛒 Venta':'🧑‍🔧 Trabajo'}</small></div></div>
      <p><b>${p.titulo}</b><br>${p.descripcion||''}</p>
      ${p.precio?`<span class="badge">💰 ${p.precio}</span>`:''}
      ${fotos.map(f=>`<img class="postImg" src="${f}" onclick="window.open('${f}')">`).join('')}
      <div class="flex" style="border-top:1px solid #eee;margin-top:10px;padding-top:8px">
        <div class="likeBtn" onclick="darLike(${p.id},'${p._tipo}',this)">👍 Me gusta</div>
        <div class="likeBtn" onclick="verComentarios(${p.id},'${p._tipo}')">💬 Comentar</div>
        <div class="likeBtn" onclick="compartir(${p.id},'${p._tipo}')">↗️ Compartir</div>
        <div class="likeBtn" onclick="ir('chat.html?u=${p.usuario}')">💬 Mensaje</div>
      </div>
      <div id="com-${p._tipo}-${p.id}" class="hidden"><input placeholder="Escribe un comentario..." onkeydown="if(event.key==='Enter') comentar(${p.id},'${p._tipo}',this)"><div id="lista-com-${p._tipo}-${p.id}"></div></div>
    </div>`;
  }).join('');
}
async function verHistoria(id){
  let { data:h } = await supabaseClient.from('historias').select('*').eq('id', id).single();
  if(!h) return;
  let { data:likes } = await supabaseClient.from('historia_likes').select('*').eq('historia_id', id);
  let ya = (likes||[]).some(l=> l.usuario===getUser()?.usuario);
  let r = confirm(`Historia de @${h.usuario}\n${h.texto||''}\n\n❤️ Likes: ${(likes||[]).length}\n\n¿Darle Like a la historia? OK = Like`);
  if(r && !ya && getUser()) await supabaseClient.from('historia_likes').insert([{historia_id:id, usuario:getUser().usuario}]);
  if(h.foto_url) window.open(h.foto_url);
}
async function darLike(id, tipo, el){
  if(necesitaLogin()) return;
  el.classList.toggle('activo'); el.innerText = el.classList.contains('activo') ? '👍 Me gusta ✓' : '👍 Me gusta';
  await supabaseClient.from('likes').insert([{usuario:getUser().usuario, publicacion_id:id, tipo}]);
}
async function verComentarios(id, tipo){
  let box = document.getElementById(`com-${tipo}-${id}`); box.classList.toggle('hidden');
  let { data } = await supabaseClient.from('comentarios').select('*').eq('publicacion_id', id).order('creado_en',{ascending:false});
  document.getElementById(`lista-com-${tipo}-${id}`).innerHTML = (!data||!data.length) ? 'Sin comentarios' : data.map(c=>`<div style="background:#f0f2f5;padding:8px;border-radius:10px;margin-top:6px"><b>@${c.usuario}</b> ${c.texto}</div>`).join('');
}
async function comentar(id, tipo, input){
  if(necesitaLogin()) return;
  if(!input.value.trim()) return;
  await supabaseClient.from('comentarios').insert([{usuario:getUser().usuario, publicacion_id:id, texto:input.value, tipo}]);
  input.value=''; verComentarios(id, tipo); verComentarios(id, tipo);
}
async function compartir(id, tipo){
  if(necesitaLogin()) return;
  await supabaseClient.from('compartidos').insert([{usuario:getUser().usuario, publicacion_id:id}]);
  alert('¡Compartido en tu perfil!');
}
function buscar(q){
  if(!q) return cargarTodo();
  document.getElementById('feed').innerHTML = 'Buscando: ' + q + '...';
  setTimeout(()=> cargarTodo(), 800);
}
cargarTodo();
