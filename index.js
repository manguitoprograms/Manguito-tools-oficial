let usuariosMap = {};
let todoGlobal = [];

async function cargarTodo(){
  let { data:users } = await supabaseClient.from('usuarios').select('*');
  usuariosMap = {};
  (users||[]).forEach(u=> usuariosMap[u.usuario]=u);

  let yo = getUser();
  if(yo && usuariosMap[yo.usuario]){
    let foto = usuariosMap[yo.usuario].foto_perfil || 'https://via.placeholder.com/100';
    let a1 = document.getElementById('topAvatar'); if(a1) a1.src = foto;
    let a2 = document.getElementById('miAvatar'); if(a2) a2.src = foto;
  }

  // HISTORIAS
  let { data:hist } = await supabaseClient.from('historias').select('*').order('creado_en',{ascending:false}).limit(20);
  let storiesEl = document.getElementById('stories');
  if(storiesEl){
    storiesEl.innerHTML = (!hist||!hist.length) ? 'Sin historias - Sé el primero' : hist.map(h=>{
      let u = usuariosMap[h.usuario]||{};
      let fotoHist = h.foto_url || u.foto_perfil || 'https://via.placeholder.com/200';
      return `<div class="story" onclick="verHistoria(${h.id})"><img src="${fotoHist}"><img class="avatar" src="${u.foto_perfil||'https://via.placeholder.com/100'}"><b>${u.nombres||h.usuario}</b></div>`;
    }).join('');
  }

  // CONTACTOS
  let contactosEl = document.getElementById('contactos');
  if(contactosEl){
    contactosEl.innerHTML = (users||[]).slice(0,8).map(u=>`<div class="flex" style="margin-bottom:10px;cursor:pointer" onclick="ir('chat.html?u=${u.usuario}')"><img class="avatar" src="${u.foto_perfil||'https://via.placeholder.com/100'}"><b>${u.nombres||u.usuario}</b></div>`).join('');
  }

  // FEED - TRABAJOS + VENTAS
  let { data:posts } = await supabaseClient.from('publicaciones').select('*').order('creado_en',{ascending:false}).limit(30);
  let { data:ventas } = await supabaseClient.from('ventas').select('*').order('creado_en',{ascending:false}).limit(30);
  let todo = [];
  (posts||[]).forEach(p=> todo.push({...p, _tipo:'trabajo'}));
  (ventas||[]).forEach(v=> todo.push({...v, _tipo:'venta'}));
  todo.sort((a,b)=> new Date(b.creado_en)-new Date(a.creado_en));
  todoGlobal = todo;

  mostrarFeed(todo);
}

function mostrarFeed(todo){
  let feedEl = document.getElementById('feed');
  if(!feedEl) return;
  if(!todo.length){ feedEl.innerHTML = '<div class="card">Sin publicaciones - ¡Sé el primero!</div>'; return; }

  feedEl.innerHTML = todo.map(p=>{
    let u = usuariosMap[p.usuario]||{};
    let fotos = p.foto_url ? p.foto_url.split(',').filter(f=>f) : [];
    // ARREGLO: Solo muestra descripcion, NO titulo + descripcion duplicado
    let texto = (p.descripcion||p.titulo||'').trim();
    // Si el titulo es igual al inicio de la descripcion, no lo repetimos
    let tituloMostrar = '';
    if(p.titulo && p.descripcion && p.titulo.trim() !== p.descripcion.trim().slice(0, p.titulo.trim().length)){
      tituloMostrar = `<b>${p.titulo}</b><br>`;
    }
    // ARREGLO: Solo 1 foto grande, no todas encimadas
    let fotoHtml = '';
    if(fotos.length){
      fotoHtml = `<img class="postImg" src="${fotos[0]}" onclick="window.open('${fotos[0]}')">`;
      if(fotos.length>1){
        fotoHtml += `<div class="flex" style="margin-top:8px">${fotos.slice(1,4).map(f=>`<img src="${f}" style="width:80px;height:80px;object-fit:cover;border-radius:10px" onclick="window.open('${f}')">`).join('')}</div>`;
      }
    }
    let fecha = p.creado_en ? new Date(p.creado_en).toLocaleDateString()+' '+new Date(p.creado_en).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}) : '';

    return `<div class="card">
      <div class="flex">
        <img class="avatar" src="${u.foto_perfil||'https://via.placeholder.com/100'}" onclick="ir('perfil.html?u=${p.usuario}')">
        <div style="min-width:0">
          <b onclick="ir('perfil.html?u=${p.usuario}')" style="cursor:pointer">${u.nombres||p.usuario} ${u.apellidos||''}</b><br>
          <small style="color:#65676b">@${p.usuario} • ${fecha}</small><br>
          <small>📍 ${p.ubicacion||''} • ${p._tipo==='venta'?'🛒 Venta':'🧑‍🔧 Trabajo'}</small>
        </div>
      </div>
      <p style="margin:10px 0;word-break:break-word">${tituloMostrar}${texto}</p>
      ${p.precio?`<span class="badge">💰 ${p.precio}</span>`:''}
      ${fotoHtml}
      <div class="flex" style="border-top:1px solid #eee;margin-top:10px;padding-top:8px">
        <div class="likeBtn" onclick="darLike(${p.id},'${p._tipo}',this)">👍 Me gusta</div>
        <div class="likeBtn" onclick="verComentarios(${p.id},'${p._tipo}')">💬 Comentar</div>
        <div class="likeBtn" onclick="compartir(${p.id},'${p._tipo}')">↗️ Compartir</div>
        <div class="likeBtn" onclick="ir('chat.html?u=${p.usuario}')">💬 Mensaje</div>
      </div>
      <div id="com-${p._tipo}-${p.id}" class="hidden">
        <input placeholder="Escribe un comentario..." onkeydown="if(event.key==='Enter') comentar(${p.id},'${p._tipo}',this)">
        <div id="lista-com-${p._tipo}-${p.id}"></div>
      </div>
    </div>`;
  }).join('');
}

async function verHistoria(id){
  let { data:h } = await supabaseClient.from('historias').select('*').eq('id', id).single();
  if(!h) return;
  let { data:likes } = await supabaseClient.from('historia_likes').select('*').eq('historia_id', id);
  let ya = (likes||[]).some(l=> l.usuario===getUser()?.usuario);
  let textoLimpio = (h.texto||'').split('|FONDO:')[0];
  let r = confirm(`Historia de @${h.usuario}\n${textoLimpio}\n\n❤️ Likes: ${(likes||[]).length}\n\n¿Darle Like? OK = Like`);
  if(r && !ya && getUser()) await supabaseClient.from('historia_likes').insert([{historia_id:id, usuario:getUser().usuario}]);
  if(h.foto_url) window.open(h.foto_url);
}

async function darLike(id, tipo, el){
  if(necesitaLogin()) return;
  el.classList.toggle('activo');
  el.innerText = el.classList.contains('activo') ? '👍 Me gusta ✓' : '👍 Me gusta';
  await supabaseClient.from('likes').insert([{usuario:getUser().usuario, publicacion_id:id, tipo}]);
}

async function verComentarios(id, tipo){
  let box = document.getElementById(`com-${tipo}-${id}`);
  box.classList.toggle('hidden');
  let { data } = await supabaseClient.from('comentarios').select('*').eq('publicacion_id', id).order('creado_en',{ascending:false});
  document.getElementById(`lista-com-${tipo}-${id}`).innerHTML = (!data||!data.length) ? '<p style="color:#999;margin-top:8px">Sin comentarios</p>' : data.map(c=>`<div style="background:#f0f2f5;padding:8px;border-radius:10px;margin-top:6px"><b>@${c.usuario}</b> ${c.texto}</div>`).join('');
}

async function comentar(id, tipo, input){
  if(necesitaLogin()) return;
  if(!input.value.trim()) return;
  await supabaseClient.from('comentarios').insert([{usuario:getUser().usuario, publicacion_id:id, texto:input.value, tipo}]);
  input.value='';
  let box = document.getElementById(`com-${tipo}-${id}`);
  if(box.classList.contains('hidden')) box.classList.remove('hidden');
  verComentarios(id, tipo);
  setTimeout(()=> verComentarios(id, tipo), 300);
}

async function compartir(id, tipo){
  if(necesitaLogin()) return;
  await supabaseClient.from('compartidos').insert([{usuario:getUser().usuario, publicacion_id:id}]);
  alert('¡Compartido!');
}

function buscar(q){
  if(!q) return mostrarFeed(todoGlobal);
  let filtrado = todoGlobal.filter(p=> (p.descripcion||'').toLowerCase().includes(q.toLowerCase()) || (p.titulo||'').toLowerCase().includes(q.toLowerCase()) || (p.usuario||'').toLowerCase().includes(q.toLowerCase()));
  mostrarFeed(filtrado);
}

cargarTodo();
