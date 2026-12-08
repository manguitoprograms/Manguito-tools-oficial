async function publicar(){
  if(necesitaLogin()) return;
  let u=getUser();
  let tipo=document.getElementById('tipoPub').value;
  let titulo=document.getElementById('pTitulo').value;
  let desc=document.getElementById('pDesc').value;
  let ubic=document.getElementById('pUbic').value;
  let foto=document.getElementById('pFoto').value;
  let tel=document.getElementById('pTelefono').value;
  let precio=document.getElementById('pPrecio').value;

  if(tipo=='venta'){
    let {error}=await supabaseClient.from('ventas').insert([{
      nombre:u.nombres, usuario:u.usuario, titulo:titulo, descripcion:desc,
      precio:precio, telefono:tel, whatsapp:tel,
      ubicacion:ubic, pais:u.pais, foto_url:foto
    }]);
    if(error){ alert(error.message); return; }
  } else {
    // Trabajo NO lleva precio, por eso fallaba
    let {error}=await supabaseClient.from('publicaciones').insert([{
      nombre:u.nombres, usuario:u.usuario, titulo:titulo, descripcion:desc,
      ubicacion:ubic, pais:u.pais, foto_url:foto
    }]);
    if(error){ alert(error.message); return; }
  }
  alert('¡Publicado!');
  ir('index.html');
}
