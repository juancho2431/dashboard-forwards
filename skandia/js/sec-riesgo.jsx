// ===== sec-riesgo.jsx =====
function SecRiesgo(){
  const byCp=aggBy(F,'cp').sort((a,b)=>b.nom-a.nom);
  const byMesNom=MES_ORDER.map(k=>({key:k,label:mesShort(k),rows:F.filter(r=>r.mesKey===k)})).filter(m=>m.rows.length);
  const byPf=aggBy(F,'pf').sort((a,b)=>b.nom-a.nom);
  const sorted=[...F].sort((a,b)=>b.mtm-a.mtm);
  const bestC=sorted[0], worstC=sorted[sorted.length-1];
  const topCp=byCp[0], topMes=[...byMesNom].sort((a,b)=>sumBy(b.rows,r=>r.nom)-sumBy(a.rows,r=>r.nom))[0];
  const topPf=byPf[0];

  const cpNom=byCp.map(c=>({label:c.key,value:c.nom,unit:'Nominal USD',full:coNum(c.nom)+' USD'}));
  const cpMtm=aggBy(F,'cp').sort((a,b)=>b.mtm-a.mtm).map(c=>({label:c.key,value:c.mtm,unit:'MTM',full:cop(c.mtm)+' COP'}));
  const mesNom=byMesNom.map(m=>({label:m.label,value:sumBy(m.rows,r=>r.nom)}));
  const mesMtm=byMesNom.map(m=>({label:m.label,value:sumBy(m.rows,r=>r.mtm)}));

  // heatmap maps
  const mesShorts=byMesNom.map(m=>m.label);
  const mapPfMes={}; PORTFOLIOS.forEach(p=>{mapPfMes[p]={}; mesShorts.forEach(m=>mapPfMes[p][m]=0);});
  F.forEach(r=>{const m=mesShort(r.mesKey); if(mapPfMes[r.pf]&&m in mapPfMes[r.pf]) mapPfMes[r.pf][m]+=r.nom;});
  const mapPfCp={}; PORTFOLIOS.forEach(p=>{mapPfCp[p]={}; CONTRAPARTES.forEach(c=>mapPfCp[p][c]=0);});
  F.forEach(r=>{mapPfCp[r.pf][r.cp]+=r.nom;});

  return (
    <div className="page">
      <div className="phead">
        <div><h2>Riesgo y concentración</h2>
          <div className="sub">Identifica dónde se concentra la exposición de los forwards.</div></div>
        <div className="upd"><span className="dot"></span><div><div className="lbl">Valoración</div><div className="val">31/12/2024</div></div></div>
      </div>

      <div className="grid kpi-row" style={{marginBottom:16}}>
        <Kpi icon={Icons.bank} tone="purple" small label="Mayor nominal · contraparte" value={topCp.key.length>12?topCp.key.slice(0,12)+'...':topCp.key} sub={abbr(topCp.nom)+' USD'}/>
        <Kpi icon={Icons.calendar} tone="cyan" small label="Mes mayor nominal" value={topMes.label} sub={abbr(sumBy(topMes.rows,r=>r.nom))+' USD'}/>
        <Kpi icon={Icons.folder} tone="blue" small label="Portafolio mayor exposición" value={topPf.key.length>13?topPf.key.slice(0,13)+'...':topPf.key} sub={abbr(topPf.nom)+' USD'}/>
        <Kpi icon={Icons.arrowdown} tone="red" small label="Contrato mayor pérdida" value={'#'+worstC.c} sub={<MTMVal v={worstC.mtm} abbrev/>}/>
        <Kpi icon={Icons.trendup} tone="green" small label="Contrato mayor ganancia" value={'#'+bestC.c} sub={<MTMVal v={bestC.mtm} abbrev/>}/>
      </div>

      <div className="grid g-2" style={{marginBottom:16}}>
        <Card title="Nominal total por contraparte" sub="USD · ordenado de mayor a menor">
          <div style={{height:8}}></div>
          <HBars data={cpNom} color={C.purple} rowH={25}/>
        </Card>
        <Card title="MTM total por contraparte" sub="COP · ganancia (verde) / pérdida (rojo)">
          <div style={{height:8}}></div>
          <HBars data={cpMtm} rowH={25}/>
        </Card>
      </div>

      <div className="grid g-2" style={{marginBottom:16}}>
        <Card title="Vencimientos por mes" sub="Nominal total USD">
          <div style={{height:8}}></div>
          <BarChart data={mesNom} height={232} signed={false} barColor={C.cyan} tipUnit="Nominal USD" tipFmt={v=>coNum(v)+' USD'}/>
        </Card>
        <Card title="MTM por mes de vencimiento" sub="COP">
          <div style={{height:8}}></div>
          <BarChart data={mesMtm} height={232}/>
        </Card>
      </div>

      <div className="grid" style={{marginBottom:16}}>
        <Card title="Mapa de calor · Portafolio × Mes" sub="Nominal total USD" info="Mayor intensidad = mayor exposición nominal.">
          <div style={{height:10}}></div>
          <Heatmap rows={PORTFOLIOS} cols={mesShorts} value={(r,c)=>mapPfMes[r][c]} accent={C.purple} unit="Nominal USD" tipFmt={v=>coNum(v)+' USD'}/>
        </Card>
        <Card title="Mapa de calor · Portafolio × Contraparte" sub="Nominal total USD">
          <div style={{height:10}}></div>
          <Heatmap rows={PORTFOLIOS} cols={CONTRAPARTES} value={(r,c)=>mapPfCp[r][c]} accent={C.purple} minCellW={86} unit="Nominal USD" tipFmt={v=>coNum(v)+' USD'}/>
        </Card>
      </div>

      <div className="card card-pad" style={{display:'flex',gap:14,alignItems:'flex-start',background:'linear-gradient(120deg,#fbfcfe,#f5f8fe)'}}>
        <div style={{width:36,height:36,borderRadius:10,background:'var(--purple-soft)',color:'var(--purple)',display:'grid',placeItems:'center',flex:'0 0 auto'}}>{Icons.risk}</div>
        <p style={{fontSize:13,color:'var(--ink-2)',lineHeight:1.55,fontWeight:500,margin:0}}>
          Esta sección permite identificar concentraciones de exposición por contraparte, vencimiento y portafolio.
          Una alta concentración, como la de <b style={{color:'var(--ink)'}}>{topCp.key}</b> ({pct(topCp.nom/sumBy(F,r=>r.nom))} del nominal total),
          puede requerir mayor seguimiento operativo y financiero.
        </p>
      </div>
    </div>
  );
}
window.SecRiesgo = SecRiesgo;
