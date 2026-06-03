// ===== lib.jsx : formatters, palette, aggregations, atoms =====
const F = window.FORWARDS;
const META = window.META;

// ---- palette ----
const C = {
  blue:'#2A6FDB', blueD:'#1F5BC0', blue2:'#5B93EE',
  green:'#159F6A', greenD:'#0E8157', green2:'#3FBF8A',
  red:'#E5484D', redD:'#C93B40', pink:'#F0567E',
  orange:'#F08C2E', orangeD:'#D9771B',
  purple:'#7C5CDB', purpleD:'#6647c4',
  cyan:'#0FA9C4', ink:'#10204A', ink2:'#566183', muted:'#8A93AC',
  grid:'#EAEEF6', line:'#E8ECF5'
};
const FIN_C = { Cobertura:C.green, Inversion:C.orange };
const POS_C = { Compra:C.blue, Venta:C.pink };

// ---- number formatting (Colombian: . thousands, , decimals) ----
function coNum(n, dec=0){
  if(n==null||isNaN(n)) return '—';
  const neg = n<0; n=Math.abs(n);
  let s = n.toLocaleString('es-CO',{minimumFractionDigits:dec,maximumFractionDigits:dec});
  return (neg?'−':'')+s;
}
// abbreviated (B = mil millones / 1e9, M = millón)
function abbr(n, dec=1){
  if(n==null||isNaN(n)) return '—';
  const neg=n<0; const a=Math.abs(n); let v,u;
  if(a>=1e12){v=a/1e12;u='B';dec=2;} // billón es
  else if(a>=1e9){v=a/1e9;u='B';}
  else if(a>=1e6){v=a/1e6;u='M';}
  else if(a>=1e3){v=a/1e3;u='K';}
  else {return (neg?'−':'')+coNum(a,0);}
  let s=v.toFixed(dec).replace('.',',').replace(/,0+$/,'').replace(/(,\d*?)0+$/,'$1');
  return (neg?'−':'')+s+' '+u;
}
const cop = n => coNum(n,0);
const usd = n => coNum(n,0);
const pct = (n,dec=2) => coNum(n*100,dec)+'%';
const sumBy = (arr,f) => arr.reduce((s,r)=>s+f(r),0);
const fmtTRM = n => coNum(n,2);

// ---- aggregation helpers ----
function groupBy(arr,key){const m=new Map();arr.forEach(r=>{const k=typeof key==='function'?key(r):r[key];if(!m.has(k))m.set(k,[]);m.get(k).push(r);});return m;}
function aggBy(arr,key){
  const m=groupBy(arr,key); const out=[];
  m.forEach((rows,k)=>{
    out.push({key:k, rows, count:rows.length,
      mtm:sumBy(rows,r=>r.mtm), nom:sumBy(rows,r=>r.nom),
      cob:rows.filter(r=>r.fin==='Cobertura').length,
      inv:rows.filter(r=>r.fin==='Inversion').length,
      compra:rows.filter(r=>r.pos==='Compra').length,
      venta:rows.filter(r=>r.pos==='Venta').length,
      mtmCob:sumBy(rows.filter(r=>r.fin==='Cobertura'),r=>r.mtm),
      mtmInv:sumBy(rows.filter(r=>r.fin==='Inversion'),r=>r.mtm),
      mtmCompra:sumBy(rows.filter(r=>r.pos==='Compra'),r=>r.mtm),
      mtmVenta:sumBy(rows.filter(r=>r.pos==='Venta'),r=>r.mtm),
    });
  });
  return out;
}
const PORTFOLIOS=[...new Set(F.map(r=>r.pf))];
const CONTRAPARTES=[...new Set(F.map(r=>r.cp))];
const MES_ORDER=[...new Set(F.map(r=>r.mesKey))].sort();
const MES_LABEL={}; F.forEach(r=>MES_LABEL[r.mesKey]=r.mes);

// ---- shared chart tooltip ----
let _tipEl=null;
function getTip(){ if(!_tipEl){_tipEl=document.createElement('div');_tipEl.className='ctip';document.body.appendChild(_tipEl);} return _tipEl; }
function showTip(e, html){ const t=getTip(); t.innerHTML=html; t.classList.add('show');
  const x=e.clientX+14, y=e.clientY+14; const w=t.offsetWidth, h=t.offsetHeight;
  t.style.left=Math.min(x, window.innerWidth-w-10)+'px';
  t.style.top=Math.min(y, window.innerHeight-h-10)+'px';
}
function hideTip(){ if(_tipEl)_tipEl.classList.remove('show'); }

// ---- atoms ----
function Info({text}){ return <span className="info">i<span className="tip">{text}</span></span>; }

function Card({title, sub, info, right, children, className='', pad=true, style}){
  return (
    <div className={'card '+className} style={style}>
      <div className={pad?'card-pad':''}>
        {(title||right)&&(
          <div className="card-h" style={{justifyContent:'space-between'}}>
            <div>
              <div className="card-title">{title}{info&&<Info text={info}/>}</div>
              {sub&&<div className="card-sub">{sub}</div>}
            </div>
            {right}
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

function Hint({children}){ return <div style={{fontSize:12.5,color:'var(--muted)',padding:'30px 6px',textAlign:'center',fontWeight:500}}>{children}</div>; }

function Legend({items}){
  return <div className="legend">{items.map((it,i)=>(
    <div className="li" key={i}><span className="sw" style={{background:it.c}}></span>{it.label}</div>
  ))}</div>;
}

// MTM colored value
function MTMVal({v, abbrev=false, className='', size}){
  const cls = v>=0?'pos':'neg';
  const txt = abbrev? abbr(v) : cop(v);
  return <span className={cls+' '+className} style={size?{fontSize:size}:null}>{txt}</span>;
}

// KPI card. tone: blue|green|orange|red|purple|cyan|neutral. value can be node.
const TONE = {
  blue:['var(--blue)','var(--blue-soft)'], green:['var(--green)','var(--green-soft)'],
  orange:['var(--orange)','var(--orange-soft)'], red:['var(--red)','var(--red-soft)'],
  purple:['var(--purple)','var(--purple-soft)'], cyan:['var(--cyan)','var(--cyan-soft)'],
  neutral:['var(--ink2,#566183)','#EEF2F8']
};
function Kpi({icon, label, value, sub, tone='blue', badge, badgeTone, valColor, small}){
  const [fg,bg]=TONE[tone]||TONE.blue;
  return (
    <div className="kpi">
      <div className="ktop">
        <div className="ic" style={{background:bg,color:fg}}>{icon}</div>
        {badge&&<span className={'tag tag-'+(badgeTone||tone)}>{badge}</span>}
      </div>
      <div>
        <div className="klbl">{label}</div>
        <div className={'kval'+(small?' sm':'')} style={valColor?{color:valColor}:null}>{value}</div>
      </div>
      {sub&&<div className="ksub">{sub}</div>}
    </div>
  );
}

Object.assign(window, {
  F, META, C, FIN_C, POS_C, coNum, abbr, cop, usd, pct, fmtTRM, sumBy,
  groupBy, aggBy, PORTFOLIOS, CONTRAPARTES, MES_ORDER, MES_LABEL,
  showTip, hideTip, Info, Card, Legend, MTMVal, Kpi, Hint
});
