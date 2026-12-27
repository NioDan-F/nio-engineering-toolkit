import {useState} from 'react';
import {createRoot} from 'react-dom/client';
import {tools,defaults,formatNumber,type Tool,type Values} from './tools';
import './style.css';

const repo='https://github.com/NioDan-F/nio-engineering-toolkit';
type Snapshot={result:Record<string,number>|null;error:string};
function compute(tool:Tool,values:Values):Snapshot {
  try{return {result:tool.calculate(values),error:''};}
  catch(e){return {result:null,error:e instanceof Error?e.message:'Calculation failed.'};}
}

function App(){
  const [active,setActive]=useState(tools[0].id);
  const [values,setValues]=useState<Record<string,Values>>(()=>Object.fromEntries(tools.map(t=>[t.id,defaults(t)])));
  const [snapshots,setSnapshots]=useState<Record<string,Snapshot>>(()=>Object.fromEntries(tools.map(t=>[t.id,compute(t,defaults(t))])));
  const [copied,setCopied]=useState('');
  const tool=tools.find(t=>t.id===active)!;
  const data=values[active], snapshot=snapshots[active];
  const select=(id:string)=>{setActive(id);setCopied('');};
  const change=(key:string,value:string)=>{
    setValues(prev=>({...prev,[active]:{...prev[active],[key]:value}}));
    setSnapshots(prev=>({...prev,[active]:{result:null,error:''}}));setCopied('');
  };
  const calculate=()=>{setSnapshots(prev=>({...prev,[active]:compute(tool,data)}));setCopied('');};
  const reset=()=>{const v=defaults(tool);setValues(prev=>({...prev,[active]:v}));setSnapshots(prev=>({...prev,[active]:compute(tool,v)}));setCopied('');};
  const copy=async()=>{
    if(!snapshot.result)return;
    const text=[tool.name,...tool.fields.map(f=>f.label+': '+(f.options?.find(o=>o.value===data[f.key])?.label??data[f.key])+(f.unit?' '+f.unit:'')),...tool.results.map(r=>r.label+': '+formatNumber(snapshot.result![r.key])+' '+r.unit)].join('\n');
    try{await navigator.clipboard.writeText(text);setCopied('Copied');}
    catch{setCopied('Clipboard unavailable — select the results manually.');}
  };
  return <div className="shell">
    <aside className="sidebar">
      <a className="brand" href="./" aria-label="Nio Engineering Toolkit home"><span className="brandMark">N</span><span><strong>NIO</strong><small>Engineering Toolkit</small></span></a>
      <p className="navLabel">ELECTRICAL</p>
      <nav aria-label="Calculators">{tools.map(t=><button key={t.id} className={'navItem '+(t.id===active?'active':'')} aria-current={t.id===active?'page':undefined} onClick={()=>select(t.id)}><span className="navSymbol">{t.symbol}</span>{t.name}</button>)}</nav>
      <div className="sideBottom"><a href={repo} target="_blank" rel="noreferrer">View source on GitHub <span aria-hidden="true">↗</span></a><small>Web v0.2.0 · MIT License</small></div>
    </aside>
    <main className="main">
      <header className="topbar"><span>Calculators <span className="slash">/</span> {tool.name}</span><span className="local"><span/> Local calculations</span></header>
      <div className="content">
        <div className="pageHeading"><div><h1>{tool.name}</h1><p>{tool.description}</p></div><span className="toolGlyph" aria-hidden="true">{tool.symbol}</span></div>
        <div className="workspace">
          <section className="panel inputs"><h2>Inputs</h2><form onSubmit={e=>{e.preventDefault();calculate();}}>
            <div className="fields">{tool.fields.map(f=><label key={f.key} htmlFor={tool.id+'-'+f.key}><span>{f.label}</span><div className="control">{f.options?<select id={tool.id+'-'+f.key} value={data[f.key]} onChange={e=>change(f.key,e.target.value)}>{f.options.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select>:<><input id={tool.id+'-'+f.key} type="text" inputMode="decimal" value={data[f.key]} required onChange={e=>change(f.key,e.target.value)} autoComplete="off"/>{f.unit&&<span className="unit">{f.unit}</span>}</>}</div></label>)}</div>
            <div className="actions"><button className="primary" type="submit">Calculate <span aria-hidden="true">→</span></button><button className="secondary" type="button" onClick={reset}>Reset example</button></div>
            {snapshot.error&&<p className="error" role="alert">{snapshot.error}</p>}
          </form></section>
          <section className="panel output"><div className="sectionHead"><h2>Results</h2><button className="copy" disabled={!snapshot.result} onClick={copy}>{copied==='Copied'?'Copied ✓':'Copy results'}</button></div>
            <div className="resultGrid" aria-live="polite">{snapshot.result?tool.results.map(r=><div className="result" key={r.key}><span>{r.label}</span><strong>{formatNumber(snapshot.result![r.key])} <small>{r.unit}</small></strong></div>):<p className="empty">{snapshot.error?'No valid result.':'Inputs changed. Select Calculate.'}</p>}</div>
            {copied&&copied!=='Copied'&&<p role="status" className="muted">{copied}</p>}
          </section>
        </div>
        <section className="panel formula"><h2>Formula & assumptions</h2><code>{tool.formula}</code><p>{tool.assumptions}</p></section>
        <footer>Estimates only. Verify applicable standards, real equipment limits and installation conditions before engineering decisions.</footer>
      </div>
    </main>
  </div>;
}
createRoot(document.getElementById('root')!).render(<App/>);
