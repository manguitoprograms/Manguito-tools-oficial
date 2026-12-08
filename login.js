async function login(){
  let u=document.getElementById('loginUser').value.toLowerCase().trim();
  let {data}=await supabaseClient.from('usuarios').select('*').or(`correo.eq.${u},usuario.eq.${u}`).limit(1);
  if(!data||!data.length){ alert('No estás registrado. Regístrate primero'); ir('registro.html'); return; }
  localStorage.setItem('manguito_user',JSON.stringify(data[0]));
  alert('¡Bienvenido '+data[0].nombres+'!');
  ir('index.html');
}
