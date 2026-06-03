// ===== filters.jsx : shared filtering =====
const DEFAULT_FILTERS = {pf:'Todos', fin:'Todas', pos:'Todas', cp:'Todas', mes:'Todos', nomMin:'', nomMax:'', mtmMin:'', mtmMax:''};

function filterRecs(rows, f){
  return rows.filter(r=>{
    if(f.pf!=='Todos' && r.pf!==f.pf) return false;
    if(f.fin!=='Todas' && r.fin!==f.fin) return false;
    if(f.pos!=='Todas' && r.pos!==f.pos) return false;
    if(f.cp!=='Todas' && r.cp!==f.cp) return false;
    if(f.mes!=='Todos' && r.mesKey!==f.mes) return false;
    if(f.nomMin!=='' && r.nom < +f.nomMin) return false;
    if(f.nomMax!=='' && r.nom > +f.nomMax) return false;
    if(f.mtmMin!=='' && r.mtm < +f.mtmMin) return false;
    if(f.mtmMax!=='' && r.mtm > +f.mtmMax) return false;
    return true;
  });
}

// option lists
const MES_OPTS = MES_ORDER.map(k=>({v:k,l:MES_LABEL[k]}));

function Sel({label, value, onChange, options}){
  return (
    <div className="fld" style={{minWidth:0}}>
      <label>{label}</label>
      <select className="sel" value={value} onChange={e=>onChange(e.target.value)}>
        {options.map(o=>{ const v=typeof o==='object'?o.v:o; const l=typeof o==='object'?o.l:o;
          return <option key={v} value={v}>{l}</option>; })}
      </select>
    </div>
  );
}

// Full filter bar (Dashboard). live=true applies on change.
function FilterBar({filters, set, onClear, count, full=true}){
  const ch=(k)=>(v)=>set({...filters,[k]:v});
  return (
    <div className="card card-pad" style={{marginBottom:18}}>
      <div style={{display:'flex',alignItems:'center',gap:9,marginBottom:14}}>
        <span style={{color:'var(--blue)'}}>{Icons.filter}</span>
        <div className="card-title" style={{fontSize:14}}>Filtros</div>
        <span className="tag tag-blue" style={{marginLeft:2}}>{count} de {F.length} contratos</span>
        <div style={{marginLeft:'auto',display:'flex',gap:8}}>
          <button className="btn btn-ghost" onClick={onClear}>{Icons.refresh}Limpiar filtros</button>
          <button className="btn btn-pri">{Icons.filter}Aplicar filtros</button>
        </div>
      </div>
      <div className={full?'filter-grid':'detail-filter-grid'}>
        <Sel label="Portafolio" value={filters.pf} onChange={ch('pf')} options={['Todos',...PORTFOLIOS]}/>
        <Sel label="Finalidad" value={filters.fin} onChange={ch('fin')} options={['Todas','Cobertura','Inversion']}/>
        <Sel label="Posición" value={filters.pos} onChange={ch('pos')} options={['Todas','Compra','Venta']}/>
        <Sel label="Contraparte" value={filters.cp} onChange={ch('cp')} options={['Todas',...CONTRAPARTES]}/>
        <Sel label="Mes vencimiento" value={filters.mes} onChange={ch('mes')} options={[{v:'Todos',l:'Todos'},...MES_OPTS]}/>
        {full&&<div className="fld">
          <label>Nominal USD (rango)</label>
          <div style={{display:'flex',gap:7}}>
            <input className="inp" placeholder="Mín" value={filters.nomMin} onChange={e=>ch('nomMin')(e.target.value.replace(/\D/g,''))}/>
            <input className="inp" placeholder="Máx" value={filters.nomMax} onChange={e=>ch('nomMax')(e.target.value.replace(/\D/g,''))}/>
          </div>
        </div>}
        {full&&<div className="fld">
          <label>MTM COP (rango)</label>
          <div style={{display:'flex',gap:7}}>
            <input className="inp" placeholder="Mín" value={filters.mtmMin} onChange={e=>ch('mtmMin')(e.target.value.replace(/[^\d-]/g,''))}/>
            <input className="inp" placeholder="Máx" value={filters.mtmMax} onChange={e=>ch('mtmMax')(e.target.value.replace(/[^\d-]/g,''))}/>
          </div>
        </div>}
      </div>
    </div>
  );
}

// month label short helper
function mesShort(k){ const l=MES_LABEL[k]||k; return l.replace(/(\d{2})(\d{2})$/, '$2'); }

Object.assign(window,{DEFAULT_FILTERS,filterRecs,FilterBar,Sel,mesShort,MES_OPTS});
