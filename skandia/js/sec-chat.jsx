// ===== sec-forwardito.jsx =====
// Forwardito · kids financial chatbot
const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const FW_RULES = [
  {keys:['diferencia','proteger','apostar','apuesta'], when:t=>(t.includes('diferencia')&&(t.includes('proteg')||t.includes('apost')))||(t.includes('proteg')&&t.includes('apost')),
   a:'¡Buena pregunta! 🛡️ Protegerse es como usar casco para no hacerte daño: lo haces por seguridad. Apostar es arriesgar dinero buscando ganar, pero también puedes perder. Una cobertura protege; una inversión se parece más a una apuesta con cuidado.'},
  {keys:['protege','proteger','sirve'], when:t=>t.includes('proteg')&&t.includes('forward'),
   a:'Un forward sirve para protegerte porque deja el precio listo desde hoy. 🌂 Así, si el dólar sube mucho, a ti no te afecta, porque ya acordaste tu precio. Es como guardar tu lugar en una fila para que nadie te lo quite.'},
  {keys:['forward'], a:'Un forward es como hacer un trato hoy para comprar o vender algo en el futuro a un precio que ya quedó acordado. 🤝 Por ejemplo, si hoy acuerdas comprar una chocolatina la próxima semana por $2.000, aunque después suba o baje de precio, ya dejaste el precio listo.'},
  {keys:['cobertura','cubrir'], a:'Cobertura es como usar un paraguas cuando crees que puede llover. ☔ No usas el paraguas para ganar algo, sino para protegerte. En finanzas, una cobertura ayuda a protegerse si el precio del dólar cambia mucho.'},
  {keys:['inversion','invertir'], a:'Inversión es cuando usas dinero buscando ganar más. 💰 Es como comprar muchas chocolatinas porque crees que mañana van a valer más. Pero puede salir bien o mal, porque el precio también puede bajar.'},
  {keys:['comprar dolar','compra','comprar'], when:t=>t.includes('compr'),
   a:'Comprar dólares a futuro significa ponerse de acuerdo hoy para comprar dólares después, a un precio que ya quedó pactado. 🛒 Así sabes cuánto vas a pagar, sin sorpresas.'},
  {keys:['vender dolar','venta','vender'], when:t=>t.includes('vend'),
   a:'Vender dólares a futuro significa ponerse de acuerdo hoy para vender dólares después, a un precio que ya quedó pactado. 📤 Así sabes cuánto te van a pagar, aunque el precio cambie.'},
  {keys:['strike'], a:'El strike es el precio que se acuerda desde el principio. 🎯 Es como decir: "La chocolatina me la vendes la próxima semana a $2.000", y ese precio queda escrito en el trato.'},
  {keys:['nominal'], a:'El nominal es la cantidad sobre la que se hace el trato. 📦 Por ejemplo, si el forward es por USD 500.000, ese es el tamaño del contrato.'},
  {keys:['trm'], a:'La TRM es un precio de referencia que dice cuántos pesos colombianos vale un dólar en una fecha. 🇨🇴💵 Por ejemplo, ese día un dólar podía valer 4.409 pesos.'},
  {keys:['vpn derecho','derecho'], when:t=>t.includes('derecho'),
   a:'VPN Derecho es el valor de lo que tienes a favor en el contrato, traído al valor de hoy. ✅ Es como contar lo que vas a recibir, pero en dinero de hoy.'},
  {keys:['vpn obligacion','obligacion'], when:t=>t.includes('obligac'),
   a:'VPN Obligación es el valor de lo que debes cumplir en el contrato, traído al valor de hoy. 📋 Es como contar lo que tienes que entregar, pero en dinero de hoy.'},
  {keys:['mtm'], a:'MTM es una forma de mirar si el contrato va ganando o perdiendo hoy. 📈 Es como revisar si el trato que hiciste sigue siendo bueno comparado con el precio de ahora.'},
];
function fwReply(text){
  const t=norm(text);
  for(const r of FW_RULES){ if(r.when){ if(r.when(t)) return r.a; } else if(r.keys.some(k=>t.includes(norm(k)))) return r.a; }
  return 'Mmm, no estoy seguro de esa pregunta. 🤔 Puedes preguntarme cosas como: ¿qué es un forward?, ¿qué es cobertura?, ¿qué es inversión?, ¿qué es MTM? o ¿qué es el strike?';
}
const FW_INTRO = `¡Hola! Soy Forwardito 🤖💚\n\nEstoy aquí para explicarte palabras financieras difíciles usando ejemplos fáciles, como chocolatinas, alcancías, juegos o dólares.\n\nMe puedes preguntar cosas como:\n“¿Qué es un forward?”  ·  “¿Qué es cobertura?”  ·  “¿Qué es inversión?”\n“¿Qué significa comprar dólares a futuro?”  ·  “¿Qué es el strike?”\n“¿Qué es el nominal?”  ·  “¿Qué es la TRM?”  ·  “¿Qué significa MTM?”\n“¿Por qué un forward sirve para protegerse?”\n\nEscríbeme tu pregunta y te la explico de forma sencilla 😊`;

function SecForwardito(){
  const [msgs,setMsgs]=React.useState([{from:'bot',text:FW_INTRO}]);
  const [val,setVal]=React.useState('');
  const [typing,setTyping]=React.useState(false);
  const scrollRef=React.useRef(null);
  React.useEffect(()=>{ if(scrollRef.current) scrollRef.current.scrollTop=scrollRef.current.scrollHeight; },[msgs,typing]);
  function send(){
    const q=val.trim(); if(!q) return;
    setMsgs(m=>[...m,{from:'user',text:q}]); setVal(''); setTyping(true);
    const reply=fwReply(q);
    setTimeout(()=>{ setTyping(false); setMsgs(m=>[...m,{from:'bot',text:reply}]); }, 750);
  }
  return (
    <div className="page fw-page">
      <FwSky/>
      <div className="phead" style={{position:'relative',zIndex:2}}>
        <div style={{display:'flex',gap:14,alignItems:'center'}}>
          <div className="fw-badge"><RobotIcon size={34}/></div>
          <div>
            <h2 style={{color:'#0e3a52'}}>Forwardito</h2>
            <div className="sub" style={{color:'#3d6a82'}}>Chatbot para niños · aprende finanzas con ejemplos fáciles</div>
          </div>
        </div>
        <span className="tag" style={{background:'#fff',color:'#1f8a5b',boxShadow:'var(--sh-sm)'}}><span className="d" style={{background:'#1f8a5b'}}></span>En línea</span>
      </div>

      <div className="fw-chat" style={{position:'relative',zIndex:2}}>
        <div className="fw-scroll" ref={scrollRef}>
          {msgs.map((m,i)=>(
            <div key={i} className={'fw-row '+(m.from)}>
              {m.from==='bot'&&<div className="fw-av"><RobotIcon size={22}/></div>}
              <div className={'fw-bubble '+(m.from)}>{m.text}</div>
            </div>
          ))}
          {typing&&<div className="fw-row bot"><div className="fw-av"><RobotIcon size={22}/></div>
            <div className="fw-bubble bot fw-typing"><span></span><span></span><span></span></div></div>}
        </div>
        <div className="fw-input">
          <input value={val} onChange={e=>setVal(e.target.value)} onKeyDown={e=>e.key==='Enter'&&send()}
            placeholder="Escribe tu pregunta para Forwardito..." />
          <button onClick={send} aria-label="Enviar">{Icons.send}</button>
        </div>
      </div>
      <p style={{position:'relative',zIndex:2,textAlign:'center',fontSize:12,color:'#5a8298',marginTop:14,fontWeight:600}}>
        Forwardito solo explica significados financieros 🧒 · no consulta contratos ni datos reales.
      </p>
    </div>
  );
}

function RobotIcon({size=24}){
  return <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
    <rect x="9" y="16" width="30" height="24" rx="9" fill="#fff" stroke="#1f8a5b" strokeWidth="2.5"/>
    <rect x="14" y="22" width="20" height="9" rx="4.5" fill="#dff5ea"/>
    <circle cx="20" cy="26.5" r="2.4" fill="#1f8a5b"/><circle cx="28" cy="26.5" r="2.4" fill="#1f8a5b"/>
    <path d="M19 35h10" stroke="#3FBF8A" strokeWidth="2.2" strokeLinecap="round"/>
    <path d="M24 16V9" stroke="#1f8a5b" strokeWidth="2.5" strokeLinecap="round"/><circle cx="24" cy="7" r="2.6" fill="#3FBF8A"/>
    <path d="M9 26H5M39 26h4" stroke="#1f8a5b" strokeWidth="2.5" strokeLinecap="round"/>
  </svg>;
}
function FwSky(){
  return <svg className="fw-bg" viewBox="0 0 1200 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <circle cx="1060" cy="92" r="44" fill="#ffe9a8"/>
    <circle cx="1060" cy="92" r="62" fill="#ffe9a8" opacity="0.35"/>
    <g fill="#ffffff" opacity="0.92">
      <ellipse cx="180" cy="110" rx="58" ry="26"/><ellipse cx="230" cy="98" rx="40" ry="22"/><ellipse cx="135" cy="98" rx="34" ry="20"/>
      <ellipse cx="760" cy="70" rx="50" ry="22"/><ellipse cx="800" cy="60" rx="34" ry="18"/>
    </g>
    <path d="M0 430 Q200 330 420 400 T860 380 T1200 410 V520 H0 Z" fill="#bfe8c9"/>
    <path d="M0 470 Q260 400 560 450 T1200 460 V520 H0 Z" fill="#9bdcb0"/>
  </svg>;
}
window.SecForwardito = SecForwardito;
