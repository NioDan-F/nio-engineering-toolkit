import {useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {tools as baseTools,defaults,formatNumber,type Tool,type Values} from './tools';
import {convertUnit,parseNumber,unitFactors,type UnitKind} from './calculations';
import {tr,type Language} from './i18n';
import ModbusPanel from './ModbusPanel';
import './style.css';

const repo='https://github.com/NioDan-F/nio-engineering-toolkit';
const VERSION='0.7.0';
type Snapshot={result:Record<string,number>|null;error:string};
type Entry={id:string;date:string;toolId:string;values:Values;result:Record<string,number>};
type InstallEvent=Event&{prompt:()=>Promise<void>;userChoice:Promise<{outcome:string}>};
const HISTORY='nio.history.v1';
const kinds:UnitKind[]=['length','area','mass','pressure','power','energy','temperature','flow'];
const getUnits=(kind:UnitKind)=>kind==='temperature'?['°C','°F','K']:Object.keys(unitFactors[kind]??unitFactors.length);
const unitTool:Tool={id:'unit',category:'Utilities',name:'Unit converter',symbol:'⇄',description:'Convert between common engineering units.',formula:'SI conversion factors · °C / °F / K',assumptions:'Choose a category and two units.',
 fields:[{key:'kind',label:'Category',default:'length',options:kinds.map(k=>({label:k,value:k}))},{key:'x',label:'Value',default:'1000'},{key:'from',label:'From',default:'mm'},{key:'to',label:'To',default:'m'}],
 results:[{key:'value',label:'Converted value',unit:'m'}],calculate:v=>({value:convertUnit(v.kind as UnitKind,parseNumber(v.x),v.from,v.to)})};
const tools=[...baseTools,unitTool];
function toolFor(id:string,v:Values):Tool{
 const tool=tools.find(t=>t.id===id)!;
 if(id!=='unit')return tool;
 const options=getUnits(v.kind as UnitKind).map(x=>({label:x,value:x}));
 return {...tool,fields:tool.fields.map(f=>f.key==='from'||f.key==='to'?{...f,options}:f),results:[{key:'value',label:'Converted value',unit:v.to}]};
}
function compute(tool:Tool,values:Values):Snapshot {
 try{return {result:tool.calculate(values),error:''};}
 catch(e){return {result:null,error:e instanceof Error?e.message:'Calculation failed.'};}
}
function getStored(key:string){try{return localStorage.getItem(key);}catch{return null;}}
function store(key:string,value:string){try{localStorage.setItem(key,value);}catch{/* private browsing or quota */}}
function loadHistory():Entry[]{try{
 const data=JSON.parse(getStored(HISTORY)??'[]');
 if(!Array.isArray(data))return [];
 return data.filter((x:Entry)=>x&&typeof x.id==='string'&&typeof x.date==='string'&&Number.isFinite(Date.parse(x.date))&&tools.some(t=>t.id===x.toolId)&&x.values&&Object.values(x.values).every(v=>typeof v==='string')&&x.result&&Object.values(x.result).every(Number.isFinite)&&tools.find(t=>t.id===x.toolId)!.fields.every(f=>typeof x.values[f.key]==='string')&&tools.find(t=>t.id===x.toolId)!.results.every(r=>Number.isFinite(x.result[r.key]))).slice(0,100);
}catch{return [];}}
function downloadCsv(rows:string[][],filename:string){
 const content=rows.map(row=>row.map(s=>'"'+s.replace(/"/g,'""')+'"').join(',')).join('\r\n');
 const url=URL.createObjectURL(new Blob(['\ufeff',content],{type:'text/csv;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function rowsFor(entry:Entry,t:(s:string)=>string){
 const tool=toolFor(entry.toolId,entry.values);
 return [...tool.fields.map(f=>[t('Inputs'),t(f.label),t(f.options?.find(o=>o.value===entry.values[f.key])?.label??entry.values[f.key]),f.unit??'']),...tool.results.map(r=>[t('Results'),t(r.label),String(entry.result[r.key]),r.unit])];
}
function App(){
 const [lang,setLang]=useState<Language>(()=>getStored('nio.lang')==='en'?'en':'vi');
 const t=(s:string)=>tr(lang,s);
 const [active,setActive]=useState(tools[0].id);
 const [values,setValues]=useState<Record<string,Values>>(()=>Object.fromEntries(tools.map(t=>[t.id,defaults(t)])));
 const [snapshots,setSnapshots]=useState<Record<string,Snapshot>>(()=>Object.fromEntries(tools.map(t=>[t.id,compute(t,defaults(t))])));
 const [history,setHistory]=useState<Entry[]>(loadHistory);
 const [copied,setCopied]=useState('');
 const [install,setInstall]=useState<InstallEvent|null>(null);
 const [clearConfirm,setClearConfirm]=useState(false);
 const [notice,setNotice]=useState('');
 useEffect(()=>{document.documentElement.lang=lang;store('nio.lang',lang);},[lang]);
 useEffect(()=>{store(HISTORY,JSON.stringify(history));},[history]);
 useEffect(()=>{const handler=(e:Event)=>{e.preventDefault();setInstall(e as InstallEvent);};const done=()=>setInstall(null);window.addEventListener('beforeinstallprompt',handler);window.addEventListener('appinstalled',done);return()=>{window.removeEventListener('beforeinstallprompt',handler);window.removeEventListener('appinstalled',done);};},[]);
 const data=values[active], snapshot=snapshots[active];
 const tool=data?toolFor(active,data):null;
 const select=(id:string)=>{setActive(id);setCopied('');setClearConfirm(false);setNotice('');window.scrollTo({top:0});};
 const change=(key:string,value:string)=>{
  setValues(prev=>{const next={...prev[active],[key]:value};if(active==='unit'&&key==='kind'){const list=getUnits(value as UnitKind);next.from=list[0];next.to=list[1]??list[0];}return {...prev,[active]:next};});
  setSnapshots(prev=>({...prev,[active]:{result:null,error:''}}));setCopied('');setNotice('');
 };
 const calculate=()=>{if(!tool)return;const s=compute(tool,data);setSnapshots(prev=>({...prev,[active]:s}));setCopied('');
  if(s.result){const entry={id:crypto.randomUUID(),date:new Date().toISOString(),toolId:active,values:{...data},result:s.result};setHistory(h=>[entry,...h].slice(0,100));setNotice(lang==='vi'?'Đã lưu vào lịch sử.':'Saved to history.');}else setNotice('');
 };
 const reset=()=>{if(!tool)return;const v=defaults(tools.find(t=>t.id===active)!);setValues(prev=>({...prev,[active]:v}));setSnapshots(prev=>({...prev,[active]:compute(toolFor(active,v),v)}));setCopied('');setNotice('');};
 const currentEntry=():Entry|null=>tool&&snapshot?.result?{id:'current',date:new Date().toISOString(),toolId:active,values:data,result:snapshot.result}:null;
 const copy=async()=>{const e=currentEntry();if(!e)return;const text=[t(tool!.name),...rowsFor(e,t).map(r=>r[1]+': '+r[2]+' '+r[3])].join('\n');try{await navigator.clipboard.writeText(text);setCopied('Copied');}catch{setCopied('Clipboard unavailable — select the results manually.');}};
 const exportOne=()=>{const e=currentEntry();if(e)downloadCsv([[t('Tool'),t(tool!.name)],[t('Date'),new Date(e.date).toLocaleString(lang==='vi'?'vi-VN':'en-US')],[t('Section'),t('Parameter'),t('Value'),t('Unit')],...rowsFor(e,t)],'nio-'+active+'.csv');};
 const exportHistory=()=>downloadCsv([[t('Date'),t('Tool'),t('Section'),t('Parameter'),t('Value'),t('Unit')],...history.flatMap(e=>rowsFor(e,t).map(r=>[e.date,t(toolFor(e.toolId,e.values).name),...r]))],'nio-history.csv');
 const restore=(e:Entry)=>{setValues(prev=>({...prev,[e.toolId]:e.values}));setSnapshots(prev=>({...prev,[e.toolId]:compute(toolFor(e.toolId,e.values),e.values)}));select(e.toolId);};
 const categories=['Electrical','Energy & lighting','Mechanical','Utilities'];
 const nav=(id:string,name:string,symbol:string)=><button key={id} className={'navItem '+(id===active?'active':'')} aria-current={id===active?'page':undefined} onClick={()=>select(id)}><span className="navSymbol">{symbol}</span>{t(name)}</button>;
 const title=tool?t(tool.name):t(active==='history'?'History':'Modbus diagnostic');
 const installApp=async()=>{if(install){await install.prompt();await install.userChoice;setInstall(null);}};
 return <div className="shell">
 <aside className="sidebar">
  <button className="brand" onClick={()=>select('ohm')} aria-label="Nio Engineering Toolkit home"><span className="brandMark">N</span><span><strong>NIO</strong><small>Engineering Toolkit</small></span></button>
  <select className="mobileNav" aria-label={t('Calculators')} value={active} onChange={e=>select(e.target.value)}>{categories.map(cat=><optgroup key={cat} label={t(cat)}>{tools.filter(x=>(x.category??'Electrical')===cat).map(x=><option key={x.id} value={x.id}>{t(x.name)}</option>)}{cat==='Utilities'&&<><option value="history">{t('History')}</option><option value="modbus">{t('Modbus diagnostic')}</option></>}</optgroup>)}</select>
  <nav aria-label={t('Calculators')}>{categories.map(cat=><div className="navGroup" key={cat}><p className="navLabel">{t(cat)}</p>{tools.filter(x=>(x.category??'Electrical')===cat).map(x=>nav(x.id,x.name,x.symbol))}{cat==='Utilities'&&<>{nav('history','History','◷')}{nav('modbus','Modbus diagnostic','▤')}</>}</div>)}</nav>
  <div className="sideBottom">{install&&<button className="secondary" onClick={installApp}>{t('Install app')}</button>}<a href={repo} target="_blank" rel="noreferrer">{t('View source on GitHub')} ↗</a><small>Web v{VERSION} · MIT License</small></div>
 </aside>
 <main className="main">
  <header className="topbar"><span>{t('Calculators')} <span className="slash">/</span> {title}</span><div className="topActions">{install&&<button className="copy mobileInstall" onClick={installApp}>{t('Install app')}</button>}<span className="local"><span/> {t('Local calculations')}</span><div className="language" aria-label={t('Language')}><button className={lang==='vi'?'selected':''} onClick={()=>setLang('vi')} aria-pressed={lang==='vi'}>VI</button><button className={lang==='en'?'selected':''} onClick={()=>setLang('en')} aria-pressed={lang==='en'}>EN</button></div></div></header>
  <div className="content">
  {active==='modbus'?<ModbusPanel lang={lang}/>:active==='history'?<>
    <div className="pageHeading"><div><h1>{t('History')}</h1><p>{t('Local history is stored on this device only.')}</p></div><span className="toolGlyph">◷</span></div>
    <section className="panel"><div className="sectionHead"><h2>{t('Last 100 calculations')} ({history.length})</h2><div className="reportActions"><button className="secondary" disabled={!history.length} onClick={exportHistory}>{t('Export CSV')}</button><button className="secondary" disabled={!history.length} onClick={()=>window.print()}>{t('Print / PDF')}</button><button className="secondary" disabled={!history.length} onClick={()=>setClearConfirm(true)}>{t('Clear history')}</button></div></div>
    {clearConfirm&&<div className="confirm"><span>{t('Clear all saved calculations?')}</span><button className="secondary" onClick={()=>{setHistory([]);setClearConfirm(false);}}>{lang==='vi'?'Xóa':'Clear'}</button><button className="secondary" onClick={()=>setClearConfirm(false)}>{lang==='vi'?'Hủy':'Cancel'}</button></div>}
    {history.length?<div className="tableWrap"><table><thead><tr><th>{t('Date')}</th><th>{t('Tool')}</th><th>{t('Summary')}</th><th/></tr></thead><tbody>{history.map(e=>{const item=toolFor(e.toolId,e.values),r=item.results[0];return <tr key={e.id}><td>{new Date(e.date).toLocaleString(lang==='vi'?'vi-VN':'en-US')}</td><td>{t(item.name)}</td><td>{t(r.label)}: {formatNumber(e.result[r.key])} {r.unit}</td><td><button className="secondary" onClick={()=>restore(e)}>{t('Restore')}</button></td></tr>;})}</tbody></table></div>:<p className="empty">{t('No saved calculations.')}</p>}</section>
  </>:tool&&snapshot?<>
    <div className="pageHeading"><div><h1>{t(tool.name)}</h1><p>{t(tool.description)}</p></div><span className="toolGlyph" aria-hidden="true">{tool.symbol}</span></div>
    <div className="workspace">
    <section className="panel inputs"><h2>{t('Inputs')}</h2><form onSubmit={e=>{e.preventDefault();calculate();}}>
    <div className="fields">{tool.fields.map(f=><label key={f.key} htmlFor={tool.id+'-'+f.key}><span>{t(f.label)}</span><div className="control">{f.options?<select id={tool.id+'-'+f.key} value={data[f.key]} onChange={e=>change(f.key,e.target.value)}>{f.options.map(o=><option key={o.value} value={o.value}>{t(o.label)}</option>)}</select>:<><input id={tool.id+'-'+f.key} type="text" inputMode="decimal" value={data[f.key]} required onChange={e=>change(f.key,e.target.value)} autoComplete="off"/>{f.unit&&<span className="unit">{f.unit}</span>}</>}</div></label>)}</div>
    <div className="actions"><button className="primary" type="submit">{t('Calculate')} <span aria-hidden="true">→</span></button><button className="secondary" type="button" onClick={reset}>{t('Reset example')}</button></div>
    {snapshot.error&&<p className="error" role="alert">{t(snapshot.error)}</p>}{notice&&<p className="muted" role="status">{notice}</p>}
    </form></section>
    <section className="panel output"><div className="sectionHead"><h2>{t('Results')}</h2><button className="copy" disabled={!snapshot.result} onClick={copy}>{copied==='Copied'?t('Copied')+' ✓':t('Copy results')}</button></div>
    <div className="resultGrid" aria-live="polite">{snapshot.result?tool.results.map(r=><div className="result" key={r.key}><span>{t(r.label)}</span><strong>{formatNumber(snapshot.result![r.key])} <small>{r.unit}</small></strong></div>):<p className="empty">{t(snapshot.error?'No valid result.':'Inputs changed. Select Calculate.')}</p>}</div>
    <div className="actions reportActions"><button className="secondary" disabled={!snapshot.result} onClick={exportOne}>{t('Export CSV')}</button><button className="secondary" disabled={!snapshot.result} onClick={()=>window.print()}>{t('Print / PDF')}</button></div>
    {copied&&copied!=='Copied'&&<p role="status" className="muted">{t(copied)}</p>}</section>
    </div><section className="panel formula"><h2>{t('Formula & assumptions')}</h2><code>{tool.formula}</code><p>{t(tool.assumptions)}</p></section>
  </>:null}
  <footer>{t('Estimates only. Verify applicable standards, real equipment limits and installation conditions before engineering decisions.')}</footer>
  </div>
 </main>
 </div>;
}
createRoot(document.getElementById('root')!).render(<App/>);
if(import.meta.env.PROD&&'serviceWorker' in navigator){window.addEventListener('load',()=>{navigator.serviceWorker.register('./sw.js').catch(()=>{/* offline installation optional */});});}
