// ===== sec-portafolio.jsx =====
function SecPortafolio(){
  const [sel,setSel]=React.useState(PORTFOLIOS[0]);
  const rows = sel==='Todos'? F : F.filter(r=>r.pf===sel);
  const mtm=sumBy(rows,r=>r.mtm), nom=sumBy(rows,r=>r.nom);
  const cob=rows.filter(r=>r.fin==='Cobertura').length, inv=rows.filter(r=>r.fin==='Inversion').length;
  const compra=rows.filter(r=>r.pos==='Compra').length, venta=rows.filter(r=>r.pos==='Venta').length;
  const finSeg=[{label:'Cobertura',value:sumBy(rows.filter(r=>r.fin==='Cobertura'),r=>r.mtm),color:C.green},
                {label:'Inversión',value:sumBy(rows.filter(r=>r.fin==='Inversion'),r=>r.mtm),color:C.orange}];
  const posSeg=[{label:'Compra',value:sumBy(rows.filter(r=>r.pos==='Compra'),r=>r.mtm),color:C.blue},
                {label:'Venta',value:sumBy(rows.filter(r=>r.pos==='Venta'),r=>r.mtm),color:C.pink}];
  const sorted=[...rows].sort((a,b)=>b.mtm-a.mtm);
  const top5w=sorted.filter(r=>r.mtm>0).slice(0,5);
  const top5l=sorted.filter(r=>r.mtm<0).slice(-5).reverse();
  const byCp=aggBy(rows,'cp').sort((a,b)=>b.nom-a.nom).map(c=>({label:c.key,value:c.nom,unit:'Nominal USD',full:coNum(c.nom)+' USD'}));
  const byMes=MES_ORDER.map(k=>({key:k,rows:rows.filter(r=>r.mesKey===k)})).filter(m=>m.rows.length).map(m=>({label:mesShort(m.key),value:sumBy(m.rows,r=>r.nom)}));
  // insight
  const topCp=byCp[0]?.label||'—';
  const finDom = Math.abs(finSeg[0].value)>=Math.abs(finSeg[1].value)?'cobertura':'inversión';
  const posDom = Math.abs(posSeg[0].value)>=Math.abs(posSeg[1].value)?'compra':'venta';

  return (
    <div className="page">
      <div className="phead">
        <div>
          <h2>Análisis por portafolio</h2>
          <div className="sub">Profundiza en el desempeño de cada portafolio.</div>
        </div>
        <div className="fld" style={{minWidth:220}}>
          <label>Seleccionar portafolio</label>
          <select className="sel" value={sel} onChange={e=>setSel(e.target.value)}>
            {[...PORTFOLIOS,'Todos'].map(p=><option key={p} value={p}>{p}</option>)}
          </select>
        </div>
      </div>

      <div className="grid kpi-row" style={{marginBottom:16}}>
        <Kpi icon={Icons.trendup} tone={mtm>=0?'green':'red'} small label="MTM total (COP)" value={<MTMVal v={mtm} abbrev/>} sub={mtm>=0?'Utilidad':'Pérdida'}/>
        <Kpi icon={Icons.dollar} tone="cyan" small label="Nominal (USD)" value={abbr(nom)} sub={coNum(nom)}/>
        <Kpi icon={Icons.doc} tone="blue" small label="Contratos" value={coNum(rows.length)}/>
        <Kpi icon={Icons.shield} tone="green" small label="Cobertura" value={coNum(cob)} sub={pct(cob/rows.length)}/>
        <Kpi icon={Icons.target} tone="orange" small label="Inversión" value={coNum(inv)} sub={pct(inv/rows.length)}/>
        <Kpi icon={Icons.cart} tone="blue" small label="Compra" value={coNum(compra)} sub={pct(compra/rows.length)}/>
        <Kpi icon={Icons.arrowdown} tone="red" small label="Venta" value={coNum(venta)} sub={pct(venta/rows.length)}/>
      </div>

      <div className="grid g-2" style={{marginBottom:16}}>
        <Card title="MTM por finalidad" sub="COP">
          <Legend items={[{c:C.green,label:'Cobertura'},{c:C.orange,label:'Inversión'}]}/>
          <div style={{height:10}}></div>
          <Donut segments={finSeg} center={{big:abbr(mtm),small:'MTM total',color:mtm>=0?C.greenD:C.redD}} size={176} thick={28}/>
        </Card>
        <Card title="MTM por posición" sub="COP">
          <Legend items={[{c:C.blue,label:'Compra'},{c:C.pink,label:'Venta'}]}/>
          <div style={{height:10}}></div>
          <Donut segments={posSeg} center={{big:abbr(mtm),small:'MTM total',color:mtm>=0?C.greenD:C.redD}} size={176} thick={28}/>
        </Card>
      </div>

      <div className="grid g-2" style={{marginBottom:16}}>
        <Card title="Top 5 ganancias" sub="Contratos con mayor MTM positivo">
          <MiniTable rows={top5w} pos/>
        </Card>
        <Card title="Top 5 pérdidas" sub="Contratos con mayor MTM negativo">
          <MiniTable rows={top5l}/>
        </Card>
      </div>

      <div className="grid g-2" style={{marginBottom:16}}>
        <Card title="Nominal por contraparte" sub="USD · exposición por banco">
          <div style={{height:8}}></div>
          <HBars data={byCp} color={C.purple} rowH={26}/>
        </Card>
        <Card title="Vencimientos por mes" sub="Nominal total USD">
          <div style={{height:8}}></div>
          <BarChart data={byMes} height={236} signed={false} barColor={C.cyan} tipUnit="Nominal USD" tipFmt={v=>coNum(v)+' USD'}/>
        </Card>
      </div>

      <div className="insight">
        <h4>{Icons.spark}&nbsp;Lectura rápida del portafolio</h4>
        <p>
          {sel==='Todos'?'El conjunto de portafolios':<>El portafolio <b>{sel}</b></>} concentra su mayor exposición nominal en <b>{topCp}</b>.
          El resultado del MTM (<b>{cop(mtm)} COP</b>) se explica principalmente por operaciones de <b>{finDom}</b> y por forwards de <b>{posDom}</b>.
        </p>
      </div>
    </div>
  );
}

function MiniTable({rows, pos}){
  if(!rows.length) return <Hint>Sin contratos {pos?'con ganancia':'con pérdida'} en este portafolio.</Hint>;
  return (
    <div style={{marginTop:10}}>
      <div className="tbl-wrap" style={{border:'none'}}>
        <table className="tbl">
          <thead><tr><th className="l">Contrato</th><th className="l">Contraparte</th><th>MTM (COP)</th></tr></thead>
          <tbody>
            {rows.map(r=>(
              <tr key={r.c}><td className="l cnum">#{r.c}</td><td className="l" style={{color:'var(--ink-2)',fontWeight:600}}>{r.cp}</td>
              <td><MTMVal v={r.mtm}/></td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
window.SecPortafolio = SecPortafolio;
