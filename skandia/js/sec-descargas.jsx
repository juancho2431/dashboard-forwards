// ===== sec-descargas.jsx =====
function ddmmyyyy(fv){ return fv.slice(6,8)+fv.slice(4,6)+fv.slice(0,4); }
const REG_HEAD=['Nominal','Tasa pactada o Strike','Fecha de vencimiento','VPN Derecho','VPN Obligacion','MTM forward','Numero del contrato','Finalidad'];
function regTextFields(r){ return [r.nom.toFixed(2), r.strike.toFixed(4), ddmmyyyy(r.fv), r.vd.toFixed(4), r.vo.toFixed(4), r.mtm.toFixed(4), String(r.c), String(r.fn)]; }
function txtLine(r){ return regTextFields(r).join(';'); }
function genTXT(rows=F){ return rows.map(txtLine).join('\n'); }
function genCSV(rows=F){
  const lines=[REG_HEAD.join(';')];
  rows.forEach(r=>lines.push(regTextFields(r).join(';')));
  return lines.join('\n');
}
function downloadXLSX(){
  const a=document.createElement('a');
  a.href='downloads/valoracion_forward_resultado.xlsx';
  a.download='valoracion_forward_resultado.xlsx';
  a.click();
}
function dl(content,name,mime){ const b=new Blob([content],{type:mime}); const a=document.createElement('a'); a.href=URL.createObjectURL(b); a.download=name; a.click(); }

function SecDescargas(){
  const txtPrev=F.slice(0,7).map(txtLine);
  const cards=[
    {ic:'XLSX',col:'#1f8a4c',title:'Descargar Excel procesado',name:'valoracion_forward_resultado.xlsx',
     desc:'Archivo con las 8 columnas solicitadas y formatos de decimales aplicados.',
     act:()=>downloadXLSX()},
    {ic:'TXT',col:'#506680',title:'Descargar archivo plano',name:'archivo_plano_forwards.txt',
     desc:'Archivo sin encabezados, separado por punto y coma, con la estructura solicitada.',
     act:()=>dl(genTXT(),'archivo_plano_forwards.txt','text/plain')},
    {ic:'CSV',col:'#2A6FDB',title:'Descargar CSV de valoración',name:'df_valoracion.csv',
     desc:'CSV con las mismas 8 columnas, mismos decimales y fecha DDMMAAAA.',
     act:()=>dl(genCSV(),'df_valoracion.csv','text/csv')},
    {ic:'CSV',col:'#7C5CDB',title:'Descargar CSV archivo plano',name:'archivo_plano_forwards.csv',
     desc:'Copia CSV del archivo plano para conciliacion o validacion externa.',
     act:()=>dl(genCSV(),'archivo_plano_forwards.csv','text/csv')},
  ];
  return (
    <div className="page">
      <div className="phead">
        <div><h2>Descargas</h2><div className="sub">Exporta los resultados de la valoración de forwards USD/COP.</div></div>
        <div className="upd"><span className="dot"></span><div><div className="lbl">Generado</div><div className="val">31/12/2024 23:59</div></div></div>
      </div>

      <div className="grid g-2" style={{marginBottom:22}}>
        {cards.map((c,i)=>(
          <div className="dl" key={i} onClick={c.act}>
            <div className="fic" style={{background:c.col}}>
              <FileGlyph color={c.col}/>
              <span style={{position:'relative',zIndex:1}}>{c.icon||c.ic}</span>
            </div>
            <div style={{flex:1,minWidth:0}}>
              <h4>{c.title}</h4>
              <div className="fname">{c.name}</div>
              <p>{c.desc}</p>
            </div>
            <div className="go">{Icons.download}</div>
          </div>
        ))}
      </div>

      <Card title="Vista previa · archivo plano" sub="Primeras filas de archivo_plano_forwards.txt"
            right={<button className="btn btn-ghost" onClick={()=>dl(genTXT(),'archivo_plano_forwards.txt','text/plain')}>{Icons.download}Descargar .txt</button>}>
        <div style={{marginTop:12,background:'#0d1b3d',borderRadius:12,padding:'14px 16px',overflowX:'auto'}}>
          <div style={{fontFamily:'var(--mono)',fontSize:12,lineHeight:1.85,color:'#cdd9f2',whiteSpace:'pre'}}>
            {txtPrev.map((l,i)=>(
              <div key={i}><span style={{color:'#5a6f9e',userSelect:'none',marginRight:14}}>{String(i+1).padStart(2,'0')}</span>{colorTxt(l)}</div>
            ))}
            <div style={{color:'#5a6f9e'}}>… {coNum(F.length-7)} líneas más</div>
          </div>
        </div>
        <div style={{display:'flex',gap:18,marginTop:16,flexWrap:'wrap',alignItems:'flex-start'}}>
          <div style={{flex:1,minWidth:280}}>
            <div style={{fontSize:11,fontWeight:700,color:'var(--ink-2)',textTransform:'uppercase',letterSpacing:'.04em',marginBottom:8}}>Estructura TXT</div>
            <div style={{display:'flex',flexWrap:'wrap',gap:6}}>
              {['Nominal','Strike','Fecha venc.','VPN Derecho','VPN Obligación','MTM','Contrato','Finalidad'].map((x,i)=>(
                <span key={i} className="tag tag-gray" style={{fontFamily:'var(--mono)',fontSize:10.5}}>{x}</span>
              ))}
            </div>
          </div>
          <div style={{background:'var(--blue-soft)',borderRadius:11,padding:'11px 14px',fontSize:12,color:'var(--blue-d)',fontWeight:600,maxWidth:340,lineHeight:1.5}}>
            <b>Finalidad:</b> 1 = Cobertura · 2 = Inversión. Campos separados por punto y coma <span className="mono">(;)</span>, sin encabezados.
          </div>
        </div>
      </Card>
    </div>
  );
}
function colorTxt(l){
  const parts=l.split(';'); const cols=['#7fd0a3','#9fc2ff','#f0c66b','#cdd9f2','#cdd9f2','#ff9a9a','#a9b6d6','#c8a6ff'];
  return parts.map((p,i)=>(<React.Fragment key={i}><span style={{color:cols[i]||'#cdd9f2'}}>{p}</span>{i<parts.length-1&&<span style={{color:'#46587f'}}>;</span>}</React.Fragment>));
}
function FileGlyph({color}){
  return <svg width="50" height="58" viewBox="0 0 50 58" style={{position:'absolute',inset:0}}>
    <path d="M8 4h22l12 12v34a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4z" fill="rgba(255,255,255,.13)"/>
    <path d="M30 4l12 12H34a4 4 0 0 1-4-4z" fill="rgba(255,255,255,.22)"/>
  </svg>;
}
window.SecDescargas = SecDescargas;
