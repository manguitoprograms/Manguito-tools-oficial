let perfilActual = null;
let usuarioParam = new URLSearchParams(window.location.search).get('u');

function verSeccion(s){
  ['Posts','Amigos','Fotos','Ventas'].forEach(x=>document.getElementById('seccion'+x).classList.add('hidden'));
  document.getElementById('seccion'+s.charAt(0).toUpperCase()+s.slice(1)).classList.remove('hidden');
  if(s==='amigos') cargarAmigos();
  if(s==='fotos') cargarFotos();
}

async function cargarPerfil(){
  let usuario = usuarioParam || (getUser() ? getUser().usuario : null);
  if(!usuario){ ir('login.html'); return; }
  let { data } = await supabaseClient.from('usuarios').select('*').eq('usuario', usuario).single();
  if(!data) return;
  perfilActual = data;
  document.getElementById('perfilNombre').innerText = data.nombres + ' ' + (data.apellidos||'');
  document.getElementById('perfilUsuario').innerText = '@' + data.usuario;
  document.getElementById('perfilUbic').innerText = '📍 ' + (data.direccion||'') + ' ' + (data.pais||'');
  document.getElementById('perfilBio').innerText = data.biografia || '';
  if(data.foto_perfil) document.getElementById('perfilAvatar').src = data.foto_perfil;
  if(data.foto_portada){ let p=document.getElementById('perfilPortada'); p.src=data.foto_portada; p.style.display='block'; }

  let yo = getUser();
  let esMio = yo && yo.usuario === data.usuario;

  // Amigos y Seguidores
  let { data:amigos } = await supabaseClient.from('amigos').select('*').eq('estado','aceptado').or(`de.eq.${usuario},para.eq.${usuario}`);
  document.getElementById('perfilAmigos').innerText = (amigos||[]).length + ' amigos';
  let { data:segs } = await supabaseClient.from('seguidores').select('*').eq('seguido', usuario);
  document.getElementById('perfilSeguidores').innerText = (segs||[]).length + ' seguidores';

  if(esMio){
    document.getElementById('botonesPerfil').innerHTML = '<b>Este es tu perfil</b> <button class="btn2" onclick="ir(\'publicar.html\')">+ Publicar</button>';
    document.getElementById('editarBox').classList.remove('hidden');
  } else {
    document.getElementById('editarBox').classList.add('hidden');
    // ¿Ya es amigo? ¿Pendiente?
    if(yo){
      let { data:rel } = await supabaseClient.from('amigos').select('*').or(`and(de.eq.${yo.usuario},para.eq.${usuario}),and(de.eq.${usuario},para.eq.${yo.usuario})`);
      if(rel && rel.length){
        let r = rel[0];
        if(r.estado==='pendiente'){
          if(r.de===yo.usuario) document.getElementById('btnAmigo').innerText = '⏳ Solicitud enviada - Cancelar';
          else document.getElementById('btnAmigo').innerText = '✅ Aceptar solicitud';
        } else if(r.estado==='aceptado'){
          document.getElementById('btnAmigo').innerText = '✓ Amigos - Eliminar';
        }
      }
    }
  }

  let { data:posts } = await supabaseClient.from('publicaciones').select('*').eq('usuario', usuario).order('creado_en',{ascending:false});
  document.getElementById('perfilTrabajos').innerHTML = (!posts||!posts.length) ? 'Sin publicaciones' : posts.map(p=>{
    let fotos = p.foto_url ? p.foto_url.split(',').filter(f=>f) : [];
    return `<div style="background:#f0f2f5;padding:12px;border-radius:10px;margin-bottom:10px"><b>${p.titulo}</b><p>${p.descripcion}</p>${fotos.map(f=>`<img src="${f}" style="width:100px;height:100px;object-fit:cover;border-radius:10px;margin-right:6px" onclick="window.open('${f}')">`).join('')}</div>`;
  }).join('');

  let { data:ventas } = await supabaseClient.from('ventas').select('*').eq('usuario', usuario).order('creado_en',{ascending:false});
  document.getElementById('perfilVentas').innerHTML = (!ventas||!ventas.length) ? 'Sin ventas' : ventas.map(v=>{
    let fotos = v.foto_url ? v.foto_url.split(',').filter(f=>f) : [];
    return `<div style="background:#f0f2f5;padding:12px;border-radius:10px;margin-bottom:10px"><b>${v.titulo}</b> - ${v.precio||''}<p>${v.descripcion||''}</p>${fotos.map(f=>`<img src="${f}" style="width:100px;height:100px;object-fit:cover;border-radius:10px;margin-right:6px">`).join('')}</div>`;
  }).join('');
}

async function agregarAmigo(){
  if(necesitaLogin()) return;
  let yo = getUser().usuario;
  let otro = perfilActual.usuario;
  let { data:rel } = await supabaseClient.from('amigos').select('*').or(`and(de.eq.${yo},para.eq.${otro}),and(de.eq.${otro},para.eq.${yo})`);
  if(rel && rel.length){
    let r = rel[0];
    if(r.estado==='pendiente' && r.de!==yo){
      // Aceptar
      await supabaseClient.from('amigos').update({estado:'aceptado'}).eq('id', r.id);
      alert('¡Ahora son amigos!');
    } else {
      // Eliminar / Cancelar
      await supabaseClient.from('amigos').delete().eq('id', r.id);
      alert('Solicitud cancelada / Amigo eliminado');
    }
  } else {
    await supabaseClient.from('amigos').insert([{de:yo, para:otro, estado:'pendiente'}]);
    await supabaseClient.from('notificaciones').insert([{para:otro, de:yo, texto:'te envió solicitud de amistad', tipo:'amigo'}]);
    alert('Solicitud de amistad enviada a @' + otro);
  }
  cargarPerfil();
}

function mensajePerfil(){
  if(necesitaLogin()) return;
  localStorage.setItem('chat_para', perfilActual.usuario);
  ir('chat.html');
}
function whatsappPerfil(){
  let num = (perfilActual.whatsapp||perfilActual.celular||'').replace(/[^0-9]/g,'');
  if(!num) return alert('No tiene WhatsApp');
  window.open('https://wa.me/'+num);
}

async function cargarAmigos(){
  let { data:amigos } = await supabaseClient.from('amigos').select('*').eq('estado','aceptado').or(`de.eq.${perfilActual.usuario},para.eq.${perfilActual.usuario}`);
  if(!amigos||!amigos.length){ document.getElementById('listaAmigos').innerHTML='Sin amigos aún'; return; }
  let nombres = amigos.map(a=> a.de===perfilActual.usuario ? a.para : a.de);
  let { data:users } = await supabaseClient.from('usuarios').select('*').in('usuario', nombres);
  document.getElementById('listaAmigos').innerHTML = (users||[]).map(u=>`<div class="flex" style="margin-bottom:10px" onclick="ir('perfil.html?u=${u.usuario}')"><img class="avatar" src="${u.foto_perfil||'https://via.placeholder.com/100'}"><b>${u.nombres} ${u.apellidos||''}</b><span>@${u.usuario}</span></div>`).join('');
}
async function cargarFotos(){
  let { data:posts } = await supabaseClient.from('publicaciones').select('*').eq('usuario', perfilActual.usuario);
  let todas = [];
  (posts||[]).forEach(p=>{ if(p.foto_url) todas.push(...p.foto_url.split(',').filter(f=>f)); });
  document.getElementById('listaFotos').innerHTML = !todas.length ? 'Sin fotos' : todas.map(f=>`<img src="${f}" style="width:120px;height:120px;object-fit:cover;border-radius:10px;margin:4px" onclick="window.open('${f}')">`).join('');
}

function mostrarEditar(){
  document.getElementById('editarPerfil').classList.remove('hidden');
  document.getElementById('editNombre').value = perfilActual.nombres||'';
  document.getElementById('editApellidos').value = perfilActual.apellidos||'';
  document.getElementById('editBio').value = perfilActual.biografia||'';
  document.getElementById('editDireccion').value = perfilActual.direccion||'';
}
async function subirFoto(file){
  if(!file) return '';
  let nombre = Date.now()+'_'+Math.floor(Math.random()*9999)+'_'+file.name.replace(/[^a-zA-Z0-9._-]/g,'_');
  let { error } = await supabaseClient.storage.from('fotos').upload(nombre, file, {upsert:true});
  if(error){ alert('Error: '+error.message); return ''; }
  let { data } = supabaseClient.storage.from('fotos').getPublicUrl(nombre);
  return data.publicUrl;
}
async function guardarPerfil(){
  let foto_perfil = perfilActual.foto_perfil||'';
  let foto_portada = perfilActual.foto_portada||'';
  let f1 = document.getElementById('editFoto').files[0]; if(f1) foto_perfil = await subirFoto(f1);
  let f2 = document.getElementById('editPortada').files[0]; if(f2) foto_portada = await subirFoto(f2);
  let { error } = await supabaseClient.from('usuarios').update({nombres:document.getElementById('editNombre').value, apellidos:document.getElementById('editApellidos').value, biografia:document.getElementById('editBio').value, direccion:document.getElementById('editDireccion').value, foto_perfil, foto_portada}).eq('usuario', perfilActual.usuario);
  if(error){ alert(error.message); return; }
  alert('¡Perfil actualizado!'); location.reload();
}
cargarPerfil();
