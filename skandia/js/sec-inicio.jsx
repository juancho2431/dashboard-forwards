// ===== sec-inicio.jsx =====
function SecInicio(){
  const total=F.length;
  const nomTotal=sumBy(F,r=>r.nom);
  const mtmTotal=sumBy(F,r=>r.mtm);
  const cob=F.filter(r=>r.fin==='Cobertura').length;
  const inv=F.filter(r=>r.fin==='Inversion').length;
  const compra=F.filter(r=>r.pos==='Compra').length;
  const venta=F.filter(r=>r.pos==='Venta').length;
  const pf=aggBy(F,'pf').sort((a,b)=>b.mtm-a.mtm);

  const barData = pf.map(p=>({label:p.key, value:p.mtm}));
  const grpData = pf.map(p=>({label:p.key, cob:p.mtmCob, inv:p.mtmInv}));
  const posSeg = [
    {label:'Compra', value:sumBy(F.filter(r=>r.pos==='Compra'),r=>r.mtm), color:C.blue},
    {label:'Venta', value:sumBy(F.filter(r=>r.pos==='Venta'),r=>r.mtm), color:C.pink},
  ];

  return (
    <div className="page">
      <div className="phead">
        <div>
          <h2>Inicio</h2>
          <div className="sub">Resumen ejecutivo de la valoración de forwards USD/COP al cierre del 31/12/2024.</div>
        </div>
        <div style={{display:'flex',gap:10,alignItems:'center'}}>
          <div className="upd">
            <span className="dot"></span>
            <div><div className="lbl">Última actualización</div><div className="val">31/12/2024 23:59</div></div>
          </div>
          <button className="btn btn-ghost">{Icons.refresh}Actualizar datos</button>
        </div>
      </div>

      {/* row 1: 5 KPIs */}
      <div className="grid kpi-row" style={{marginBottom:16}}>
        <Kpi icon={Icons.doc} tone="blue" label="Total contratos" value={coNum(total)} sub="Forwards vigentes"/>
        <Kpi icon={Icons.dollar} tone="cyan" label="Nominal total (USD)" value={abbr(nomTotal)} sub={coNum(nomTotal)+' USD'}/>
        <Kpi icon={Icons.trendup} tone={mtmTotal>=0?'green':'red'} label="MTM total (COP)"
             value={<MTMVal v={mtmTotal} abbrev/>} sub={(mtmTotal>=0?'Utilidad':'Pérdida')+' en valoración'}/>
        <Kpi icon={Icons.shield} tone="green" label="Cobertura" value={coNum(cob)}
             badge={pct(cob/total)} badgeTone="green" sub="Operaciones de protección"/>
        <Kpi icon={Icons.target} tone="orange" label="Inversión" value={coNum(inv)}
             badge={pct(inv/total)} badgeTone="orange" sub="Operaciones de estrategia"/>
      </div>

      {/* row 2: compra, venta, info */}
      <div className="grid intro-grid" style={{marginBottom:8}}>
        <Kpi icon={Icons.cart} tone="blue" label="Compra" value={coNum(compra)} badge={pct(compra/total)} badgeTone="blue" sub="Forwards de compra USD"/>
        <Kpi icon={Icons.arrowdown} tone="red" label="Venta" value={coNum(venta)} badge={pct(venta/total)} badgeTone="red" sub="Forwards de venta USD"/>
        <div className="card" style={{display:'flex',overflow:'hidden'}}>
          <div className="card-pad" style={{flex:1}}>
            <div className="card-title" style={{fontSize:15}}>{Icons.lens}&nbsp;¿Qué estamos analizando?</div>
            <p style={{fontSize:13,color:'var(--ink-2)',lineHeight:1.55,marginTop:10,fontWeight:500,maxWidth:520}}>
              Herramienta para valorar forwards USD/COP a precios de mercado (MTM), analizar la utilidad o pérdida
              por portafolio, finalidad y posición, y generar automáticamente los archivos requeridos de entrega.
            </p>
            <div style={{display:'flex',gap:8,marginTop:14,flexWrap:'wrap'}}>
              <span className="tag tag-gray">{Icons.calendar}&nbsp;Valoración 31/12/2024</span>
              <span className="tag tag-blue">TRM {fmtTRM(META.trm)} COP/USD</span>
              <span className="tag tag-purple">{CONTRAPARTES.length} contrapartes</span>
            </div>
          </div>
          <div className="hero-art-panel">
            <HeroArt/>
          </div>
        </div>
      </div>

      <div className="section-band"><h3>Panorama general</h3><div className="ln"></div></div>

      <div className="grid g-3">
        <Card title="MTM total por portafolio" sub="COP · resultado neto de valoración"
              info="MTM: utilidad o pérdida actual del forward, valorado a precios de mercado.">
          <div style={{height:8}}></div>
          <BarChart data={barData} height={236}/>
        </Card>
        <Card title="Cobertura vs Inversión" sub="MTM por portafolio y finalidad (COP)">
          <Legend items={[{c:C.green,label:'Cobertura'},{c:C.orange,label:'Inversión'}]}/>
          <div style={{height:6}}></div>
          <GroupedBars data={grpData} series={[{key:'cob',name:'Cobertura',color:C.green},{key:'inv',name:'Inversión',color:C.orange}]} height={226}/>
        </Card>
        <Card title="MTM por posición" sub="Aporte al resultado (COP)"
              info="Compra: acuerda comprar USD a futuro. Venta: acuerda vender USD a futuro.">
          <div style={{height:14}}></div>
          <Donut segments={posSeg} center={{big:abbr(mtmTotal),small:'MTM total',color:mtmTotal>=0?C.greenD:C.redD}} size={180} thick={30}/>
        </Card>
      </div>
    </div>
  );
}

function HeroArt(){
  return (
    <svg width="120" height="96" viewBox="0 0 120 96" fill="none">
      <rect x="8" y="54" width="16" height="34" rx="3" fill="#bcd2f6"/>
      <rect x="30" y="40" width="16" height="48" rx="3" fill="#7fa9ec"/>
      <rect x="52" y="26" width="16" height="62" rx="3" fill="#2A6FDB"/>
      <rect x="74" y="44" width="16" height="44" rx="3" fill="#3FBF8A"/>
      <path d="M10 40 L40 30 L66 14 L96 22" stroke="#159F6A" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
      <circle cx="96" cy="22" r="4.5" fill="#fff" stroke="#159F6A" strokeWidth="2.6"/>
      <circle cx="92" cy="20" r="11" fill="none" stroke="#0FA9C4" strokeWidth="2.4" opacity="0.55"/>
      <path d="M100 28 l7 7" stroke="#0FA9C4" strokeWidth="2.8" strokeLinecap="round" opacity="0.55"/>
    </svg>
  );
}
window.SecInicio = SecInicio;
