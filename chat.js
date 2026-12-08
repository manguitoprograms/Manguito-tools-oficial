let para=localStorage.getItem('chat_para')||'Todos'; document.getElementById('chatPara').innerText='@'+para;
async function cargarChat(){ let {data}=await supabaseClient.from('mensajes').select('*').order('creado_en',{ascending:true}).limit(50); document.getElementById('mensajes').innerHTML=(data||[]).map(m=>`<p><b>@${m.de}:</b> ${m.mensaje}</p>`).join(''); }
async function enviarChat(){ if(necesitaLogin())return; let t=document.getElementById('chatTexto').value; if(!t)return; await supabaseClient.from('mensajes').insert([{de:getUser().usuario,para:para,mensaje:t}]); document.getElementById('chatTexto').value=''; cargarChat(); }
cargarChat(); 
