let todasPubs = [];
let filtroActual = 'todo';
let textoBuscar = '';

async function cargar(){
  let u = getUser();
  if(u){
    document.getElementById('topBtns').classList.add('hidden');
    document.getElementById('topUser').classList.remove('hidden');
    document.getElementById('nombreTop').innerText = '@' + u.usuario;
    let foto = document.getElementById('fotoTop');
    if(u.foto_perfil) foto.src = u.foto_perfil;
    else foto.src = 'https://via.placeholder.com/100';
    cargarNoti();
  }

  // Traer trabajos + ventas juntos
  let { data:trabajos } = await supabaseClient.from('publicaciones').select('*').order('creado_en',{ascending:false});
  let { data:ventas } = await supabaseClient.from('ventas').select('*').order('creado_en',{ascending:false});

  let lista = [];
  (trabajos||[]).forEach(p=> lista.push({...p, tipo:'trabajo'}));
  (ventas||[]).forEach(v=> lista.push({...v, tipo:'venta'}));

  // Ordenar por fecha
  lista.sort((a,b)=> new Date(b.creado_en) - new Date(a.creado_en));
  todasPubs = lista;
  mostrarFeed();
  cargarComentarios();
}

function mostrarFeed(){
  let feed = document.getElementById('feed');
  let lista = todasPubs.filter(p=>{
    if(filtroActual!=='todo' && p.tipo!==filtroActual) return false;
    if(textoBuscar){
      let t = (p.titulo+' '+p.descripcion+' '+p.usuario+' '+p.ubicacion).toLowerCase();
      if(!t.includes(textoBuscar)) return false;
    }
    return true;
  });

  if(!lista.length){
    feed.innerHTML = '<div class="card">No hay nada todavía. ¡Sé el primero en publicar!</div>';
    return;
  }

  feed.innerHTML = lista.map(p=>{
    let fotos = p.foto_url ? p.foto_url.split(',').filter(f=>f) : [];
    let fotosHtml = fotos.map(f=>`<img class="post" src="${f}" onclick="window.open('${f}')">`).join('');
    let etiqueta = p.tipo=='venta' ? `🛒 Venta - <span class="badge">${p.precio||''}</span>` : `🔧 Trabajo`;
    return `<div class="card">
      <div class="flex">
        <img class="avatar" src="${p.foto_perfil||'https://via.placeholder.com/100'}" onclick="ir('perfil.html?u=${p.usuario}')">
        <div><b>${p.nombre||''} @${p.usuario}</b><br><small>📍 ${p.ubicacion||''} ${p.pais||''} • ${etiqueta}</small></div>
      </div>
      <h3>${p.titulo||''}</h3>
      <p>${p.descripcion||''}</p>
      ${fotosHtml}
      <div class="flex" style="margin-top:10px">
        <button class="btn2" onclick="darLike('${p.id}','${p.tipo}')">❤️ Like</button>
        <button class="btn2" onclick="verLikes('${p.id}','${p.tipo}')">👀 Ver Likes</button>
        <button class="btn2" onclick="comentar('${p.id}','${p.tipo}')">💬 Comentar</button>
        <button class="btn2" onclick="ir('perfil.html?u=${p.usuario}')">👤 Perfil</button>
        ${p.tipo=='venta' ? `<button class="btn2" onclick="window.open('https://wa.me/${(p.whatsapp||'').replace(/[^0-9]/g,'')}')">📱 WhatsApp</button>` : ''}
      </div>
      <div id="com-${p.tipo}-${p.id}" style="margin-top:8px"></div>
    </div>`;
  }).join('');
}

async function cargarComentarios(){
  let { data:c } = await supabaseClient.from('comentarios').select('*').order('creado_en',{ascending:false}).limit(50);
  if(!c) return;
  c.forEach(x=>{
    let el = document.getElementById('com-trabajo-'+x.publicacion_id) || document.getElementById('com-venta-'+x.publicacion_id);
    if(el) el.innerHTML += `<div style="font-size:13px;margin-top:6px;background:#0f172a;padding:8px;border-radius:10px"><b>@${x.usuario}:</b> ${x.comentario}</div>`;
  });
}

async function darLike(id, tipo){
  if(necesitaLogin()) return;
  let tabla = tipo=='venta' ? 'ventas' : 'publicaciones';
  await supabaseClient.from('likes').insert([{ publicacion_id:id, usuario:getUser().usuario }]);
  // Notificación
  let { data:pub } = await supabaseClient.from(tabla).select('*').eq('id', id).single();
  if(pub && pub.usuario !== getUser().usuario){
    await supabaseClient.from('notificaciones').insert([{ para:pub.usuario, de:getUser().usuario, texto:'le dio Like a tu publicación: '+pub.titulo, tipo:'like' }]);
  }
  alert('❤️ Like dado');
}

async function verLikes(id, tipo){
  let { data } = await supabaseClient.from('likes').select('*').eq('publicacion_id', id);
  if(!data || !data.length){ alert('Aún nadie dio Like'); return; }
  alert('❤️ Likes de:\n' + data.map(l=>'@'+l.usuario).join('\n'));
}

async function comentar(id, tipo){
  if(necesitaLogin()) return;
  let t = prompt('Tu comentario:');
  if(!t) return;
  await supabaseClient.from('comentarios').insert([{ publicacion_id:id, usuario:getUser().usuario, comentario:t }]);
  // Notificación al dueño
  let tabla = tipo=='venta' ? 'ventas' : 'publicaciones';
  let { data:pub } = await supabaseClient.from(tabla).select('*').eq('id', id).single();
  if(pub && pub.usuario !== getUser().usuario){
    await supabaseClient.from('notificaciones').insert([{ para:pub.usuario, de:getUser().usuario, texto:'comentó tu publicación: '+t, tipo:'comentario' }]);
  }
  alert('Comentado');
  cargar();
}

async function cargarNoti(){
  let u = getUser(); if(!u) return;
  let { data } = await supabaseClient.from('notificaciones').select('*').eq('para', u.usuario).eq('visto', false);
  if(data && data.length) document.getElementById('numNoti').innerText = data.length;
}

function filtrar(){
  textoBuscar = document.getElementById('buscador').value.toLowerCase();
  mostrarFeed();
}
function filtroTodo(){ filtroActual='todo'; mostrarFeed(); }
function filtroTipo(t){ filtroActual=t; mostrarFeed(); }

cargar();
