// ===== charts.jsx : bespoke SVG charts =====
const {useState,useRef,useEffect,useLayoutEffect} = React;

function useMeasure(){
  const ref=useRef(null); const [w,setW]=useState(0);
  useLayoutEffect(()=>{
    if(!ref.current) return;
    const ro=new ResizeObserver(es=>{ for(const e of es) setW(e.contentRect.width); });
    ro.observe(ref.current); setW(ref.current.clientWidth);
    return ()=>ro.disconnect();
  },[]);
  return [ref,w];
}
function niceMax(v){
  if(v<=0) return 1;
  const e=Math.pow(10,Math.floor(Math.log10(v))); const f=v/e;
  const n = f<=1?1:f<=2?2:f<=2.5?2.5:f<=5?5:10;
  return n*e;
}
function ticks(min,max,n=4){const out=[];for(let i=0;i<=n;i++)out.push(min+(max-min)*i/n);return out;}

// ---------- Vertical signed bar chart ----------
function BarChart({data, height=230, fmt=abbr, barColor, valueLabels=true, signed=true, tipUnit='MTM', tipFmt=cop}){
  const [ref,W]=useMeasure();
  const PL=46,PR=14,PT=22,PB=42;
  const innerH=height-PT-PB, innerW=Math.max(0,W-PL-PR);
  const vals=data.map(d=>d.value);
  let dmin=Math.min(0,...vals), dmax=Math.max(0,...vals);
  const top=niceMax(dmax||0), bot=-niceMax(Math.abs(dmin)||0);
  const span=(top-bot)||1;
  const y=v=>PT+innerH*(1-(v-bot)/span);
  const zeroY=y(0);
  const band=innerW/data.length, bw=Math.min(54, band*0.5);
  const yt=ticks(bot,top,4);
  return (
    <div ref={ref} style={{width:'100%'}}>
      {W>0&&<svg width={W} height={height} style={{display:'block',overflow:'visible'}}>
        {yt.map((t,i)=>(<g key={i}>
          <line x1={PL} x2={W-PR} y1={y(t)} y2={y(t)} stroke={t===0?'#cdd6e6':C.grid} strokeWidth={t===0?1.3:1}/>
          <text x={PL-8} y={y(t)+3} textAnchor="end" fontSize="10" fill={C.muted} fontWeight="600">{fmt(t)}</text>
        </g>))}
        {data.map((d,i)=>{
          const cx=PL+band*i+band/2;
          const col=d.color||barColor||(d.value>=0?C.blue:C.red);
          const top0=Math.min(y(d.value),zeroY), h=Math.abs(y(d.value)-zeroY);
          return (<g key={i} style={{cursor:'pointer'}}
            onMouseMove={e=>showTip(e,`<div class='t'>${d.label}</div><div class='kv'><span>${tipUnit}</span><span>${tipFmt(d.value)}</span></div>`)}
            onMouseLeave={hideTip}>
            <rect x={cx-bw/2} y={top0} width={bw} height={Math.max(h,1)} rx={4} fill={col}/>
            {valueLabels&&<text x={cx} y={d.value>=0?top0-6:top0+h+13} textAnchor="middle" fontSize="10.5" fontWeight="800"
              fill={!signed?C.ink2:(d.value>=0?C.greenD:C.redD)}>{fmt(d.value)}</text>}
            {(d.label||'').split(' ').map((w,j)=>(
              <text key={j} x={cx} y={height-PB+15+j*11} textAnchor="middle" fontSize="10.5" fontWeight="600" fill={C.ink2}>{w}</text>
            ))}
          </g>);
        })}
      </svg>}
    </div>
  );
}

// ---------- Grouped bars (two series) ----------
function GroupedBars({data, series, height=230, fmt=abbr}){
  const [ref,W]=useMeasure();
  const PL=46,PR=14,PT=22,PB=42;
  const innerH=height-PT-PB, innerW=Math.max(0,W-PL-PR);
  const all=data.flatMap(d=>series.map(s=>d[s.key]||0));
  const top=niceMax(Math.max(0,...all)), bot=-niceMax(Math.abs(Math.min(0,...all)));
  const span=(top-bot)||1; const y=v=>PT+innerH*(1-(v-bot)/span); const zeroY=y(0);
  const band=innerW/data.length; const bw=Math.min(20,(band*0.62)/series.length);
  const yt=ticks(bot,top,4);
  return (
    <div ref={ref} style={{width:'100%'}}>
      {W>0&&<svg width={W} height={height} style={{display:'block',overflow:'visible'}}>
        {yt.map((t,i)=>(<g key={i}>
          <line x1={PL} x2={W-PR} y1={y(t)} y2={y(t)} stroke={t===0?'#cdd6e6':C.grid} strokeWidth={t===0?1.3:1}/>
          <text x={PL-8} y={y(t)+3} textAnchor="end" fontSize="10" fill={C.muted} fontWeight="600">{fmt(t)}</text>
        </g>))}
        {data.map((d,i)=>{
          const gx=PL+band*i+band/2; const totalW=bw*series.length+3*(series.length-1);
          return (<g key={i}>
            {series.map((s,j)=>{
              const v=d[s.key]||0; const x=gx-totalW/2+j*(bw+3);
              const top0=Math.min(y(v),zeroY), h=Math.abs(y(v)-zeroY);
              return <rect key={j} x={x} y={top0} width={bw} height={Math.max(h,1)} rx={3} fill={s.color} style={{cursor:'pointer'}}
                onMouseMove={e=>showTip(e,`<div class='t'>${d.label}</div><div class='kv'><span>${s.name}</span><span>${cop(v)}</span></div>`)}
                onMouseLeave={hideTip}/>;
            })}
            {(d.label||'').split(' ').map((w,j)=>(
              <text key={j} x={gx} y={height-PB+15+j*11} textAnchor="middle" fontSize="10.5" fontWeight="600" fill={C.ink2}>{w}</text>
            ))}
          </g>);
        })}
      </svg>}
    </div>
  );
}

// ---------- Donut ----------
function polar(cx,cy,r,a){return [cx+r*Math.cos(a),cy+r*Math.sin(a)];}
function arcPath(cx,cy,r,r2,a0,a1){
  const[x0,y0]=polar(cx,cy,r,a0),[x1,y1]=polar(cx,cy,r,a1);
  const[x2,y2]=polar(cx,cy,r2,a1),[x3,y3]=polar(cx,cy,r2,a0);
  const large=(a1-a0)>Math.PI?1:0;
  return `M${x0} ${y0}A${r} ${r} 0 ${large} 1 ${x1} ${y1}L${x2} ${y2}A${r2} ${r2} 0 ${large} 0 ${x3} ${y3}Z`;
}
function Donut({segments, center, size=190, thick=30, fmt=abbr, tipUnit='MTM'}){
  const total=segments.reduce((s,x)=>s+Math.abs(x.value),0)||1;
  const cx=size/2, cy=size/2, r=size/2-4, r2=r-thick;
  let a=-Math.PI/2; const arcs=segments.map(s=>{const frac=Math.abs(s.value)/total;const a0=a,a1=a+frac*Math.PI*2;a=a1;return{...s,a0,a1,frac};});
  return (
    <div style={{display:'flex',alignItems:'center',gap:18,flexWrap:'wrap'}}>
      <svg width={size} height={size} style={{flex:'0 0 auto'}}>
        {arcs.map((s,i)=>(
          <path key={i} d={arcPath(cx,cy,r,r2,s.a0,s.a1-0.012)} fill={s.color} style={{cursor:'pointer',transition:'opacity .15s'}}
            onMouseMove={e=>showTip(e,`<div class='t'>${s.label}</div><div class='kv'><span>${tipUnit}</span><span>${cop(s.value)}</span></div><div class='kv'><span>Part.</span><span>${pct(s.frac)}</span></div>`)}
            onMouseLeave={hideTip}
            onMouseEnter={e=>e.target.style.opacity=.82} onMouseOut={e=>e.target.style.opacity=1}/>
        ))}
        {center&&<>
          <text x={cx} y={cy-2} textAnchor="middle" fontSize="17" fontWeight="800" fill={center.color||C.ink}>{center.big}</text>
          <text x={cx} y={cy+15} textAnchor="middle" fontSize="10" fontWeight="600" fill={C.muted}>{center.small}</text>
        </>}
      </svg>
      <div style={{display:'flex',flexDirection:'column',gap:9,minWidth:0}}>
        {arcs.map((s,i)=>(
          <div key={i} style={{display:'flex',alignItems:'center',gap:9}}>
            <span style={{width:11,height:11,borderRadius:3,background:s.color,flex:'0 0 auto'}}></span>
            <div style={{minWidth:0}}>
              <div style={{fontSize:12,fontWeight:700,color:C.ink,lineHeight:1.1}}>{s.label}</div>
              <div style={{fontSize:11,fontWeight:600,color:s.value>=0?C.greenD:C.redD}}>{cop(s.value)} <span style={{color:C.muted}}>· {pct(s.frac)}</span></div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------- Horizontal bars ----------
function HBars({data, fmt=abbr, color, rowH=27, signed=false, valFmt}){
  const [ref,W]=useMeasure();
  const PL=0,PR=8; const labelW=Math.min(150,Math.max(72,W*0.34));
  const maxAbs=Math.max(...data.map(d=>Math.abs(d.value)),1);
  const trackX=labelW+8, trackW=Math.max(20,W-trackX-PR);
  const height=data.length*rowH+6;
  const vf=valFmt||fmt;
  return (
    <div ref={ref} style={{width:'100%'}}>
      {W>0&&<svg width={W} height={height} style={{display:'block',overflow:'visible'}}>
        {data.map((d,i)=>{
          const yy=i*rowH+rowH/2; const col=d.color||color||(d.value>=0?C.green:C.red);
          const w=trackW*Math.abs(d.value)/maxAbs;
          return (<g key={i} style={{cursor:'pointer'}}
            onMouseMove={e=>showTip(e,`<div class='t'>${d.tip||d.label}</div><div class='kv'><span>${d.unit||'Valor'}</span><span>${(d.full!=null?d.full:cop(d.value))}</span></div>`)}
            onMouseLeave={hideTip}>
            <text x={labelW} y={yy+4} textAnchor="end" fontSize="11" fontWeight="700" fill={C.ink}>{d.label}</text>
            <rect x={trackX} y={yy-8} width={trackW} height={16} rx={5} fill="#F0F3F9"/>
            <rect x={trackX} y={yy-8} width={Math.max(w,2)} height={16} rx={5} fill={col}/>
            <text x={trackX+Math.max(w,2)+7} y={yy+4} fontSize="10.5" fontWeight="700" fill={C.ink2}>{vf(d.value)}</text>
          </g>);
        })}
      </svg>}
    </div>
  );
}

// ---------- Scatter ----------
function Scatter({points, height=300, xLabel, yLabel}){
  const [ref,W]=useMeasure();
  const PL=54,PR=18,PT=14,PB=42;
  const innerW=Math.max(0,W-PL-PR), innerH=height-PT-PB;
  const xs=points.map(p=>p.x), ys=points.map(p=>p.y);
  const xmin=Math.min(...xs), xmax=Math.max(...xs), ymin=Math.min(...ys), ymax=Math.max(...ys);
  const px=v=>PL+innerW*(v-xmin)/((xmax-xmin)||1);
  const py=v=>PT+innerH*(1-(v-ymin)/((ymax-ymin)||1));
  const nmax=Math.max(...points.map(p=>p.n));
  const rad=n=>4+12*Math.sqrt(n/nmax);
  const xt=ticks(xmin,xmax,4), yt=ticks(ymin,ymax,4);
  return (
    <div ref={ref} style={{width:'100%'}}>
      {W>0&&<svg width={W} height={height} style={{display:'block',overflow:'visible'}}>
        {yt.map((t,i)=>(<g key={i}>
          <line x1={PL} x2={W-PR} y1={py(t)} y2={py(t)} stroke={C.grid}/>
          <text x={PL-8} y={py(t)+3} textAnchor="end" fontSize="10" fill={C.muted} fontWeight="600">{coNum(t,0)}</text>
        </g>))}
        {xt.map((t,i)=>(
          <text key={i} x={px(t)} y={height-PB+16} textAnchor="middle" fontSize="10" fill={C.muted} fontWeight="600">{coNum(t,0)}</text>
        ))}
        <text x={PL+innerW/2} y={height-6} textAnchor="middle" fontSize="10.5" fontWeight="700" fill={C.ink2}>{xLabel}</text>
        <text transform={`translate(13,${PT+innerH/2}) rotate(-90)`} textAnchor="middle" fontSize="10.5" fontWeight="700" fill={C.ink2}>{yLabel}</text>
        {points.map((p,i)=>(
          <circle key={i} cx={px(p.x)} cy={py(p.y)} r={rad(p.n)} fill={p.color} fillOpacity="0.5" stroke={p.color} strokeWidth="1.2" style={{cursor:'pointer'}}
            onMouseMove={e=>showTip(e,`<div class='t'>Contrato ${p.label}</div><div class='kv'><span>${p.pos}</span><span>${usd(p.n)} USD</span></div><div class='kv'><span>Strike</span><span>${coNum(p.x,2)}</span></div><div class='kv'><span>Tasa fwd</span><span>${coNum(p.y,2)}</span></div>`)}
            onMouseLeave={hideTip}/>
        ))}
      </svg>}
    </div>
  );
}

// ---------- Heatmap ----------
function ellipsizeLabel(label, maxChars){
  const text=String(label||'').trim();
  if(text.length<=maxChars) return text;
  return text.slice(0,Math.max(1,maxChars-3))+'...';
}
function compactBankLabel(label, maxChars){
  const text=String(label||'').trim();
  const aliases={
    'BANCO SANTANDER':'SANTANDER',
    'BANCOLOMBIA S.A.':'BANCOLOMBIA',
    'BANCO DAVIVIENDA':'DAVIVIENDA',
    'BANCO DE COMERCI':'COMERCIO',
    'BANCO DE BOGOTA':'BOGOTA',
    'GOLDMAN SACHS GR':'GOLDMAN',
    'JP MORGAN SECURI':'JP MORGAN',
    'BNP PARIBAS PARI':'BNP PARIBAS',
    'CITIBANK COLOMBI':'CITIBANK',
    'BANCO DE OCCIDEN':'OCCIDENTE',
    'BANCO ITAU CORPB':'ITAU',
    'BANCO BILBAO VIZ':'BBVA'
  };
  const compact=aliases[text]||text.replace(/^BANCO\s+/i,'').replace(/\s+S\.A\.?$/i,'');
  return ellipsizeLabel(compact,maxChars);
}
function Heatmap({rows, cols, value, fmt=abbr, tipFmt=cop, unit='Valor', diverging=false, accent=C.purple, minCellW=58}){
  const [ref,W]=useMeasure();
  const colCount=Math.max(cols.length,1);
  const labelW=Math.min(150,Math.max(94,(W||0)*0.2));
  const naturalW=Math.ceil(labelW+minCellW*colCount+8);
  const chartW=Math.max(W||0,naturalW);
  const cellW=(chartW-labelW-8)/colCount;
  const rowH=38, headH=42;
  const rowLimit=Math.max(8,Math.floor((labelW-12)/6.2));
  const colLimit=Math.max(6,Math.floor((cellW-8)/6.1));
  const height=headH+rows.length*rowH+4;
  let vmax=0,vmin=0; rows.forEach(r=>cols.forEach(c=>{const v=value(r,c);if(v>vmax)vmax=v;if(v<vmin)vmin=v;}));
  const absMax=Math.max(Math.abs(vmax),Math.abs(vmin))||1;
  function color(v){
    if(v===0||v==null) return '#F4F6FB';
    if(diverging){ const t=Math.min(1,Math.abs(v)/absMax); const base=v>=0?[21,159,106]:[229,72,77];
      return `rgba(${base[0]},${base[1]},${base[2]},${0.12+t*0.78})`; }
    const t=Math.min(1,v/(vmax||1)); const b=[124,92,219];
    return `rgba(${b[0]},${b[1]},${b[2]},${0.08+t*0.82})`;
  }
  return (
    <div ref={ref} style={{width:'100%',maxWidth:'100%',minWidth:0,overflow:'hidden'}}>
      {W>0&&<div style={{width:'100%',maxWidth:'100%',minWidth:0,overflowX:'auto',overflowY:'hidden',paddingBottom:4,WebkitOverflowScrolling:'touch',overscrollBehaviorX:'contain'}}>
        <svg width={chartW} height={height} style={{display:'block',maxWidth:'none'}}>
          {cols.map((c,j)=>{
            const x=labelW+cellW*j+cellW/2;
            return <g key={j}>
              <title>{c}</title>
              <text x={x} y={headH-13} textAnchor="middle" fontSize="9.5" fontWeight="800" fill={C.ink2}>
                {compactBankLabel(c,colLimit)}</text>
            </g>;
          })}
          {rows.map((r,i)=>(
            <g key={i}>
              <text x={labelW-8} y={headH+rowH*i+rowH/2+4} textAnchor="end" fontSize="10.5" fontWeight="700" fill={C.ink}>{ellipsizeLabel(r,rowLimit)}</text>
              {cols.map((c,j)=>{const v=value(r,c);
                return <g key={j} style={{cursor:'pointer'}}
                  onMouseMove={e=>showTip(e,`<div class='t'>${r} · ${c}</div><div class='kv'><span>${unit}</span><span>${v?tipFmt(v):'0'}</span></div>`)}
                  onMouseLeave={hideTip}>
                  <rect x={labelW+cellW*j+2} y={headH+rowH*i+2} width={cellW-4} height={rowH-4} rx={6} fill={color(v)}/>
                  {cellW>=56&&v!==0&&Math.abs(v)>absMax*0.04&&<text x={labelW+cellW*j+cellW/2} y={headH+rowH*i+rowH/2+4} textAnchor="middle" fontSize="9.5" fontWeight="700"
                    fill={Math.abs(v)/absMax>0.5?'#fff':C.ink2}>{fmt(v)}</text>}
                </g>;})}
            </g>
          ))}
        </svg>
      </div>}
    </div>
  );
}

Object.assign(window,{BarChart,GroupedBars,Donut,HBars,Scatter,Heatmap,useMeasure});
