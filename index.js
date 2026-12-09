var usuariosMap = {};
var todoGlobal = [];

async function cargarTodo(){
  var rU = await supabaseClient.from('usuarios').select('*');
  var users = rU.data || [];
  usuariosMap = {};
  users.forEach(function(u){ usuariosMap[u.usuario]=u; });
  var yo = getUser();
  if(yo && usuariosMap[yo.usuario]){
    var foto = usuariosMap[yo.usuario].foto_perfil || 'https://via.placeholder.com/100';
    var a1 = document.getElementById('topAvatar'); if(a1) a1.src = foto;
    var a2 = document.getElementById('miAvatar'); if(a2) a2.src = foto;
  }
  var rH = await supabaseClient.from('historias').select('*').order('creado_en',{ascending:false}).limit(20);
  var hist = rH.data || [];
  var se = document.getElementById('stories');
  if(se){
    se.innerHTML = !hist.length ? 'Sin historias - Se el primero' : hist.map(function(h){
      var u = usuariosMap[h.usuario] || {};
      var fh = h.foto_url || u.foto_perfil || 'https://via.placeholder.com/200';
      return '<div class="story" onclick="verHistoria('+h.id+')"><img src="'+fh+'"><img class="avatar" src="'+(u.foto_perfil||'https://via.placeholder.com/100')+'"><b>'+(u.nombres||h.usuario)+'</b></div>';
    }).join('');
  }
  var ce = document.getElementById('contactos');
  if(ce){
    ce.innerHTML = users.slice(0,8).map(function(u){
      return '<div class="flex" style="margin-bottom:10px;cursor:pointer" onclick="ir(\'chat.html?u='+u.usuario+'\')"><img class="avatar" src="'+(u.foto_perfil||'https://via.placeholder.com/100')+'"><b>'+(u.nombres||u.usuario)+'</b></div>';
    }).join('');
  }
  var rP = await supabaseClient.from('publicaciones').select('*').order('creado_en',{ascending:false}).limit(30);
  var rV = await supabaseClient.from('ventas').select('*').order('creado_en',{ascending:false}).limit(30);
  var todo = [];
  (rP.data||[]).forEach(function(p){ p._tipo='trabajo'; todo.push(p); });
  (rV.data||[]).forEach(function(v){ v._tipo='venta'; todo.push(v); });
  todo.sort(function(a,b){ return new Date(b.creado_en)-new Date(a.creado_en); });
  todoGlobal = todo;

  var rL = await supabaseClient.from('likes').select('*');
  var rC = await supabaseClient.from('comentarios').select('*');
  var rS = await supabaseClient.from('compartidos').select('*');
  var rVi = await supabaseClient.from('vistas').select('*');
  var likesAll = rL.data||[];
  var comAll = rC.data||[];
  var compAll = rS.data||[];
  var viewsAll = rVi.data||[];

  todo.forEach(function(p){
    p._likes = likesAll.filter(function(l){ return l.publicacion_id===p.id; }).length;
    p._ya = likesAll.some(function(l){ return l.publicacion_id===p.id && l.usuario===(yo && yo.usuario); });
    p._coms = comAll.filter(function(c){ return c.publicacion_id===p.id; }).length;
    p._compartidos = compAll.filter(function(c){ return c.publicacion_id===p.id; }).length;
    p._vistas = viewsAll.filter(function(v){ return v.publicacion_id===p.id; }).length;
    if(yo && !viewsAll.some(function(v){ return v.publicacion_id===p.id && v.usuario===yo.usuario; })){
      supabaseClient.from('vistas').insert([{usuario: yo.usuario, publicacion_id: p.id}]);
    }
  });
  mostrarFeed(todo);
}

function mostrarFeed(todo){
  var fe = document.getElementById('feed');
  if(!fe) return;
  if(!todo.length){ fe.innerHTML='<div class="card">Sin publicaciones - Se el primero en Nexo!</div>'; return; }
  var html = '';
  todo.forEach(function(p){
    var u = usuariosMap[p.usuario] || {};
    var fotos = p.foto_url ? p.foto_url.split(',').filter(function(f){ return f; }) : [];
    var texto = (p.descripcion || p.titulo || '').trim();
    var fotoHtml = '';
    if(fotos.length) fotoHtml = '<img class="postImg" src="'+fotos[0]+'" onclick="window.open(\''+fotos[0]+'\')">';
    var fecha = p.creado_en ? new Date(p.creado_en).toLocaleDateString()+' '+new Date(p.creado_en).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}) : '';
    var precioHtml = p.precio ? '<span class="badge">💰 '+p.precio+'</span>' : '';
    html += '<div class="card">'
      + '<div class="flex"><img class="avatar" src="'+(u.foto_perfil||'https://via.placeholder.com/100')+'" onclick="ir(\'perfil.html?u='+p.usuario+'\')"><div style="min-width:0"><b>'+(u.nombres||p.usuario)+' '+(u.apellidos||'')+'</b><br><small style="color:#a1a1aa">@'+p.usuario+' • '+fecha+'</small><br><small>📍 '+(p.ubicacion||'')+' • '+(p._tipo==='venta'?'🛒 Venta':'🧑‍🔧 Trabajo')+'</small></div></div>'
      + '<p style="margin:10px 0">'+texto+'</p>'+precioHtml+fotoHtml
      + '<div class="flex" style="justify-content:space-between;margin-top:10px;padding:8px 4px;border-bottom:1px solid rgba(255,255,255,.1);color:#a1a1aa;font-size:14px"><span>👍❤️ '+(p._likes||0)+' Me gusta</span><span onclick="abrirComentarios('+p.id+',\''+p._tipo+'\')" style="cursor:pointer">'+(p._coms||0)+' comentarios • '+(p._compartidos||0)+' compartidas</span><span>👁️ '+(p._vistas||0)+' vistas</span></div>'
      + '<div class="flex" style="padding-top:8px"><div class="likeBtn '+(p._ya?'activo':'')+'" onclick="darLike('+p.id+',\''+p._tipo+'\')">👍 Me gusta ('+(p._likes||0)+')</div><div class="likeBtn" onclick="abrirComentarios('+p.id+',\''+p._tipo+'\')">💬 Comentar ('+(p._coms||0)+')</div><div class="likeBtn" onclick="compartir('+p.id+',\''+p._tipo+'\')">↗️ Compartir ('+(p._compartidos||0)+')</div><div class="likeBtn" onclick="ir(\'chat.html?u='+p.usuario+'\')">💬 Mensaje</div></div>'
      + '</div>';
  });
  fe.innerHTML = html;
}

function abrirComentarios(id, tipo){
  var p = null;
  for(var i=0;i<todoGlobal.length;i++){ if(todoGlobal[i].id===id){ p=todoGlobal[i]; break; } }
  if(!p) return;
  var yo = getUser();
  var old = document.getElementById('modalCom');
  if(old) old.remove();
  var div = document.createElement('div');
  div.id = 'modalCom';
  div.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,.7);z-index:999;display:flex;align-items:center;justify-content:center;padding:12px';
  var fotoPost = p.foto_url ? '<img src="'+p.foto_url.split(',')[0]+'" style="width:100%;height:auto;object-fit:contain;background:#000;border-radius:10px">' : '';
  div.innerHTML = '<div style="background:#141428;width:100%;max-width:550px;max-height:85vh;border-radius:16px;overflow:hidden;display:flex;flex-direction:column;border:1px solid rgba(255,255,255,.15)">'
    + '<div class="flex" style="padding:14px;border-bottom:1px solid rgba(255,255,255,.1);justify-content:space-between"><b>💬 Comentarios en Nexo</b><button class="btn2" onclick="document.getElementById(\'modalCom\').remove()">✕</button></div>'
    + '<div style="padding:12px;border-bottom:1px solid rgba(255,255,255,.1);max-height:200px;overflow:auto"><p>'+(p.descripcion||p.titulo||'')+'</p>'+fotoPost+'<div style="margin-top:8px;color:#a1a1aa;font-size:14px">👍 '+(p._likes||0)+' Me gusta • 👁️ '+(p._vistas||0)+' vistas • ↗️ '+(p._compartidos||0)+' compartidas</div></div>'
    + '<div id="listaComModal" style="flex:1;overflow:auto;padding:12px">Cargando comentarios...</div>'
    + '<div class="flex" style="padding:10px;border-top:1px solid rgba(255,255,255,.1)"><img class="avatar" src="'+((yo && usuariosMap[yo.usuario] && usuariosMap[yo.usuario].foto_perfil) || 'https://via.placeholder.com/100')+'"><input id="inputComModal" placeholder="Escribe tu comentario..." style="flex:1;margin:0" onkeydown="if(event.key===\'Enter\') enviarComentarioModal('+p.id+',\''+tipo+'\')"><button class="btn" onclick="enviarComentarioModal('+p.id+',\''+tipo+'\')">➤</button></div>'
    + '</div>';
  document.body.appendChild(div);
  div.addEventListener('click', function(e){ if(e.target===div) div.remove(); });
  cargarComentariosModal(id, tipo);
}

async function cargarComentariosModal(id, tipo){
  var r = await supabaseClient.from('comentarios').select('*').eq('publicacion_id', id).order('creado_en',{ascending:true});
  var data = r.data || [];
  var el = document.getElementById('listaComModal');
  if(!el) return;
  if(!data.length){ el.innerHTML = '<p style="color:#999;text-align:center">Sin comentarios - Sé el primero en Nexo</p>'; return; }
  var html = '';
  data.forEach(function(c){
    var u = usuariosMap[c.usuario] || {};
    var txt = c.texto || c.comentario || '';
    html += '<div class="flex" style="align-items:flex-start;margin-bottom:12px"><img class="avatar" src="'+(u.foto_perfil||'https://via.placeholder.com/100')+'"><div style="background:rgba(255,255,255,.08);border-radius:16px;padding:10px 12px;flex:1"><b>'+(u.nombres||c.usuario)+'</b><br>'+txt+'</div></div>';
  });
  el.innerHTML = html;
  el.scrollTop = el.scrollHeight;
}

async function enviarComentarioModal(id, tipo){
  if(necesitaLogin()) return;
  var input = document.getElementById('inputComModal');
  if(!input || !input.value.trim()) return;
  var texto = input.value.trim();
  // GUARDA EN LAS 2 COLUMNAS PARA QUE SIEMPRE SE VEA
  var res = await supabaseClient.from('comentarios').insert([{usuario: getUser().usuario, publicacion_id: id, texto: texto, comentario: texto, tipo: tipo}]);
  if(res.error){ alert('Error al comentar: '+res.error.message); return; }
  input.value = '';
  await cargarComentariosModal(id, tipo);
  var p = null;
  for(var i=0;i<todoGlobal.length;i++){ if(todoGlobal[i].id===id){ p=todoGlobal[i]; break; } }
  if(p){ p._coms = (p._coms||0)+1; mostrarFeed(todoGlobal); }
}

async function verHistoria(id){
  var r = await supabaseClient.from('historias').select('*').eq('id', id).single();
  var h = r.data;
  if(!h) return;
  var rL = await supabaseClient.from('historia_likes').select('*').eq('historia_id', id);
  var likes = rL.data || [];
  var tl = (h.texto||'').split('|FONDO:')[0];
  var conf = confirm('Historia de @'+h.usuario+'\n'+tl+'\n\n❤️ Likes: '+likes.length+'\n\n¿Darle Like?');
  if(conf && getUser()) await supabaseClient.from('historia_likes').insert([{historia_id: id, usuario: getUser().usuario}]);
  if(h.foto_url) window.open(h.foto_url);
}

async function darLike(id, tipo){
  if(necesitaLogin()) return;
  var p = null;
  for(var i=0;i<todoGlobal.length;i++){ if(todoGlobal[i].id===id){ p=todoGlobal[i]; break; } }
  if(!p) return;
  if(p._ya){
    var del = await supabaseClient.from('likes').delete().eq('publicacion_id', id).eq('usuario', getUser().usuario);
    if(del.error){ alert('Error al quitar like: '+del.error.message); return; }
    p._likes--; p._ya = false;
  } else {
    var ins = await supabaseClient.from('likes').insert([{usuario: getUser().usuario, publicacion_id: id, tipo: tipo}]);
    if(ins.error){ alert('Error al dar like: '+ins.error.message); return; }
    p._likes++; p._ya = true;
  }
  mostrarFeed(todoGlobal);
}

async function compartir(id, tipo){
  if(necesitaLogin()) return;
  var p = null;
  for(var i=0;i<todoGlobal.length;i++){ if(todoGlobal[i].id===id){ p=todoGlobal[i]; break; } }
  var textoShare = 'Mira esto en Nexo: ' + (p ? (p.descripcion||p.titulo||'') : 'Publicación') + ' - ' + window.location.origin + '/index.html';
  var urlShare = window.location.origin + '/index.html';
  await supabaseClient.from('compartidos').insert([{usuario: getUser().usuario, publicacion_id: id}]);
  if(p){ p._compartidos = (p._compartidos||0)+1; mostrarFeed(todoGlobal); }

  // ABRE EL MENU DE COMPARTIR DEL CELULAR - WhatsApp, Facebook, Instagram, etc.
  if(navigator.share){
    try{ await navigator.share({title: 'Nexo', text: textoShare, url: urlShare}); return; }catch(e){}
  }
  // SI NO TIENE MENU, MUESTRA OPCIONES
  var opcion = prompt('¿Dónde quieres compartir en Nexo?\n\n1 = WhatsApp\n2 = Facebook\n3 = Copiar link\n\nEscribe 1, 2 o 3');
  if(opcion==='1'){
    window.open('https://wa.me/?text='+encodeURIComponent(textoShare));
  } else if(opcion==='2'){
    window.open('https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(urlShare));
  } else if(opcion==='3'){
    try{ await navigator.clipboard.writeText(urlShare); alert('Link copiado!'); }catch(e){ alert('Link: '+urlShare); }
  }
}

function buscar(q){
  if(!q) return mostrarFeed(todoGlobal);
  var f = todoGlobal.filter(function(p){
    return (p.descripcion||'').toLowerCase().indexOf(q.toLowerCase())>=0 || (p.titulo||'').toLowerCase().indexOf(q.toLowerCase())>=0 || (p.usuario||'').toLowerCase().indexOf(q.toLowerCase())>=0;
  });
  mostrarFeed(f);
}
cargarTodo();
