let perfilActual = null;
let usuarioParam = new URLSearchParams(window.location.search).get('u');

async function cargarPerfil(){
  let usuario = usuarioParam;
  if(!usuario){
    let yo = getUser();
    if(!yo){ ir('login.html'); return; }
    usuario = yo.usuario;
  }

  let { data } = await supabaseClient.from('usuarios').select('*').eq('usuario', usuario).single();
  if(!data){ alert('Perfil no encontrado'); return; }
  perfilActual = data;

  document.getElementById('perfilNombre').innerText = data.nombres + ' ' + (data.apellidos||'');
  document.getElementById('perfilUsuario').innerText = '@' + data.usuario;
  document.getElementById('perfilUbic').innerText = '📍 ' + (data.direccion||'') + ' , ' + (data.pais||'') + ' ' + (data.codigo_pais||'');
  document.getElementById('perfilBio').innerText = data.biografia || '👋 Hola, soy ' + data.nombres + ', mira mis trabajos y ventas.';
  document.getElementById('perfilContacto').innerText = '📱 ' + (data.celular||'') + ' • ✉️ ' + (data.correo||'');

  // Foto de perfil
  let avatar = document.getElementById('perfilAvatar');
  if(data.foto_perfil){
    avatar.src = data.foto_perfil;
    avatar.innerText = '';
  } else {
    avatar.src = 'https://via.placeholder.com/100';
  }

  // Portada
  if(data.foto_portada){
    let port = document.getElementById('perfilPortada');
    port.src = data.foto_portada;
    port.style.display = 'block';
  }

  // Si es mi perfil, no muestro Seguir / Mensaje, muestro Editar
  let yo = getUser();
  let esMio = yo && yo.usuario === data.usuario;
  if(esMio){
    document.getElementById('botonesPerfil').innerHTML = '<b>Este es tu perfil</b> <button class="btn2" onclick="ir(\'publicar.html\')">+ Publicar</button>';
    document.getElementById('btnEditar').style.display = 'block';
  } else {
    document.getElementById('btnEditar').style.display = 'none';
    // Ver si ya lo sigo
    if(yo){
      let { data:sigo } = await supabaseClient.from('seguidores').select('*').eq('seguidor', yo.usuario).eq('seguido', data.usuario);
      if(sigo && sigo.length){
        document.getElementById('botonesPerfil').innerHTML = '<button class="btn2" onclick="dejarSeguir()">✓ Siguiendo</button> <button class="btn2" onclick="mensajePerfil()">💬 Mensaje</button> <button class="btn2" onclick="whatsappPerfil()">📱 WhatsApp</button>';
      }
    }
  }

  // Trabajos
  let { data:posts } = await supabaseClient.from('publicaciones').select('*').eq('usuario', usuario).order('creado_en',{ascending:false});
  document.getElementById('perfilTrabajos').innerHTML = (!posts||!posts.length) ? 'Aún no publica trabajos' : posts.map(p=>{
    let fotos = p.foto_url ? p.foto_url.split(',').filter(f=>f) : [];
    return `<div style="background:#0f172a;padding:12px;border-radius:14px;margin-bottom:10px">
      <b>${p.titulo}</b><p style="margin:4px 0">${p.descripcion}</p>
      <small>📍 ${p.ubicacion||''}</small><br>
      ${fotos.map(f=>`<img src="${f}" style="width:100px;height:100px;object-fit:cover;border-radius:10px;margin-top:6px;margin-right:6px" onclick="window.open('${f}')">`).join('')}
    </div>`;
  }).join('');

  // Ventas
  let { data:ventas } = await supabaseClient.from('ventas').select('*').eq('usuario', usuario).order('creado_en',{ascending:false});
  document.getElementById('perfilVentas').innerHTML = (!ventas||!ventas.length) ? 'Aún no vende nada' : ventas.map(v=>{
    let fotos = v.foto_url ? v.foto_url.split(',').filter(f=>f) : [];
    return `<div style="background:#0f172a;padding:12px;border-radius:14px;margin-bottom:10px">
      <b>${v.titulo}</b> - <span class="badge">${v.precio||''}</span><p style="margin:4px 0">${v.descripcion||''}</p>
      ${fotos.map(f=>`<img src="${f}" style="width:100px;height:100px;object-fit:cover;border-radius:10px;margin-top:6px;margin-right:6px" onclick="window.open('${f}')">`).join('')}
    </div>`;
  }).join('');

  // Seguidores / Seguidos
  let { data:segs } = await supabaseClient.from('seguidores').select('*').eq('seguido', usuario);
  let { data:seguidos } = await supabaseClient.from('seguidores').select('*').eq('seguidor', usuario);
  document.getElementById('perfilSeguidores').innerText = (segs||[]).length + ' seguidores • ' + (seguidos||[]).length + ' seguidos';
}

async function seguir(){
  if(necesitaLogin()) return;
  let { error } = await supabaseClient.from('seguidores').insert([{ seguidor:getUser().usuario, seguido:perfilActual.usuario }]);
  if(error){ alert('Ya lo sigues'); return; }
  await supabaseClient.from('notificaciones').insert([{ para:perfilActual.usuario, de:getUser().usuario, texto:'empezó a seguirte', tipo:'seguir' }]);
  alert('¡Ahora sigues a @' + perfilActual.usuario);
  cargarPerfil();
}

async function dejarSeguir(){
  if(necesitaLogin()) return;
  await supabaseClient.from('seguidores').delete().eq('seguidor', getUser().usuario).eq('seguido', perfilActual.usuario);
  alert('Dejaste de seguir');
  cargarPerfil();
}

function mensajePerfil(){
  if(necesitaLogin()) return;
  localStorage.setItem('chat_para', perfilActual.usuario);
  ir('chat.html');
}

function whatsappPerfil(){
  if(!perfilActual.whatsapp && !perfilActual.celular){ alert('No tiene WhatsApp'); return; }
  let num = (perfilActual.whatsapp || perfilActual.celular).replace(/[^0-9]/g,'');
  window.open('https://wa.me/' + num);
}

// EDITAR
function mostrarEditar(){
  document.getElementById('editarPerfil').classList.remove('hidden');
  document.getElementById('editNombre').value = perfilActual.nombres || '';
  document.getElementById('editApellidos').value = perfilActual.apellidos || '';
  document.getElementById('editBio').value = perfilActual.biografia || '';
  document.getElementById('editDireccion').value = perfilActual.direccion || '';
}
function cerrarEditar(){
  document.getElementById('editarPerfil').classList.add('hidden');
}

async function subirFoto(file){
  let nombre = Date.now() + '_' + Math.floor(Math.random()*1000) + '_' + file.name.replace(/ /g,'_');
  let { error } = await supabaseClient.storage.from('fotos').upload(nombre, file);
  if(error){ alert(error.message); return ''; }
  let { data } = supabaseClient.storage.from('fotos').getPublicUrl(nombre);
  return data.publicUrl;
}

async function guardarPerfil(){
  let nombre = document.getElementById('editNombre').value;
  let apellidos = document.getElementById('editApellidos').value;
  let bio = document.getElementById('editBio').value;
  let dir = document.getElementById('editDireccion').value;

  let foto_perfil = perfilActual.foto_perfil || '';
  let foto_portada = perfilActual.foto_portada || '';

  let f1 = document.getElementById('editFoto').files[0];
  if(f1) foto_perfil = await subirFoto(f1);

  let f2 = document.getElementById('editPortada').files[0];
  if(f2) foto_portada = await subirFoto(f2);

  let { error } = await supabaseClient.from('usuarios').update({
    nombres:nombre, apellidos:apellidos, biografia:bio, direccion:dir,
    foto_perfil:foto_perfil, foto_portada:foto_portada
  }).eq('usuario', perfilActual.usuario);

  if(error){ alert(error.message); return; }

  // Actualizar mi sesión
  let yo = getUser();
  if(yo && yo.usuario === perfilActual.usuario){
    yo.nombres = nombre; yo.apellidos = apellidos; yo.biografia = bio; yo.direccion = dir; yo.foto_perfil = foto_perfil;
    localStorage.setItem('manguito_user', JSON.stringify(yo));
  }

  alert('¡Perfil actualizado!');
  location.reload();
}

cargarPerfil();
