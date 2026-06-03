// ===== sec-dashboard.jsx =====
function SecDashboard(){
  const [filters,setFilters]=React.useState(DEFAULT_FILTERS);
  const rows = React.useMemo(()=>filterRecs(F,filters),[filters]);

  const pf=aggBy(rows,'pf').sort((a,b)=>b.mtm-a.mtm);
  const mtmTotal=sumBy(rows,r=>r.mtm);
  const finSeg=[
    {label:'Cobertura',value:sumBy(rows.filter(r=>r.fin==='Cobertura'),r=>r.mtm),color:C.green},
    {label:'Inversión',value:sumBy(rows.filter(r=>r.fin==='Inversion'),r=>r.mtm),color:C.orange},
  ];
  const posSeg=[
    {label:'Compra',value:sumBy(rows.filter(r=>r.pos==='Compra'),r=>r.mtm),color:C.blue},
    {label:'Venta',value:sumBy(rows.filter(r=>r.pos==='Venta'),r=>r.mtm),color:C.pink},
  ];
  const sorted=[...rows].sort((a,b)=>b.mtm-a.mtm);
  const topWin=sorted.filter(r=>r.mtm>0).slice(0,10).map(r=>({label:'#'+r.c,value:r.mtm,tip:'Contrato '+r.c,unit:'MTM'}));
  const topLose=sorted.filter(r=>r.mtm<0).slice(-10).reverse().map(r=>({label:'#'+r.c,value:r.mtm,tip:'Contrato '+r.c,unit:'MTM'}));
  const byCp=aggBy(rows,'cp').sort((a,b)=>b.nom-a.nom).map(c=>({label:c.key,value:c.nom,unit:'Nominal USD',full:coNum(c.nom)+' USD'}));
  const byMes=MES_ORDER.map(k=>({key:k,rows:rows.filter(r=>r.mesKey===k)})).filter(m=>m.rows.length)
    .map(m=>({label:mesShort(m.key),value:sumBy(m.rows,r=>r.nom)}));
  const scatter=rows.map(r=>({x:r.strike,y:r.tfm,n:r.nom,color:POS_C[r.pos],pos:r.pos,label:r.c}));

  return (
    <div className="page">
      <div className="phead">
        <div>
          <h2>Dashboard general</h2>
          <div className="sub">Visualiza y analiza el comportamiento de los forwards con filtros dinámicos.</div>
        </div>
        <div className="upd"><span className="dot"></span><div><div className="lbl">Valoración</div><div className="val">31/12/2024</div></div></div>
      </div>

      <FilterBar filters={filters} set={setFilters} onClear={()=>setFilters(DEFAULT_FILTERS)} count={rows.length}/>

      {rows.length===0 ? <EmptyState onClear={()=>setFilters(DEFAULT_FILTERS)}/> : <>
      <div className="grid g-3">
        <Card title="MTM total por portafolio" sub="COP" info="MTM: utilidad o pérdida actual del forward valorado a mercado.">
          <div style={{height:8}}></div>
          <BarChart data={pf.map(p=>({label:p.key,value:p.mtm}))} height={232}/>
        </Card>
        <Card title="Cobertura vs Inversión" sub="MTM por portafolio (COP)">
          <Legend items={[{c:C.green,label:'Cobertura'},{c:C.orange,label:'Inversión'}]}/>
          <div style={{height:6}}></div>
          <GroupedBars data={pf.map(p=>({label:p.key,cob:p.mtmCob,inv:p.mtmInv}))} series={[{key:'cob',name:'Cobertura',color:C.green},{key:'inv',name:'Inversión',color:C.orange}]} height={222}/>
        </Card>
        <Card title="MTM por finalidad" sub="Aporte al resultado (COP)" info="Cobertura: protección. Inversión: estrategia de mercado.">
          <div style={{height:12}}></div>
          <Donut segments={finSeg} center={{big:abbr(mtmTotal),small:'MTM total',color:mtmTotal>=0?C.greenD:C.redD}} size={172} thick={28}/>
        </Card>
      </div>

      <div style={{height:16}}></div>
      <div className="grid g-3">
        <Card title="MTM por posición" sub="Aporte al resultado (COP)" info="Compra: comprar USD a futuro. Venta: vender USD a futuro.">
          <div style={{height:12}}></div>
          <Donut segments={posSeg} center={{big:abbr(mtmTotal),small:'MTM total',color:mtmTotal>=0?C.greenD:C.redD}} size={172} thick={28}/>
        </Card>
        <Card title="Top 10 contratos · mayor ganancia" sub="MTM positivo (COP)">
          <div style={{height:8}}></div>
          {topWin.length? <HBars data={topWin} color={C.green} rowH={24}/> : <Hint>Sin contratos con ganancia en la selección.</Hint>}
        </Card>
        <Card title="Top 10 contratos · mayor pérdida" sub="MTM negativo (COP)">
          <div style={{height:8}}></div>
          {topLose.length? <HBars data={topLose} color={C.red} rowH={24}/> : <Hint>Sin contratos con pérdida en la selección.</Hint>}
        </Card>
      </div>

      <div style={{height:16}}></div>
      <div className="grid g-2">
        <Card title="Nominal total por contraparte" sub="USD · exposición por banco" info="Nominal: tamaño del contrato en USD.">
          <div style={{height:8}}></div>
          <HBars data={byCp} color={C.purple} rowH={26} fmt={abbr}/>
        </Card>
        <Card title="Vencimientos por mes" sub="Nominal total en USD por mes de vencimiento">
          <div style={{height:8}}></div>
          <BarChart data={byMes} height={250} signed={false} barColor={C.cyan} tipUnit="Nominal USD" tipFmt={v=>coNum(v)+' USD'}/>
        </Card>
      </div>

      <div style={{height:16}}></div>
      <Card title="Strike vs Tasa forward de mercado" sub="Tamaño de burbuja = nominal USD" info="Tasa forward de mercado = TRM + puntos forward.">
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginTop:6,flexWrap:'wrap',gap:12}}>
          <Legend items={[{c:C.blue,label:'Compra'},{c:C.pink,label:'Venta'}]}/>
          <SizeLegend/>
        </div>
        <Scatter points={scatter} height={320} xLabel="Strike (COP/USD)" yLabel="Tasa forward (COP/USD)"/>
      </Card>
      </>}
    </div>
  );
}

function EmptyState({onClear}){
  return <div className="card card-pad" style={{textAlign:'center',padding:'52px 20px'}}>
    <div style={{color:'var(--muted-2)',marginBottom:10,display:'flex',justifyContent:'center'}}>{Icons.search}</div>
    <div style={{fontWeight:700,color:'var(--ink)',fontSize:15}}>Sin resultados para los filtros aplicados</div>
    <div style={{fontSize:13,color:'var(--ink-2)',marginTop:6}}>Ajusta o limpia los filtros para ver datos.</div>
    <button className="btn btn-pri" style={{marginTop:16}} onClick={onClear}>{Icons.refresh}Limpiar filtros</button>
  </div>;
}
function SizeLegend(){
  return <div style={{display:'flex',alignItems:'center',gap:12}}>
    <span style={{fontSize:11,fontWeight:600,color:'var(--muted)'}}>Nominal</span>
    {[{r:5,l:'1M'},{r:9,l:'10M'},{r:14,l:'50M'}].map((s,i)=>(
      <span key={i} style={{display:'flex',alignItems:'center',gap:5,fontSize:11,fontWeight:600,color:'var(--ink-2)'}}>
        <svg width={s.r*2} height={s.r*2}><circle cx={s.r} cy={s.r} r={s.r-1} fill="rgba(124,140,170,.3)" stroke="#9aa6bf"/></svg>{s.l}
      </span>
    ))}
  </div>;
}
window.SecDashboard = SecDashboard;
