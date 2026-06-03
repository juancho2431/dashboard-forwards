// ===== sec-detalle.jsx =====
const COLS = [
  {k:'c', l:'Contrato', l2:true, r:r=><span className="cnum">#{r.c}</span>},
  {k:'pf', l:'Portafolio', l2:true, r:r=><span style={{color:'var(--ink-2)',fontWeight:600}}>{r.pf}</span>},
  {k:'fin', l:'Finalidad', l2:true, r:r=><span className={'tag '+(r.fin==='Cobertura'?'tag-green':'tag-orange')}>{r.fin==='Cobertura'?'Cobertura':'Inversión'}</span>},
  {k:'pos', l:'Posición', l2:true, r:r=><span className={'tag '+(r.pos==='Compra'?'tag-blue':'tag-red')}>{r.pos}</span>},
  {k:'cp', l:'Contraparte', l2:true, r:r=><span style={{color:'var(--ink-2)',fontWeight:600}}>{r.cp}</span>},
  {k:'fc', l:'F. celebración', r:r=>r.fcd},
  {k:'fv', l:'F. vencimiento', r:r=>r.fvd},
  {k:'dias', l:'Días', r:r=>coNum(r.dias)},
  {k:'nom', l:'Nominal USD', r:r=>coNum(r.nom)},
  {k:'strike', l:'Strike COP', r:r=>coNum(r.strike,2)},
  {k:'trm', l:'TRM', r:r=>coNum(r.trm,2)},
  {k:'pts', l:'Puntos fwd', r:r=>coNum(r.pts,4)},
  {k:'tfm', l:'Tasa fwd mdo', r:r=>coNum(r.tfm,4)},
  {k:'td', l:'Tasa desc.', r:r=>pct(r.td)},
  {k:'fd', l:'Factor desc.', r:r=>coNum(r.fd,6)},
  {k:'vd', l:'VPN Derecho', r:r=>coNum(r.vd)},
  {k:'vo', l:'VPN Obligación', r:r=>coNum(r.vo)},
  {k:'mtm', l:'MTM COP', r:r=><MTMVal v={r.mtm}/>},
  {k:'fn', l:'Fin. núm.', r:r=>r.fn},
];

function SecDetalle(){
  const [q,setQ]=React.useState('');
  const [filters,setFilters]=React.useState(DEFAULT_FILTERS);
  const [sort,setSort]=React.useState({k:'mtm',dir:-1});
  const [page,setPage]=React.useState(1);
  const [openC,setOpenC]=React.useState(null);
  const PER=12;

  const rows=React.useMemo(()=>{
    let r=filterRecs(F,filters);
    if(q.trim()){const s=q.trim().toLowerCase(); r=r.filter(x=>String(x.c).includes(s)||x.cp.toLowerCase().includes(s)||x.pf.toLowerCase().includes(s));}
    r=[...r].sort((a,b)=>{const av=a[sort.k],bv=b[sort.k]; if(typeof av==='string')return sort.dir*av.localeCompare(bv); return sort.dir*(av-bv);});
    return r;
  },[q,filters,sort]);
  React.useEffect(()=>setPage(1),[q,filters,sort]);
  const pages=Math.max(1,Math.ceil(rows.length/PER));
  const pg=Math.min(page,pages);
  const view=rows.slice((pg-1)*PER,pg*PER);

  function exportCSV(){
    const head=['Contrato','Portafolio','Finalidad','Posicion','Contraparte','Fecha_celebracion','Fecha_vencimiento','Dias','Nominal_USD','Strike','TRM','Puntos_fwd','Tasa_fwd_mercado','Tasa_descuento','Factor_descuento','VPN_Derecho','VPN_Obligacion','MTM','Finalidad_num'];
    const lines=[head.join(';')];
    rows.forEach(r=>lines.push([r.c,r.pf,r.fin,r.pos,r.cp,r.fcd,r.fvd,r.dias,r.nom,r.strike,r.trm,r.pts,r.tfm,r.td,r.fd,r.vd.toFixed(2),r.vo.toFixed(2),r.mtm.toFixed(2),r.fn].join(';')));
    const blob=new Blob([lines.join('\n')],{type:'text/csv;charset=utf-8'});
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='detalle_contratos_filtrado.csv';a.click();
  }
  const setSortK=k=>setSort(s=>s.k===k?{k,dir:-s.dir}:{k,dir:k==='c'||k==='cp'||k==='pf'?1:-1});
  const ch=k=>v=>setFilters({...filters,[k]:v});

  return (
    <div className="page">
      <div className="phead">
        <div><h2>Detalle de contratos</h2>
          <div className="sub">Consulta, ordena y filtra todos los contratos valorados.</div></div>
        <div className="upd"><span className="dot"></span><div><div className="lbl">Contratos</div><div className="val">{coNum(F.length)} totales</div></div></div>
      </div>

      <div className="card card-pad" style={{marginBottom:16}}>
        <div style={{display:'flex',gap:10,alignItems:'center',marginBottom:13,flexWrap:'wrap'}}>
          <div style={{position:'relative',flex:1,minWidth:220}}>
            <span style={{position:'absolute',left:12,top:'50%',transform:'translateY(-50%)',color:'var(--muted)'}}>{Icons.search}</span>
            <input className="inp" style={{paddingLeft:36}} placeholder="Buscar contrato, contraparte o portafolio…" value={q} onChange={e=>setQ(e.target.value)}/>
          </div>
          <button className="btn btn-ghost" onClick={()=>{setFilters(DEFAULT_FILTERS);setQ('');}}>{Icons.refresh}Limpiar</button>
          <button className="btn btn-pri" onClick={exportCSV}>{Icons.download}Exportar tabla</button>
        </div>
        <div className="detail-filter-grid">
          <Sel label="Portafolio" value={filters.pf} onChange={ch('pf')} options={['Todos',...PORTFOLIOS]}/>
          <Sel label="Finalidad" value={filters.fin} onChange={ch('fin')} options={['Todas','Cobertura','Inversion']}/>
          <Sel label="Posición" value={filters.pos} onChange={ch('pos')} options={['Todas','Compra','Venta']}/>
          <Sel label="Contraparte" value={filters.cp} onChange={ch('cp')} options={['Todas',...CONTRAPARTES]}/>
          <Sel label="Mes vencimiento" value={filters.mes} onChange={ch('mes')} options={[{v:'Todos',l:'Todos'},...MES_OPTS]}/>
        </div>
      </div>

      <div className="card" style={{padding:0,overflow:'hidden'}}>
        <div className="tbl-wrap" style={{border:'none',maxHeight:'none'}}>
          <table className="tbl">
            <thead><tr>
              {COLS.map(c=>(
                <th key={c.k} className={(c.l2?'l ':'')+(sort.k===c.k?'sorted':'')} onClick={()=>setSortK(c.k)}>
                  {c.l}<span className="sa">{sort.k===c.k?(sort.dir>0?'▲':'▼'):'⇅'}</span>
                </th>
              ))}
            </tr></thead>
            <tbody>
              {view.map(r=>(
                <tr key={r.c} onClick={()=>setOpenC(r)}>
                  {COLS.map(c=><td key={c.k} className={c.l2?'l':''}>{c.r(r)}</td>)}
                </tr>
              ))}
              {!view.length&&<tr><td colSpan={COLS.length} style={{textAlign:'center',padding:'40px',color:'var(--muted)'}}>Sin resultados.</td></tr>}
            </tbody>
          </table>
        </div>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'12px 18px',borderTop:'1px solid var(--line)'}}>
          <div style={{fontSize:12.5,color:'var(--ink-2)',fontWeight:600}}>
            Mostrando {rows.length?((pg-1)*PER+1):0}–{Math.min(pg*PER,rows.length)} de {coNum(rows.length)} resultados
          </div>
          <Pager page={pg} pages={pages} set={setPage}/>
        </div>
      </div>

      {openC&&<ContractDrawer r={openC} onClose={()=>setOpenC(null)}/>}
    </div>
  );
}

function Pager({page,pages,set}){
  const nums=[]; const add=n=>nums.push(n);
  if(pages<=7){for(let i=1;i<=pages;i++)add(i);}
  else{ add(1); if(page>3)add('…'); for(let i=Math.max(2,page-1);i<=Math.min(pages-1,page+1);i++)add(i); if(page<pages-2)add('…'); add(pages); }
  return (
    <div className="pager">
      <button disabled={page<=1} onClick={()=>set(page-1)}>‹</button>
      {nums.map((n,i)=>n==='…'?<span key={i} style={{padding:'0 4px',color:'var(--muted)'}}>…</span>:
        <button key={i} className={n===page?'on':''} onClick={()=>set(n)}>{n}</button>)}
      <button disabled={page>=pages} onClick={()=>set(page+1)}>›</button>
    </div>
  );
}

function ContractDrawer({r, onClose}){
  const win=r.mtm>=0;
  const rows=[
    ['Portafolio',r.pf],['Contraparte',r.cp],
    ['Finalidad',<span className={'tag '+(r.fin==='Cobertura'?'tag-green':'tag-orange')}>{r.fin==='Cobertura'?'Cobertura':'Inversión'}</span>],
    ['Posición',<span className={'tag '+(r.pos==='Compra'?'tag-blue':'tag-red')}>{r.pos}</span>],
    ['Nominal',coNum(r.nom)+' USD'],['Strike',coNum(r.strike,2)+' COP'],
    ['Fecha vencimiento',r.fvd],['Días al vencimiento',coNum(r.dias)],
    ['TRM',coNum(r.trm,2)],['Puntos forward',coNum(r.pts,4)],
    ['Tasa fwd de mercado',coNum(r.tfm,4)],['Factor descuento',coNum(r.fd,6)],
    ['VPN Derecho',coNum(r.vd)+' COP'],['VPN Obligación',coNum(r.vo)+' COP'],
  ];
  const interp=[];
  if(win) interp.push('Este contrato presenta utilidad en la valoración.');
  else interp.push('Este contrato presenta pérdida en la valoración.');
  if(r.fin==='Cobertura') interp.push('Al ser cobertura, el resultado debe interpretarse junto con la posición que está cubriendo.');
  else interp.push('Al ser inversión, el resultado representa de forma más directa la utilidad o pérdida de la estrategia.');

  return (
    <div className="scrim" onClick={onClose}>
      <div className="drawer" onClick={e=>e.stopPropagation()}>
        <div style={{padding:'22px 24px',background:'linear-gradient(135deg,#0e2450,#16336b)',color:'#fff',position:'sticky',top:0,zIndex:2}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start'}}>
            <div>
              <div style={{fontSize:11,fontWeight:700,letterSpacing:'.08em',textTransform:'uppercase',color:'#9fb2d8'}}>Detalle del contrato</div>
              <div style={{fontSize:26,fontWeight:800,marginTop:3,letterSpacing:'-.02em'}}>#{r.c}</div>
            </div>
            <button onClick={onClose} style={{background:'rgba(255,255,255,.12)',border:'none',color:'#fff',width:34,height:34,borderRadius:9,cursor:'pointer',display:'grid',placeItems:'center'}}>{Icons.x}</button>
          </div>
          <div style={{marginTop:14,display:'flex',gap:10,alignItems:'baseline'}}>
            <span style={{fontSize:11,color:'#9fb2d8',fontWeight:600}}>MTM</span>
            <span style={{fontSize:24,fontWeight:800,color:win?'#5fe3a7':'#ff8a8a'}}>{cop(r.mtm)}</span>
            <span style={{fontSize:13,color:'#9fb2d8'}}>COP</span>
          </div>
        </div>

        <div style={{padding:'20px 24px'}}>
          <div className="drawer-grid">
            {rows.map(([k,v],i)=>(
              <div key={i} style={{padding:'11px 0',borderBottom:'1px solid var(--line-2)'}}>
                <div style={{fontSize:10.5,color:'var(--muted)',fontWeight:600,textTransform:'uppercase',letterSpacing:'.03em'}}>{k}</div>
                <div style={{fontSize:13.5,fontWeight:700,color:'var(--ink)',marginTop:3}}>{v}</div>
              </div>
            ))}
          </div>

          <div className="card-pad" style={{marginTop:18,background:win?'var(--green-soft)':'var(--red-soft)',borderRadius:14,border:'1px solid '+(win?'rgba(21,159,106,.2)':'rgba(229,72,77,.2)')}}>
            <div style={{display:'flex',alignItems:'center',gap:8,fontWeight:800,fontSize:13.5,color:win?'var(--green-d)':'var(--red-d)'}}>
              {win?Icons.trendup:Icons.arrowdown}&nbsp;Interpretación automática
            </div>
            {interp.map((t,i)=>(<p key={i} style={{fontSize:12.5,color:'var(--ink-2)',lineHeight:1.5,marginTop:8,fontWeight:500}}>{t}</p>))}
          </div>
        </div>
      </div>
    </div>
  );
}
window.SecDetalle = SecDetalle;
