async function cargar(){
  let u=getUser();
  if(u){ document.getElementById('topBtns').classList.add('hidden'); document.getElementById('topUser').classList.remove('hidden'); document.getElementById('nombreTop').innerText='@'+u.usuario; }
  let {data}=await supabaseClient.from('publicaciones').select('*').order('creado_en',{ascending:false});
  let feed=document.getElementById('feed');
  if(!data||!data.length) feed.innerHTML='<div class="card">Aún no hay publicaciones. ¡Sé el primero!</div>';
  else feed.innerHTML=data.map(p=>`<div class="card"><div class="flex"><div class="avatar" onclick="ir('perfil.html?u=${p.usuario}')">${(p.nombre||'U')[0]}</div><div><b>${p.nombre} @${p.usuario}</b><br><small>📍 ${p.ubicacion||''} ${p.pais||''}</small></div></div><h3>${p.titulo||''}</h3><p>${p.descripcion||''}</p>${p.foto_url?`<img class="post" src="${p.foto_url}">`:''}<div class="flex"><button class="btn2" onclick="darLike('${p.id}')">❤️ Like</button><button class="btn2" onclick="comentar('${p.id}')">💬 Comentar</button><button class="btn2" onclick="ir('perfil.html?u=${p.usuario}')">👤 Perfil</button></div><div id="com-${p.id}"></div></div>`).join('');
  let {data:c}=await supabaseClient.from('comentarios').select('*').order('creado_en',{ascending:false}).limit(30);
  if(c) c.forEach(x=>{let el=document.getElementById('com-'+x.publicacion_id); if(el) el.innerHTML+=`<div style="font-size:13px;margin-top:6px"><b>@${x.usuario}:</b> ${x.comentario}</div>`;});
}
async function darLike(id){ if(necesitaLogin())return; await supabaseClient.from('likes').insert([{publicacion_id:id,usuario:getUser().usuario}]); alert('❤️ Like dado'); }
async function comentar(id){ if(necesitaLogin())return; let t=prompt('Tu comentario:'); if(!t)return; await supabaseClient.from('comentarios').insert([{publicacion_id:id,usuario:getUser().usuario,comentario:t}]); alert('Comentado'); cargar(); }
cargar();
