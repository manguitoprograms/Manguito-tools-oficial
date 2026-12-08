let para = localStorage.getItem('chat_para') || 'Todos';
document.getElementById('chatPara').innerText = '@' + para;

async function cargarChat(){
  let { data } = await supabaseClient.from('mensajes').select('*').order('creado_en',{ascending:true}).limit(100);
  document.getElementById('mensajes').innerHTML = (data||[]).map(m=>{
    let contenido = '';
    if(m.tipo=='imagen') contenido = `<br><img src="${m.archivo_url}" style="width:200px;border-radius:14px">`;
    else if(m.tipo=='video') contenido = `<br><video src="${m.archivo_url}" controls style="width:220px;border-radius:14px"></video>`;
    else if(m.tipo=='audio') contenido = `<br><audio src="${m.archivo_url}" controls></audio>`;
    else contenido = `<br>${m.mensaje}`;
    return `<p><b>@${m.de}:</b> ${contenido}</p>`;
  }).join('');
}

async function enviarChat(){
  if(necesitaLogin()) return;
  let t = document.getElementById('chatTexto').value; if(!t) return;
  await supabaseClient.from('mensajes').insert([{ de:getUser().usuario, para:para, mensaje:t, tipo:'texto' }]);
  document.getElementById('chatTexto').value=''; cargarChat();
}

async function enviarArchivo(){
  if(necesitaLogin()) return;
  let f = document.getElementById('chatFile').files[0]; if(!f) return;
  let tipo = f.type.startsWith('image') ? 'imagen' : f.type.startsWith('video') ? 'video' : 'audio';
  let nombre = Date.now() + '_' + f.name.replace(/ /g,'_');
  let { error } = await supabaseClient.storage.from('fotos').upload(nombre, f);
  if(error){ alert(error.message); return; }
  let { data } = supabaseClient.storage.from('fotos').getPublicUrl(nombre);
  await supabaseClient.from('mensajes').insert([{ de:getUser().usuario, para:para, mensaje:'', tipo:tipo, archivo_url:data.publicUrl }]);
  cargarChat();
}
cargarChat();
setInterval(cargarChat, 3000);
