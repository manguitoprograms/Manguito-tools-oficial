const SUPABASE_URL="https://jobtdttfxihghkmofiqb.supabase.co";
const SUPABASE_KEY="sb_publishable_bop4B_OXJs3mMwLJ0I7uGg_tcJSBt51";
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

function ir(p){ window.location.href=p; }

function getUser(){ return JSON.parse(localStorage.getItem('manguito_user')||'null'); }

// ESTO FALTABA - SIN ESTO NO GUARDA SESION
function setUser(u){ localStorage.setItem('manguito_user', JSON.stringify(u)); }

function salir(){ localStorage.removeItem('manguito_user'); ir('login.html'); }

function necesitaLogin(){
  if(!getUser()){
    alert('Para Like, Comentar o Chatear, primero Inicia Sesión o Regístrate');
    ir('login.html');
    return true;
  }
  return false;
}

const PAISES=[["Perú","+51"],["Colombia","+57"],["México","+52"],["Ecuador","+593"],["Chile","+56"],["Argentina","+54"],["Bolivia","+591"],["Venezuela","+58"],["Brasil","+55"],["Estados Unidos","+1"],["España","+34"],["República Dominicana","+1"],["Guatemala","+502"],["Honduras","+504"],["El Salvador","+503"],["Nicaragua","+505"],["Costa Rica","+506"],["Panamá","+507"],["Paraguay","+595"],["Uruguay","+598"],["Cuba","+53"],["Puerto Rico","+1"],["Canadá","+1"],["Italia","+39"],["Francia","+33"],["Alemania","+49"],["Reino Unido","+44"],["Portugal","+351"],["China","+86"],["Japón","+81"],["India","+91"],["Rusia","+7"]];

function llenarPaises(){
  let s=document.getElementById('rPais');
  if(!s) return;
  s.innerHTML='';
  PAISES.forEach(p=>{
    let o=document.createElement('option');
    o.value=p[0];
    o.text=p[0]+' ('+p[1]+')';
    s.appendChild(o);
  });
  cambiarPais();
}

function cambiarPais(){
  let s=document.getElementById('rPais');
  if(!s) return;
  let p=PAISES.find(x=>x[0]==s.value);
  let c=document.getElementById('rCodigo');
  if(c) c.value=p?p[1]:'';
}
