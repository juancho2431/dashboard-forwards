// ===== app.jsx : shell, sidebar, routing =====
const NAV = [
  {id:'inicio', label:'Inicio', icon:Icons.home, comp:'SecInicio'},
  {id:'dashboard', label:'Dashboard general', icon:Icons.dash, comp:'SecDashboard'},
  {id:'portafolio', label:'Análisis por portafolio', icon:Icons.folder, comp:'SecPortafolio'},
  {id:'riesgo', label:'Riesgo y concentración', icon:Icons.risk, comp:'SecRiesgo'},
  {id:'detalle', label:'Detalle de contratos', icon:Icons.table, comp:'SecDetalle', badge:String(F.length)},
  {id:'descargas', label:'Descargas', icon:Icons.download, comp:'SecDescargas'},
  {id:'forwardito', label:'Chatbot para niños', icon:Icons.bot, comp:'SecForwardito'},
];

function Sidebar({active, go, open, close}){
  return (
    <aside className={'sidebar'+(open?' open':'')}>
      <div className="sb-brand">
        <div className="sb-logo">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
            <rect x="3" y="13" width="4" height="8" rx="1.4" fill="#cfe0ff"/>
            <rect x="10" y="8" width="4" height="13" rx="1.4" fill="#fff"/>
            <rect x="17" y="3.5" width="4" height="17.5" rx="1.4" fill="#9fc2ff"/>
          </svg>
        </div>
        <div><h1>Forward Analytics</h1><p>Valoración USD/COP</p></div>
        <button className="sb-close" onClick={close} aria-label="Cerrar menu">{Icons.x}</button>
      </div>
      <div className="sb-sep"></div>
      <nav className="sb-nav">
        <div className="nav-cap">Plataforma</div>
        {NAV.slice(0,6).map(n=>(
          <div key={n.id} className={'navitem'+(active===n.id?' active':'')} onClick={()=>go(n.id)}>
            {n.icon}<span>{n.label}</span>{n.badge&&<span className="nb">{n.badge}</span>}
          </div>
        ))}
        <div className="nav-cap">Educación</div>
        {NAV.slice(6).map(n=>(
          <div key={n.id} className={'navitem'+(active===n.id?' active':'')} onClick={()=>go(n.id)}>
            {n.icon}<span>{n.label}</span>
          </div>
        ))}
      </nav>
      <div className="sb-foot">
        <div className="sb-card">
          <div className="row"><div className="lbl">Fecha de valoración</div><div className="val">{META.valDate}</div></div>
          <div className="row"><div className="lbl">TRM utilizada</div><div className="val sm">{fmtTRM(META.trm)} <span style={{fontSize:10,color:'#8ba0c6',fontWeight:600}}>COP/USD</span></div></div>
          <svg className="sb-spark" viewBox="0 0 200 44" preserveAspectRatio="none" fill="none">
            <defs><linearGradient id="spg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3FBF8A" stopOpacity="0.4"/><stop offset="1" stopColor="#3FBF8A" stopOpacity="0"/></linearGradient></defs>
            <path d="M0 34 L25 30 L50 32 L75 22 L100 26 L125 14 L150 18 L175 8 L200 12 L200 44 L0 44 Z" fill="url(#spg)"/>
            <path d="M0 34 L25 30 L50 32 L75 22 L100 26 L125 14 L150 18 L175 8 L200 12" stroke="#3FBF8A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <circle cx="175" cy="8" r="3" fill="#fff" stroke="#3FBF8A" strokeWidth="2"/>
          </svg>
        </div>
      </div>
    </aside>
  );
}

function App(){
  const [active,setActive]=React.useState(()=> (location.hash||'').replace('#','') || 'inicio');
  const [menuOpen,setMenuOpen]=React.useState(false);
  const mainRef=React.useRef(null);
  function go(id){ setActive(id); history.replaceState(null,'','#'+id); setMenuOpen(false); if(mainRef.current)mainRef.current.scrollTop=0; }
  React.useEffect(()=>{ const h=()=>setActive((location.hash||'').replace('#','')||'inicio'); window.addEventListener('hashchange',h); return ()=>window.removeEventListener('hashchange',h); },[]);
  React.useEffect(()=>{
    const closeOnEscape=e=>{ if(e.key==='Escape')setMenuOpen(false); };
    const closeOnDesktop=()=>{ if(window.innerWidth>980)setMenuOpen(false); };
    window.addEventListener('keydown',closeOnEscape);
    window.addEventListener('resize',closeOnDesktop);
    return ()=>{ window.removeEventListener('keydown',closeOnEscape); window.removeEventListener('resize',closeOnDesktop); };
  },[]);
  const cur = NAV.find(n=>n.id===active) || NAV[0];
  const Comp = window[cur.comp] || (()=> <div className="page"><h2>—</h2></div>);
  return (
    <div className="app">
      <div className="mobile-topbar">
        <button className="hamb-btn" onClick={()=>setMenuOpen(true)} aria-label="Abrir menu">{Icons.menu}</button>
        <div className="mobile-brand"><span>Forward Analytics</span><small>{cur.label}</small></div>
        <div className="mobile-date">{META.valDate}</div>
      </div>
      {menuOpen && <div className="menu-backdrop" onClick={()=>setMenuOpen(false)}></div>}
      <Sidebar active={active} go={go} open={menuOpen} close={()=>setMenuOpen(false)}/>
      <main className="main" ref={mainRef}><Comp key={active} go={go}/></main>
    </div>
  );
}
ReactDOM.createRoot(document.getElementById('root')).render(<App/>);
