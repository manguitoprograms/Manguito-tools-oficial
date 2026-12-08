let datosTemp=null; llenarPaises();
async function paso1(){
  datosTemp={nombres:document.getElementById('rNombres').value,apellidos:document.getElementById('rApellidos').value,usuario:document.getElementById('rUsuario').value.toLowerCase().replace(/ /g,''),direccion:document.getElementById('rDireccion').value,pais:document.getElementById('rPais').value,codigo_pais:document.getElementById('rCodigo').value,celular:document.getElementById('rCodigo').value+document.getElementById('rCelular').value,whatsapp:document.getElementById('rCodigo').value+document.getElementById('rCelular').value,correo:document.getElementById('rCorreo').value};
  let pass=document.getElementById('rPass').value;
  if(!datosTemp.nombres||!datosTemp.usuario||!datosTemp.correo||!pass){ alert('Completa todo'); return; }
  let {error}=await supabaseClient.auth.signUp({email:datosTemp.correo,password:pass});
  if(error){ alert(error.message); return; }
  alert('¡Te mandamos un código a tu correo! Revisa tu Gmail');
  document.getElementById('box-paso1').classList.add('hidden');
  document.getElementById('box-codigo').classList.remove('hidden');
}
async function verificarCodigo(){
  let codigo=document.getElementById('rCodigoVer').value;
  let {error}=await supabaseClient.auth.verifyOtp({email:datosTemp.correo,token:codigo,type:'signup'});
  if(error){ alert('Código incorrecto'); return; }
  let {error:err2}=await supabaseClient.from('usuarios').insert([datosTemp]);
  if(err2){ alert(err2.message); return; }
  alert('¡Verificado! Ahora Inicia Sesión');
  ir('login.html');
}
