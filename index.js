var usuariosMap={}; var todoGlobal=[]; var historiaActual=null;
function nombreCompletoDe(u){ if(!u) return ''; return ((u.nombres||'')+' '+(u.apellidos||'')).trim()||u.usuario||''; }
async function cargarTodo(){
  var rU=await supabaseClient.from('usuarios').select('*'); var users=rU.data||[];
  usuariosMap={}; users.forEach(function(u){ usuariosMap[u.usuario]=u; });
  var yo=getUser();
  if(yo && usuariosMap[yo.usuario]){ var f=usuariosMap[yo.usuario].foto_perfil||'https://i.pravatar.cc/100'; var a1=document.getElementById('topAvatar'); if(a1) a1.src=f; var a2=document.getElementById('miAvatar'); if(a2) a2.src=f; var a3=document.getElementById('miAvatar2'); if(a3) a3.src=f; var mf=document.getElementById('menuFoto'); if(mf) mf.src=f; }
  var rH=await supabaseClient.from('historias').select('*').order('creado_en',{ascending:false}).limit(20); var hist=rH.data||[];
  var se=document.getElementById('stories'); if(se){ se.innerHTML=!hist.length?'Sin historias - Sé el primero':hist.map(function(h){ var u=usuariosMap[h.usuario]||{}; var fh=h.foto_url||u.foto_perfil||'https://via.placeholder.com/200'; var esVideo=(h.foto_url||'').toLowerCase().indexOf('.mp4')>=0; var thumb=esVideo?'<div style="width:70px;height:70px;border-radius:50%;background:#000;border:3px solid #00e5ff;display:flex;align-items:center;justify-content:center;font-size:24px">🎬</div>':'<img src="'+fh+'">'; return '<div class="story" onclick="verHistoria('+h.id+')">'+thumb+'<img class="avatar" src="'+(u.foto_perfil||'https://i.pravatar.cc/100')+'"><b>'+nombreCompletoDe(u)+'</b></div>'; }).join(''); }
  var ce=document.getElementById('contactos'); if(ce){ ce.innerHTML=users.slice(0,8).map(function(u){ return '<div class="flex" style="margin-bottom:10px;cursor:pointer" onclick="ir(\'chat.html?u='+u.usuario+'\')"><img class="avatar" src="'+(u.foto_perfil||'https://i.pravatar.cc/100')+'"><b>'+nombreCompletoDe(u)+'</b></div>'; }).join(''); }
  var rP=await supabaseClient.from('publicaciones').select('*').order('creado_en',{ascending:false}).limit(30);
  var rV=await supabaseClient.from('ventas').select('*').order('creado_en',{ascending:false}).limit(30);
  var todo=[]; (rP.data||[]).forEach(function(p){ p._tipo='trabajo'; todo.push(p); }); (rV.data||[]).forEach(function(v){ v._tipo='venta'; todo.push(v); });
  todo.sort(function(a,b){ return new Date(b.creado_en)-new Date(a.creado_en); }); todoGlobal=todo;
  var rL=await supabaseClient.from('likes').select('*'); var rC=await supabaseClient.from('comentarios').select('*'); var rS=await supabaseClient.from('compartidos').select('*'); var rVi=await supabaseClient.from('vistas').select('*');
  var likesAll=rL.data||[]; var comAll=rC.data||[]; var compAll=rS.data||[]; var viewsAll=rVi.data||[];
  todo.forEach(function(p){
    p._likes=likesAll.filter(function(l){ return l.publicacion_id===p.id; }).length;
    p._ya=likesAll.some(function(l){ return l.publicacion_id===p.id && l.usuario===(yo&&yo.usuario); });
    p._coms=comAll.filter(function(c){ return c.publicacion_id===p.id; }).length;
    p._compartidos=compAll.filter(function(c){ return c.publicacion_id===p.id; }).length;
    p._vistas=viewsAll.filter(function(v){ return v.publicacion_id===p.id; }).length;
    if(yo && !viewsAll.some(function(v){ return v.publicacion_id===p.id && v.usuario===yo.usuario; })){ supabaseClient.from('vistas').insert([{usuario:yo.usuario,publicacion_id:p.id}]); }
  });
  mostrarFeed(todo);
}
function mostrarFeed(todo){
  var fe=document.getElementById('feed'); if(!fe) return;
  if(!todo.length){ fe.innerHTML='<div class="card">Sin publicaciones - Sé el primero en Nexo!</div>'; return; }
  var html=''; todo.forEach(function(p){
    var u=usuariosMap[p.usuario]||{}; var fotos=p.foto_url?p.foto_url.split(',').filter(function(f){return f; }):[]; var texto=(p.descripcion||p.titulo||'').trim();
    var fotoHtml=''; if(fotos.length) fotoHtml='<img class="postImg" src="'+fotos[0]+'" onclick="window.open(\''+fotos[0]+'\')">';
    var fecha=p.creado_en?new Date(p.creado_en).toLocaleDateString()+' '+new Date(p.creado_en).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}):'';
    var precioHtml=p.precio?'<span class="badge">💰 '+p.precio+'</span>':'';
    html+='<div class="card"><div class="flex"><img class="avatar" src="'+(u.foto_perfil||'https://i.pravatar.cc/100')+'" onclick="ir(\'perfil.html?u='+p.usuario+'\')"><div style="min-width:0"><b>'+nombreCompletoDe(u)+'</b><br><small style="color:#a1a1aa">@'+p.usuario+' • '+fecha+'</small><br><small>📍 '+(p.ubicacion||'')+' • '+(p._tipo==='venta'?'🛒 Venta':'🧑‍🔧 Trabajo')+'</small></div></div><p style="margin:10px 0">'+texto+'</p>'+precioHtml+fotoHtml+'<div class="flex" style="justify-content:space-between;margin-top:10px;padding:8px 4px;border-bottom:1px solid rgba(255,255,255,.1);color:#a1a1aa;font-size:14px"><span>👍❤️ '+(p._likes||0)+' Me gusta</span><span onclick="abrirComentarios('+p.id+',\''+p._tipo+'\')" style="cursor:pointer">'+(p._coms||0)+' comentarios • '+(p._compartidos||0)+' compartidas</span><span>👁️ '+(p._vistas||0)+' vistas</span></div><div class="flex" style="padding-top:8px"><div class="likeBtn '+(p._ya?'activo':'')+'" onclick="darLike('+p.id+',\''+p._tipo+'\')">👍 Me gusta ('+(p._likes||0)+')</div><div class="likeBtn" onclick="abrirComentarios('+p.id+',\''+p._tipo+'\')">💬 Comentar ('+(p._coms||0)+')</div><div class="likeBtn" onclick="compartir('+p.id+',\''+p._tipo+'\')">↗️ Compartir ('+(p._compartidos||0)+')</div><div class="likeBtn" onclick="ir(\'chat.html?u='+p.usuario+'\')">💬 Mensaje</div></div></div>';
  }); fe.innerHTML=html;
}
function abrirComentarios(id,tipo){
  var p=null; for(var i=0;i<todoGlobal.length;i++){ if(todoGlobal[i].id===id){ p=todoGlobal[i]; break; } } if(!p) return;
  var yo=getUser(); var old=document.getElementById('modalCom'); if(old) old.remove();
  var div=document.createElement('div'); div.id='modalCom'; div.style.cssText='position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,.7);z-index:999;display:flex;align-items:center;justify-content:center;padding:12px';
  var fotoPost=p.foto_url?'<img src="'+p.foto_url.split(',')[0]+'" style="width:100%;height:auto;object-fit:contain;background:#000;border-radius:10px">':'';
  div.innerHTML='<div style="background:#141428;width:100%;max-width:550px;max-height:85vh;border-radius:16px;overflow:hidden;display:flex;flex-direction:column;border:1px solid rgba(255,255,255,.15)"><div class="flex" style="padding:14px;border-bottom:1px solid rgba(255,255,255,.1);justify-content:space-between"><b>💬 Comentarios en Nexo</b><button class="btn2" onclick="document.getElementById(\'modalCom\').remove()">✕</button></div><div style="padding:12px;border-bottom:1px solid rgba(255,255,255,.1);max-height:200px;overflow:auto"><p>'+(p.descripcion||p.titulo||'')+'</p>'+fotoPost+'<div style="margin-top:8px;color:#a1a1aa;font-size:14px">👍 '+(p._likes||0)+' Me gusta • 👁️ '+(p._vistas||0)+' vistas • ↗️ '+(p._compartidos||0)+' compartidas</div></div><div id="listaComModal" style="flex:1;overflow:auto;padding:12px">Cargando comentarios...</div><div class="flex" style="padding:10px;border-top:1px solid rgba(255,255,255,.1)"><img class="avatar" src="'+((yo&&usuariosMap[yo.usuario]&&usuariosMap[yo.usuario].foto_perfil)||'https://i.pravatar.cc/100')+'"><input id="inputComModal" placeholder="Escribe tu comentario..." style="flex:1;margin:0" onkeydown="if(event.key===\'Enter\') enviarComentarioModal('+p.id+',\''+tipo+'\')"><button class="btn" onclick="enviarComentarioModal('+p.id+',\''+tipo+'\')">➤</button></div></div>';
  document.body.appendChild(div); div.addEventListener('click',function(e){ if(e.target===div) div.remove(); }); cargarComentariosModal(id,tipo);
}
async function cargarComentariosModal(id,tipo){
  var r=await supabaseClient.from('comentarios').select('*').eq('publicacion_id',id).order('creado_en',{ascending:true}); var data=r.data||[]; var el=document.getElementById('listaComModal'); if(!el) return;
  if(!data.length){ el.innerHTML='<p style="color:#999;text-align:center">Sin comentarios - Sé el primero en Nexo</p>'; return; }
  var html=''; data.forEach(function(c){ var u=usuariosMap[c.usuario]||{}; var txt=c.texto||c.comentario||''; html+='<div class="flex" style="align-items:flex-start;margin-bottom:12px"><img class="avatar" src="'+(u.foto_perfil||'https://i.pravatar.cc/100')+'"><div style="background:rgba(255,255,255,.08);border-radius:16px;padding:10px 12px;flex:1"><b>'+nombreCompletoDe(u)+'</b><br>'+txt+'</div></div>'; }); el.innerHTML=html; el.scrollTop=el.scrollHeight;
}
async function enviarComentarioModal(id,tipo){
  if(necesitaLogin()) return; var input=document.getElementById('inputComModal'); if(!input||!input.value.trim()) return; var texto=input.value.trim();
  var res=await supabaseClient.from('comentarios').insert([{usuario:getUser().usuario,publicacion_id:id,texto:texto,comentario:texto,tipo:tipo}]);
  if(res.error){ alert('Error al comentar: '+res.error.message); return; } input.value=''; await cargarComentariosModal(id,tipo);
  var p=null; for(var i=0;i<todoGlobal.length;i++){ if(todoGlobal[i].id===id){ p=todoGlobal[i]; break; } } if(p){ p._coms=(p._coms||0)+1; mostrarFeed(todoGlobal); }
}
async function darLike(id,tipo){
  if(necesitaLogin()) return; var p=null; for(var i=0;i<todoGlobal.length;i++){ if(todoGlobal[i].id===id){ p=todoGlobal[i]; break; } } if(!p) return;
  if(p._ya){ var del=await supabaseClient.from('likes').delete().eq('publicacion_id',id).eq('usuario',getUser().usuario); if(del.error){ alert('Error al quitar like: '+del.error.message); return; } p._likes--; p._ya=false; }
  else{ var ins=await supabaseClient.from('likes').insert([{usuario:getUser().usuario,publicacion_id:id,tipo:tipo}]); if(ins.error){ alert('Error al dar like: '+ins.error.message); return; } p._likes++; p._ya=true; }
  mostrarFeed(todoGlobal);
}
async function compartir(id,tipo){
  if(necesitaLogin()) return; var p=null; for(var i=0;i<todoGlobal.length;i++){ if(todoGlobal[i].id===id){ p=todoGlobal[i]; break; } }
  var textoShare='Mira esto en Nexo: '+(p?(p.descripcion||p.titulo||''):'Publicación')+' - '+window.location.origin+'/index.html'; var urlShare=window.location.origin+'/index.html';
  await supabaseClient.from('compartidos').insert([{usuario:getUser().usuario,publicacion_id:id}]); if(p){ p._compartidos=(p._compartidos||0)+1; mostrarFeed(todoGlobal); }
  if(navigator.share){ try{ await navigator.share({title:'Nexo',text:textoShare,url:urlShare}); return; }catch(e){} }
  var opcion=prompt('¿Dónde quieres compartir en Nexo?\n\n1 = WhatsApp\n2 = Facebook\n3 = Copiar link\n\nEscribe 1, 2 o 3');
  if(opcion==='1') window.open('https://wa.me/?text='+encodeURIComponent(textoShare));
  else if(opcion==='2') window.open('https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(urlShare));
  else if(opcion==='3'){ try{ await navigator.clipboard.writeText(urlShare); alert('Link copiado!'); }catch(e){ alert('Link: '+urlShare); } }
}
function buscar(q){ if(!q) return mostrarFeed(todoGlobal); var f=todoGlobal.filter(function(p){ return (p.descripcion||'').toLowerCase().indexOf(q.toLowerCase())>=0||(p.titulo||'').toLowerCase().indexOf(q.toLowerCase())>=0||(p.usuario||'').toLowerCase().indexOf(q.toLowerCase())>=0; }); mostrarFeed(f); }
async function verHistoria(id){
  historiaActual=id;
  var r=await supabaseClient.from('historias').select('*').eq('id',id).single();
  var h=r.data; if(!h) return;
  var yo=getUser();
  var autor=usuariosMap[h.usuario]||{};
  var nombreCompleto=nombreCompletoDe(autor);
  if(h.usuario==='carlos13rq' && !autor.nombres) nombreCompleto='Carlos Ramirez Villanueva';
  var fotoAutor=autor.foto_perfil||'https://i.pravatar.cc/100';
  var esMia=yo && yo.usuario===h.usuario;
  if(yo && !esMia) await supabaseClient.from('historia_vistas').insert([{historia_id:id,usuario:yo.usuario}]);
  var old=document.getElementById('modalHistoria'); if(old) old.remove();
  var div=document.createElement('div'); div.id='modalHistoria';
  div.style.cssText='position:fixed;top:0;left:0;width:100%;height:100%;background:#000;z-index:999;display:flex;align-items:center;justify-content:center;padding:0';
  var tl=(h.texto||'').split('|FONDO:')[0];
  var archivo=h.foto_url||'';
  var esVideo=archivo.toLowerCase().indexOf('.mp4')>=0||archivo.toLowerCase().indexOf('.webm')>=0||archivo.toLowerCase().indexOf('.mov')>=0||archivo.toLowerCase().indexOf('video')>=0;
  var mediaHtml='';
  if(!archivo){ mediaHtml='<div style="width:100%;height:100%;background:linear-gradient(135deg,#00e5ff,#8b5cf6);display:flex;align-items:center;justify-content:center;padding:20px;text-align:center"><b style="color:#fff;font-size:26px">'+tl+'</b></div>'; }
  else if(esVideo){ mediaHtml='<video src="'+archivo+'" controls autoplay loop playsinline style="width:100%;height:100%;object-fit:contain;background:#000"></video>'; }
  else{ mediaHtml='<img src="'+archivo+'" style="width:100%;height:100%;object-fit:contain;background:#000" onerror="this.style.display=\'none\'">'; }
  var tituloTop=esMia?'Tu historia • '+nombreCompleto:nombreCompleto;
  var subTop=esMia?'Tú • Ahora':'@'+h.usuario+' • Ahora';
  var zonaReacciones=''; var zonaEscribir=''; var zonaBotones='';
  if(esMia){
    zonaReacciones='<div style="padding:10px;text-align:center;background:#000;color:#a1a1aa;font-size:13px">Esta es tu historia - Solo tú ves quién la vio</div>';
    zonaEscribir='';
    zonaBotones='<div class="flex" style="padding:8px;gap:6px;background:#000"><button class="btn2" style="flex:1" onclick="mostrarVistasHistoria()">👁️ Ver quién vio</button><button class="btn2" style="flex:1" onclick="mostrarReaccionesHistoria()">❤️ Ver reacciones</button><button class="btn2" style="flex:1;background:rgba(255,60,60,.2);color:#ff8a8a" onclick="borrarMiHistoria()">🗑️ Borrar</button></div>';
  } else {
    zonaReacciones='<div id="reaccionesRow" style="padding:10px;display:flex;gap:8px;justify-content:center;background:#000"></div>';
    zonaEscribir='<div class="flex" style="padding:10px;background:#000;gap:6px"><input id="inputHistoriaCom" placeholder="Escribe a '+nombreCompleto+'..." style="flex:1;margin:0;border-radius:24px"><button class="btn" style="border-radius:50%;width:42px;height:42px;padding:0" onclick="enviarComHistoria()">➤</button></div>';
    zonaBotones='<div class="flex" style="padding:8px;gap:6px;background:#000"><button class="btn2" style="flex:1" onclick="mostrarVistasHistoria()">👁️ Ver quién vio</button><button class="btn2" style="flex:1" onclick="mostrarComHistoria()">💬 Comentarios</button></div>';
  }
  div.innerHTML='<div style="width:100%;max-width:420px;height:100%;max-height:850px;background:#111;position:relative;display:flex;flex-direction:column;overflow:hidden">'
  +'<div style="position:absolute;top:0;left:0;width:100%;height:4px;background:rgba(255,255,255,.2);z-index:2"><div style="height:100%;background:#fff;width:100%"></div></div>'
  +'<div class="flex" style="padding:14px;position:relative;z-index:2;justify-content:space-between;background:linear-gradient(rgba(0,0,0,.7),transparent)"><div class="flex"><img class="avatar" src="'+fotoAutor+'" style="width:42px;height:42px"><div><b style="color:#fff">'+tituloTop+'</b><br><small style="color:#ddd">'+subTop+'</small></div></div><button class="btn2" style="border-radius:50%;width:36px;height:36px;padding:0" onclick="document.getElementById(\'modalHistoria\').remove()">✕</button></div>'
  +'<div style="flex:1;display:flex;align-items:center;justify-content:center;overflow:hidden;position:relative;background:#000">'+mediaHtml+'<div style="position:absolute;bottom:20px;left:0;width:100%;text-align:center;padding:0 20px"><b style="color:#fff;font-size:22px;text-shadow:0 2px 10px #000">'+tl+'</b></div></div>'
  +zonaReacciones+zonaBotones+'<div id="listaHistoriaExtra" style="max-height:200px;overflow:auto;background:#111;padding:10px"></div>'+zonaEscribir+'</div>';
  document.body.appendChild(div);
  if(esMia){ mostrarVistasHistoria(); } else { cargarReaccionesHistoria(id); cargarComHistoria(id); }
}
async function cargarReaccionesHistoria(id){
  var r=await supabaseClient.from('historia_reacciones').select('*').eq('historia_id',id);
  var data=r.data||[]; var el=document.getElementById('reaccionesRow'); if(!el) return;
  var emojis=['❤️','😂','😢','😮','🔥','👍'];
  var conteo={}; data.forEach(function(x){ conteo[x.emoji]=(conteo[x.emoji]||0)+1; });
  var yo=getUser(); var miReac=data.find(function(x){ return x.usuario===(yo&&yo.usuario); });
  el.innerHTML=emojis.map(function(e){ var c=conteo[e]||0; var activo=miReac&&miReac.emoji===e?'background:rgba(0,229,255,.3);border-color:#00e5ff':''; return '<button onclick="reaccionarHistoria(\''+e+'\')" style="font-size:24px;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.2);border-radius:50%;width:48px;height:48px;cursor:pointer;'+activo+'">'+e+'<br><small style="font-size:10px;color:#fff">'+(c?c:'')+'</small></button>'; }).join('');
}
async function reaccionarHistoria(emoji){
  if(necesitaLogin()) return; var yo=getUser();
  var rh=await supabaseClient.from('historias').select('*').eq('id',historiaActual).single();
  if(rh.data && rh.data.usuario===yo.usuario) return alert('No puedes reaccionar a tu propia historia');
  var ex=await supabaseClient.from('historia_reacciones').select('*').eq('historia_id',historiaActual).eq('usuario',yo.usuario);
  if(ex.data&&ex.data.length){ await supabaseClient.from('historia_reacciones').update({emoji:emoji}).eq('id',ex.data[0].id); }
  else{ await supabaseClient.from('historia_reacciones').insert([{historia_id:historiaActual,usuario:yo.usuario,emoji:emoji}]); }
  cargarReaccionesHistoria(historiaActual);
}
async function mostrarReaccionesHistoria(){
  var r=await supabaseClient.from('historia_reacciones').select('*').eq('historia_id',historiaActual);
  var data=r.data||[]; var el=document.getElementById('listaHistoriaExtra'); if(!el) return;
  if(!data.length){ el.innerHTML='<p style="color:#a1a1aa;text-align:center">Sin reacciones aún</p>'; return; }
  el.innerHTML='<b style="color:#fff">❤️ Reacciones ('+data.length+')</b><br><br>'+data.map(function(x){ var u=usuariosMap[x.usuario]||{}; var nom=nombreCompletoDe(u); return '<div class="flex" style="margin-bottom:8px"><img class="avatar" src="'+(u.foto_perfil||'https://i.pravatar.cc/100')+'"><div><b style="color:#fff">'+nom+'</b> <span style="font-size:20px">'+x.emoji+'</span><br><small style="color:#a1a1aa">@'+x.usuario+'</small></div></div>'; }).join('');
}
async function mostrarVistasHistoria(){
  var r=await supabaseClient.from('historia_vistas').select('*').eq('historia_id',historiaActual).order('creado_en',{ascending:false});
  var data=r.data||[]; var el=document.getElementById('listaHistoriaExtra'); if(!el) return;
  if(!data.length){ el.innerHTML='<p style="color:#a1a1aa;text-align:center">Nadie la vio aún - Sé el primero</p>'; return; }
  var vistos={}; data.forEach(function(v){ vistos[v.usuario]=v; }); var unicos=Object.values(vistos);
  el.innerHTML='<b style="color:#fff">👁️ Visto por '+unicos.length+'</b><br><br>'+unicos.map(function(v){ var u=usuariosMap[v.usuario]||{}; var nom=nombreCompletoDe(u); return '<div class="flex" style="margin-bottom:8px"><img class="avatar" src="'+(u.foto_perfil||'https://i.pravatar.cc/100')+'"><div><b style="color:#fff">'+nom+'</b><br><small style="color:#a1a1aa">@'+v.usuario+'</small></div></div>'; }).join('');
}
async function mostrarComHistoria(){ cargarComHistoria(historiaActual); }
async function cargarComHistoria(id){
  var r=await supabaseClient.from('historia_comentarios').select('*').eq('historia_id',id).order('creado_en',{ascending:true});
  var data=r.data||[]; var el=document.getElementById('listaHistoriaExtra'); if(!el) return;
  if(!data.length){ el.innerHTML='<p style="color:#a1a1aa;text-align:center">Sin comentarios - Sé el primero en escribir</p>'; return; }
  el.innerHTML='<b style="color:#fff">💬 Comentarios ('+data.length+')</b><br><br>'+data.map(function(c){ var u=usuariosMap[c.usuario]||{}; var nom=nombreCompletoDe(u); return '<div class="flex" style="align-items:flex-start;margin-bottom:10px"><img class="avatar" src="'+(u.foto_perfil||'https://i.pravatar.cc/100')+'"><div style="background:rgba(255,255,255,.1);border-radius:14px;padding:8px 12px;flex:1"><b style="color:#fff">'+nom+'</b><br><span style="color:#e5e5e5">'+c.texto+'</span></div></div>'; }).join('');
}
async function enviarComHistoria(){
  if(necesitaLogin()) return; var yo=getUser();
  var rh=await supabaseClient.from('historias').select('*').eq('id',historiaActual).single();
  if(rh.data && rh.data.usuario===yo.usuario) return alert('No puedes escribirte a ti mismo en tu propia historia');
  var input=document.getElementById('inputHistoriaCom'); if(!input||!input.value.trim()) return;
  var res=await supabaseClient.from('historia_comentarios').insert([{historia_id:historiaActual,usuario:yo.usuario,texto:input.value.trim()}]);
  if(res.error) return alert(res.error.message); input.value=''; cargarComHistoria(historiaActual);
}
async function borrarMiHistoria(){
  if(!confirm('¿Borrar tu historia?')) return;
  await supabaseClient.from('historias').delete().eq('id',historiaActual);
  await supabaseClient.from('historia_vistas').delete().eq('historia_id',historiaActual);
  await supabaseClient.from('historia_reacciones').delete().eq('historia_id',historiaActual);
  await supabaseClient.from('historia_comentarios').delete().eq('historia_id',historiaActual);
  document.getElementById('modalHistoria').remove(); cargarTodo();
}
cargarTodo(); 
