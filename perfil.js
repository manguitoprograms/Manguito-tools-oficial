let perfilActual=null; let usuarioParam=new URLSearchParams(window.location.search).get('u');
async function cargarPerfil(){
  let usuario=usuarioParam; if(!usuario){ let yo=getUser(); if(!yo){ir('login.html');return;} usuario=yo.usuario; }
  let {data}=await supabaseClient.from('usuarios').select('*').eq('usuario',usuario).single(); if(!data){alert('Perfil no encontrado');return;} perfilActual=data;
  document.getElementById('perfilNombre').innerText=data.nombres+' '+(data.apellidos||'');
  document.getElementById('perfilUsuario').innerText='@'+data.usuario;
  document.getElementById('perfilUbic').innerText='📍 '+(data.direccion||'')+' , '+(data.pais||'')+' '+(data.codigo_pais||'');
  document.getElementById('perfilAvatar').innerText=(data.nombres||'U')[0];
  document.getElementById('perfilBio').innerText=data.biografia||'Trabajos y ventas de '+data.nombres;
  let yo=getUser(); if(yo&&yo.usuario===data.usuario){ document.getElementById('botonesPerfil').innerHTML='<b>Este es tu perfil</b> <button class="btn2" onclick="ir(\'publicar.html\')">+ Publicar</button>'; }
  let {data:posts}=await supabaseClient.from('publicaciones').select('*').eq('usuario',usuario).order('creado_en',{ascending:false});
  document.getElementById('perfilTrabajos').innerHTML=(!posts||!posts.length)?'Aún no publica trabajos':posts.map(p=>`<p>• <b>${p.titulo}</b> - ${p.descripcion}</p>`).join('');
  let {data:ventas}=await supabaseClient.from('ventas').select('*').eq('usuario',usuario).order('creado_en',{ascending:false});
  document.getElementById('perfilVentas').innerHTML=(!ventas||!ventas.length)?'Aún no vende nada':ventas.map(v=>`<p>• <b>${v.titulo}</b> - <span class="badge">${v.precio||''}</span></p>`).join('');
  let {data:segs}=await supabaseClient.from('seguidores').select('*').eq('seguido',usuario);
  document.getElementById('perfilSeguidores').innerText=(segs||[]).length+' seguidores';
}
async function seguir(){ if(necesitaLogin())return; await supabaseClient.from('seguidores').insert([{seguidor:getUser().usuario,seguido:perfilActual.usuario}]); alert('¡Ahora sigues a @'+perfilActual.usuario); cargarPerfil(); }
function mensajePerfil(){ if(necesitaLogin())return; localStorage.setItem('chat_para',perfilActual.usuario); ir('chat.html'); }
function whatsappPerfil(){ if(!perfilActual.whatsapp){alert('No tiene WhatsApp');return;} window.open('https://wa.me/'+perfilActual.whatsapp.replace(/[^0-9]/g,'')); }
cargarPerfil(); 
