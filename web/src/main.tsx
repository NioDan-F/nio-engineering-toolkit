import {useEffect,useState,useRef} from 'react';
import {createRoot} from 'react-dom/client';
import {tools as baseTools,defaults,formatNumber,type Tool,type Values} from './tools';
import {convertUnit,parseNumber,unitFactors,type UnitKind} from './calculations';
import {tr,type Language} from './i18n';
import {extendedTools} from './extended';
import LabPanel,{labs} from './LabPanels';
import ProjectPanel from './ProjectPanel';
import {validateProjects,type Project,type Entry} from './projects';
import ModbusPanel from './ModbusPanel';
import Visual from './Visual';
import StudioPanel from './StudioPanels';
import RangeField from './RangeField';
import {downloadXlsx} from './xlsx';
import './style.css';
import './workspace.css';
import './lab.css';
import './studio.css';

const repo='https://github.com/NioDan-F/nio-engineering-toolkit';
const VERSION='0.22.0';
type Snapshot={result:Record<string,number>|null;error:string};
type InstallEvent=Event&{prompt:()=>Promise<void>;userChoice:Promise<{outcome:string}>};
const HISTORY='nio.history.v1';
const kinds:UnitKind[]=['length','area','mass','pressure','power','energy','temperature','flow'];
const getUnits=(kind:UnitKind)=>kind==='temperature'?['°C','°F','K']:Object.keys(unitFactors[kind]??unitFactors.length);
const unitTool:Tool={id:'unit',category:'Utilities',name:'Unit converter',symbol:'⇄',description:'Convert between common engineering units.',formula:'SI conversion factors · °C / °F / K',assumptions:'Choose a category and two units.',
 fields:[{key:'kind',label:'Category',default:'length',options:kinds.map(k=>({label:k,value:k}))},{key:'x',label:'Value',default:'1000'},{key:'from',label:'From',default:'mm'},{key:'to',label:'To',default:'m'}],
 results:[{key:'value',label:'Converted value',unit:'m'}],calculate:v=>({value:convertUnit(v.kind as UnitKind,parseNumber(v.x),v.from,v.to)})};
const tools=[...baseTools,...extendedTools,unitTool];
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
function validEntry(value:unknown):value is Entry{
 const x=value as Entry;
 const shape=!!(x&&typeof x.id==='string'&&typeof x.date==='string'&&Number.isFinite(Date.parse(x.date))&&tools.some(t=>t.id===x.toolId)&&x.values&&Object.values(x.values).every(v=>typeof v==='string'&&v.length<=200)&&x.result&&Object.values(x.result).every(Number.isFinite)&&tools.find(t=>t.id===x.toolId)!.fields.every(f=>typeof x.values[f.key]==='string')&&tools.find(t=>t.id===x.toolId)!.results.every(r=>Number.isFinite(x.result[r.key])));
 if(!shape)return false;
 try{const result=toolFor(x.toolId,x.values).calculate(x.values);return Object.entries(result).every(([k,v])=>Math.abs(v-x.result[k])<=1e-8*Math.max(1,Math.abs(v)));}catch{return false;}
}
function loadHistory():Entry[]{try{const data=JSON.parse(getStored(HISTORY)??'[]');return Array.isArray(data)?data.filter(validEntry).slice(0,100):[];}catch{return [];}}
function loadProjects():Project[]{try{return validateProjects(JSON.parse(getStored('nio.projects.v1')??'[]'),validEntry);}catch{return [];}}
function downloadCsv(rows:string[][],filename:string){
 const content=rows.map(row=>row.map(s=>'"'+(/^[=+@-]/.test(s.trim())&&!/^[-+]?\d+(?:\.\d+)?(?:e[-+]?\d+)?$/i.test(s.trim())?"'"+s:s).replace(/"/g,'""')+'"').join(',')).join('\r\n');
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
 const [active,setActive]=useState('dashboard');
 const [theme,setTheme]=useState(()=>['light','dark','system'].includes(getStored('nio.theme')??'')?getStored('nio.theme')!:'system');
 const [collapsed,setCollapsed]=useState(()=>getStored('nio.sidebar')==='collapsed');
 const [favorites,setFavorites]=useState<string[]>(()=>{try{const x=JSON.parse(getStored('nio.favorites')??'[]');return Array.isArray(x)?[...new Set(x.filter((id:string)=>tools.some(t=>t.id===id)))]:[];}catch{return [];}});
 const [query,setQuery]=useState('');
 const [searchOpen,setSearchOpen]=useState(false);
 const searchDialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{store('nio.theme',theme);const media=window.matchMedia('(prefers-color-scheme: dark)');const apply=()=>{document.documentElement.dataset.theme=theme==='system'?(media.matches?'dark':'light'):theme;};apply();media.addEventListener('change',apply);return()=>media.removeEventListener('change',apply);},[theme]);
 useEffect(()=>{store('nio.sidebar',collapsed?'collapsed':'expanded');},[collapsed]);
 useEffect(()=>{store('nio.favorites',JSON.stringify(favorites));},[favorites]);
 useEffect(()=>{const key=(e:KeyboardEvent)=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();setSearchOpen(x=>!x);}};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);},[]);
 useEffect(()=>{const d=searchDialog.current;if(!d)return;if(searchOpen&&!d.open){d.showModal();}else if(!searchOpen&&d.open)d.close();},[searchOpen]);
 const toggleFavorite=(id:string)=>setFavorites(prev=>prev.includes(id)?prev.filter(x=>x!==id):[...prev,id]);

 const [values,setValues]=useState<Record<string,Values>>(()=>Object.fromEntries(tools.map(t=>[t.id,defaults(t)])));
 const [snapshots,setSnapshots]=useState<Record<string,Snapshot>>(()=>Object.fromEntries(tools.map(t=>[t.id,compute(t,defaults(t))])));
 const [history,setHistory]=useState<Entry[]>(loadHistory);
 const [projects,setProjects]=useState<Project[]>(loadProjects);
 const [projectStorageError,setProjectStorageError]=useState(false);
 useEffect(()=>{try{localStorage.setItem('nio.projects.v1',JSON.stringify(projects));setProjectStorageError(false);}catch{setProjectStorageError(true);}},[projects]);
 const [copied,setCopied]=useState('');
 const [install,setInstall]=useState<InstallEvent|null>(null);
 const [clearConfirm,setClearConfirm]=useState(false);
 const [notice,setNotice]=useState('');
 useEffect(()=>{document.documentElement.lang=lang;store('nio.lang',lang);},[lang]);
 useEffect(()=>{store(HISTORY,JSON.stringify(history));},[history]);
 useEffect(()=>{const handler=(e:Event)=>{e.preventDefault();setInstall(e as InstallEvent);};const done=()=>setInstall(null);window.addEventListener('beforeinstallprompt',handler);window.addEventListener('appinstalled',done);return()=>{window.removeEventListener('beforeinstallprompt',handler);window.removeEventListener('appinstalled',done);};},[]);
 const data=values[active], snapshot=snapshots[active];
 const tool=data?toolFor(active,data):null;
 const select=(id:string)=>{setSearchOpen(false);setQuery('');setActive(id);setCopied('');setClearConfirm(false);setNotice('');window.scrollTo({top:0});};
 const change=(key:string,value:string)=>{
  const next={...data,[key]:value};if(active==='unit'&&key==='kind'){const list=getUnits(value as UnitKind);next.from=list[0];next.to=list[1]??list[0];}
  setValues(prev=>({...prev,[active]:next}));setSnapshots(prev=>({...prev,[active]:compute(toolFor(active,next),next)}));setCopied('');setNotice('');
 };
 const calculate=()=>{if(!tool)return;const s=compute(tool,data);setSnapshots(prev=>({...prev,[active]:s}));setCopied('');
  if(s.result){const entry={id:crypto.randomUUID(),date:new Date().toISOString(),toolId:active,values:{...data},result:s.result};setHistory(h=>[entry,...h].slice(0,100));setNotice(lang==='vi'?'Đã lưu vào lịch sử.':'Saved to history.');}else setNotice('');
 };
 const reset=()=>{if(!tool)return;const v=defaults(tools.find(t=>t.id===active)!);setValues(prev=>({...prev,[active]:v}));setSnapshots(prev=>({...prev,[active]:compute(toolFor(active,v),v)}));setCopied('');setNotice('');};
 const currentEntry=():Entry|null=>tool&&snapshot?.result?{id:'current',date:new Date().toISOString(),toolId:active,values:data,result:snapshot.result}:null;
 const copy=async()=>{const e=currentEntry();if(!e)return;const text=[t(tool!.name),...rowsFor(e,t).map(r=>r[1]+': '+r[2]+' '+r[3])].join('\n');try{await navigator.clipboard.writeText(text);setCopied('Copied');}catch{setCopied('Clipboard unavailable — select the results manually.');}};
 const exportOne=()=>{const e=currentEntry();if(e)downloadCsv([[t('Tool'),t(tool!.name)],[t('Date'),new Date(e.date).toLocaleString(lang==='vi'?'vi-VN':'en-US')],[t('Section'),t('Parameter'),t('Value'),t('Unit')],...rowsFor(e,t)],'nio-'+active+'.csv');};
 const exportExcel=()=>{const e=currentEntry();if(e)downloadXlsx([[t('Tool'),t(tool!.name)],[t('Date'),new Date(e.date).toLocaleString(lang==='vi'?'vi-VN':'en-US')],[t('Section'),t('Parameter'),t('Value'),t('Unit')],...rowsFor(e,t)],'nio-'+active+'.xlsx');};
 const exportHistory=()=>downloadCsv([[t('Date'),t('Tool'),t('Section'),t('Parameter'),t('Value'),t('Unit')],...history.flatMap(e=>rowsFor(e,t).map(r=>[e.date,t(toolFor(e.toolId,e.values).name),...r]))],'nio-history.csv');
 const restore=(e:Entry)=>{setValues(prev=>({...prev,[e.toolId]:e.values}));setSnapshots(prev=>({...prev,[e.toolId]:compute(toolFor(e.toolId,e.values),e.values)}));select(e.toolId);};
 const categories=['Electrical','Electronics','Energy & lighting','Mechanical','Vibration','Utilities'];
 const labName=(id:string)=>{const m=labs.find(x=>x.id===id);return m?(lang==='vi'?m.vi:m.name):'';};
 const [catalogFilter,setCatalogFilter]=useState('');
 const [expanded,setExpanded]=useState<string[]>(['Electrical']);
 const toggleCategory=(cat:string)=>setExpanded(x=>x.includes(cat)?x.filter(y=>y!==cat):[...x,cat]);
 const nav=(id:string,name:string,symbol:string)=><button key={id} className={'navItem '+(id===active?'active':'')} title={t(name)} aria-label={t(name)} aria-current={id===active?'page':undefined} onClick={()=>select(id)}><span className="navSymbol">{symbol}</span><span className="navText">{t(name)}</span></button>;
 const title=tool?t(tool.name):labName(active)||t(active==='dashboard'?'Overview':active==='history'?'History':'Modbus diagnostic');
 const normalize=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase();
 const matches=(item:{name:string;description:string})=>normalize([item.name,tr('vi',item.name),item.description,tr('vi',item.description)].join(' ')).includes(normalize(query.trim()));
 const searchItems=[...tools,...labs.map(m=>({...m,name:lang==='vi'?m.vi:m.name,description:m.name+' '+m.vi+' · '+m.description+' · '+m.descVi})),{id:'history',name:'History',description:'Recent calculations',symbol:'◷'},{id:'modbus',name:'Modbus diagnostic',description:'RTU/TCP',symbol:'▤'}].filter(matches);
 const toolCard=(item:Tool)=><article className="toolCard" key={item.id}><button className="toolOpen" onClick={()=>select(item.id)}><span className="cardSymbol">{item.symbol}</span><strong>{t(item.name)}</strong><p>{t(item.description)}</p><span className="openArrow" aria-hidden="true">↗</span></button><button className={'star '+(favorites.includes(item.id)?'starred':'')} aria-label={t(favorites.includes(item.id)?'Remove from favorites':'Add to favorites')+' — '+t(item.name)} aria-pressed={favorites.includes(item.id)} onClick={()=>toggleFavorite(item.id)}>{favorites.includes(item.id)?'★':'☆'}</button></article>;

 const installApp=async()=>{if(install){await install.prompt();await install.userChoice;setInstall(null);}};
 return <div className={'shell '+(collapsed?'collapsed':'')}>
 <aside className="sidebar">
  <button className="brand" onClick={()=>select('dashboard')} aria-label="Nio Engineering Toolkit home"><span className="brandMark">N</span><span className="brandText"><strong>NIO</strong><small>Engineering Toolkit</small></span></button>
  <button className="collapseButton" onClick={()=>setCollapsed(!collapsed)} aria-label={t(collapsed?'Expand sidebar':'Collapse sidebar')} title={t(collapsed?'Expand sidebar':'Collapse sidebar')}>{collapsed?'»':'«'} <span>{t('Collapse sidebar')}</span></button>
  <select className="mobileNav"  aria-label={t('Calculators')} value={active} onChange={e=>select(e.target.value)}><option value="dashboard">{t('Overview')}</option><optgroup label={lang==='vi'?'Module nâng cao':'Advanced modules'}>{labs.map(m=><option key={m.id} value={m.id}>{labName(m.id)}</option>)}</optgroup>{categories.map(cat=><optgroup key={cat} label={t(cat)}>{tools.filter(x=>(x.category??'Electrical')===cat).map(x=><option key={x.id} value={x.id}>{t(x.name)}</option>)}{cat==='Utilities'&&<><option value="history">{t('History')}</option><option value="modbus">{t('Modbus diagnostic')}</option></>}</optgroup>)}</select>
  <nav aria-label={t('Calculators')}>{nav('dashboard','Overview','▦')}{favorites.length>0&&<div className="navGroup"><p className="navLabel">{t('Favorites')}</p>{tools.filter(x=>favorites.includes(x.id)).map(x=>nav(x.id,x.name,x.symbol))}</div>}<div className="navGroup"><p className="navLabel">{lang==='vi'?'Module nâng cao':'Advanced modules'}</p>{labs.map(m=>nav(m.id,labName(m.id),m.symbol))}</div>{categories.map(cat=><div className="navGroup" key={cat}><button className="categoryToggle" onClick={()=>{if(collapsed)setCollapsed(false);toggleCategory(cat)}} aria-expanded={expanded.includes(cat)} title={t(cat)}><span>{t(cat)}</span><span>{expanded.includes(cat)?'−':'+'}</span></button>{(expanded.includes(cat)||tools.some(x=>x.id===active&&(x.category??'Electrical')===cat))&&tools.filter(x=>(x.category??'Electrical')===cat).map(x=>nav(x.id,x.name,x.symbol))}{cat==='Utilities'&&<>{nav('history','History','◷')}{nav('modbus','Modbus diagnostic','▤')}</>}</div>)}</nav>
  <div className="sideBottom">{install&&<button className="secondary" onClick={installApp}>{t('Install app')}</button>}<a href={repo} target="_blank" rel="noreferrer">{t('View source on GitHub')} ↗</a><small>Web v{VERSION} · MIT License</small></div>
 </aside>
 <main className="main">
  <header className="topbar"><span className="breadcrumb">{t('Workspace')} <span className="slash">/</span> {title}</span><div className="topActions"><button className="searchButton" onClick={()=>setSearchOpen(true)}><span aria-hidden="true">⌕</span><span className="searchLabel">{t('Search tools')}</span><kbd>Ctrl K</kbd></button><select className="themeSelect" aria-label={t('Theme')} value={theme} onChange={e=>setTheme(e.target.value)}><option value="system">{t('System theme')}</option><option value="dark">{t('Dark')}</option><option value="light">{t('Light')}</option></select>{install&&<button className="copy mobileInstall" onClick={installApp}>{t('Install app')}</button>}<span className="local"><span/> {t('Local calculations')}</span><div className="language" aria-label={t('Language')}><button className={lang==='vi'?'selected':''} onClick={()=>setLang('vi')} aria-pressed={lang==='vi'}>VI</button><button className={lang==='en'?'selected':''} onClick={()=>setLang('en')} aria-pressed={lang==='en'}>EN</button></div></div></header>
  <dialog ref={searchDialog} className="searchDialog" onCancel={()=>setSearchOpen(false)} onClose={()=>{setSearchOpen(false);setQuery('');}}><div className="searchHead"><input autoFocus onKeyDown={e=>{if(e.key==='Enter'&&searchItems.length){e.preventDefault();select(searchItems[0].id);}}} aria-label={t('Search tools')} value={query} onChange={e=>setQuery(e.target.value)} placeholder={t('Find a calculator…')}/><button className="secondary" onClick={()=>setSearchOpen(false)}>{t('Close')}</button></div><div className="searchResults">{searchItems.length?searchItems.map(item=><button key={item.id} onClick={()=>select(item.id)}><span className="cardSymbol">{item.symbol}</span><span><strong>{t(item.name)}</strong><small>{t(item.description)}</small></span><span>↗</span></button>):<p className="empty">{t('No matching tools.')}</p>}</div></dialog>
  <div className="content">
  {active==='dashboard'?<>
   <section className="hero"><div className="heroContent"><div className="heroVersion">NIO / v{VERSION}</div><h1>{t('Engineering workspace')}</h1><p>{t('Choose a tool to start calculating, or continue a previous calculation.')}</p><button className="primary" onClick={()=>setSearchOpen(true)}>{t('Search tools')} <span>→</span></button></div><div className="heroArt" aria-hidden="true"><i/><i/><i/><i/><span>Ω</span></div></section>
   <div className="stats">{[[tools.length+1+labs.length,'Tools available'],[history.length,'Saved calculations'],[favorites.length,'Pinned tools']].map(([number,label])=><div className="stat" key={label}><strong>{number}</strong><span>{t(String(label))}</span></div>)}</div>
   <div className="dashSection"><h2>{t('Favorites')}</h2>{favorites.length?<div className="toolGrid">{tools.filter(item=>favorites.includes(item.id)).map(toolCard)}</div>:<p className="emptyPanel">{t('No favorites yet. Star any calculator.')}</p>}</div>
   {history.length>0&&<section className="recent panel"><div className="sectionHead"><h2>{t('Recent calculations')}</h2><button className="copy" onClick={()=>select('history')}>{t('Open history')} ↗</button></div>{history.slice(0,3).map(e=><button className="recentRow" key={e.id} onClick={()=>restore(e)}><span>{t(toolFor(e.toolId,e.values).name)}</span><small>{new Date(e.date).toLocaleString(lang==='vi'?'vi-VN':'en-US')}</small><span>→</span></button>)}</section>}
   <section className="dashSection"><h2>{lang==='vi'?'Module nâng cao':'Advanced modules'}</h2><div className="toolGrid labGrid">{labs.map(m=><article className="toolCard labCard" key={m.id}><button className="toolOpen" onClick={()=>select(m.id)}><span className="cardSymbol">{m.symbol}</span><strong>{labName(m.id)}</strong><p>{lang==='vi'?m.descVi:m.description}</p><span className="openArrow">↗</span></button></article>)}</div></section><div className="sectionHead"><h2 className="catalogTitle">{t('All tools')}</h2><div className="control catalogFilter"><input aria-label={t('Search tools')} placeholder={t('Find a calculator…')} value={catalogFilter} onChange={e=>setCatalogFilter(e.target.value)}/></div></div>{categories.filter(cat=>!catalogFilter||tools.some(x=>(x.category??'Electrical')===cat&&normalize(x.name+' '+tr('vi',x.name)).includes(normalize(catalogFilter)))).map(cat=><section className="dashSection" key={cat}><h3>{t(cat)}</h3><div className="toolGrid">{tools.filter(item=>(item.category??'Electrical')===cat&&normalize(item.name+' '+tr('vi',item.name)).includes(normalize(catalogFilter))).map(toolCard)}{cat==='Utilities'&&<article className="toolCard"><button className="toolOpen" onClick={()=>select('modbus')}><span className="cardSymbol">▤</span><strong>{t('Modbus diagnostic')}</strong><p>RTU / TCP · FC03 / FC04</p><span className="openArrow">↗</span></button></article>}</div></section>)}
  </>:active==='projects'?<ProjectPanel storageError={projectStorageError} lang={lang} projects={projects} setProjects={setProjects} history={history} validEntry={validEntry} nameFor={e=>t(toolFor(e.toolId,e.values).name)} rowsFor={e=>rowsFor(e,t)} restore={restore} downloadCsv={downloadCsv}/>:['circuit-lab','lighting-lab','solar-lab'].includes(active)?<StudioPanel key={active} id={active} lang={lang}/>:labs.some(m=>m.id===active)?<LabPanel key={active} id={active} lang={lang}/>:active==='modbus'?<ModbusPanel lang={lang}/>:active==='history'?<>
    <div className="pageHeading"><div><h1>{t('History')}</h1><p>{t('Local history is stored on this device only.')}</p></div><span className="toolGlyph">◷</span></div>
    <section className="panel"><div className="sectionHead"><h2>{t('Last 100 calculations')} ({history.length})</h2><div className="reportActions"><button className="secondary" disabled={!history.length} onClick={exportHistory}>{t('Export CSV')}</button><button className="secondary" disabled={!history.length} onClick={()=>window.print()}>{t('Print / PDF')}</button><button className="secondary" disabled={!history.length} onClick={()=>setClearConfirm(true)}>{t('Clear history')}</button></div></div>
    {clearConfirm&&<div className="confirm"><span>{t('Clear all saved calculations?')}</span><button className="secondary" onClick={()=>{setHistory([]);setClearConfirm(false);}}>{lang==='vi'?'Xóa':'Clear'}</button><button className="secondary" onClick={()=>setClearConfirm(false)}>{lang==='vi'?'Hủy':'Cancel'}</button></div>}
    {history.length?<div className="tableWrap"><table><thead><tr><th>{t('Date')}</th><th>{t('Tool')}</th><th>{t('Summary')}</th><th/></tr></thead><tbody>{history.map(e=>{const item=toolFor(e.toolId,e.values),r=item.results[0];return <tr key={e.id}><td>{new Date(e.date).toLocaleString(lang==='vi'?'vi-VN':'en-US')}</td><td>{t(item.name)}</td><td>{t(r.label)}: {formatNumber(e.result[r.key])} {r.unit}</td><td><button className="secondary" onClick={()=>restore(e)}>{t('Restore')}</button></td></tr>;})}</tbody></table></div>:<p className="empty">{t('No saved calculations.')}</p>}</section>
  </>:tool&&snapshot?<>
    <div className="pageHeading"><div><h1>{t(tool.name)}</h1><p>{t(tool.description)}</p></div><button className={'favoriteHeading '+(favorites.includes(tool.id)?'starred':'')} aria-pressed={favorites.includes(tool.id)} onClick={()=>toggleFavorite(tool.id)} title={t(favorites.includes(tool.id)?'Remove from favorites':'Add to favorites')} aria-label={t(favorites.includes(tool.id)?'Remove from favorites':'Add to favorites')}>{favorites.includes(tool.id)?'★':'☆'}</button><span className="toolGlyph" aria-hidden="true">{tool.symbol}</span></div>
    <div className="workspace">
    <section className="panel inputs"><h2>{t('Inputs')}</h2><form onSubmit={e=>{e.preventDefault();calculate();}}>
    <div className="fields">{tool.fields.map(f=><label key={f.key} htmlFor={tool.id+'-'+f.key}><span>{t(f.label)}</span><div className="control">{f.options?<select id={tool.id+'-'+f.key} value={data[f.key]} onChange={e=>change(f.key,e.target.value)}>{f.options.map(o=><option key={o.value} value={o.value}>{t(o.label)}</option>)}</select>:<><input id={tool.id+'-'+f.key} type="text" inputMode="decimal" value={data[f.key]} required onChange={e=>change(f.key,e.target.value)} autoComplete="off"/>{f.unit&&<span className="unit">{f.unit}</span>}</>}</div>{!f.options&&<RangeField value={data[f.key]} initial={f.default} unit={f.unit} field={f.key} label={t(f.label)+(lang==='vi'?' (thanh trượt)':' (slider)')} onChange={v=>change(f.key,v)}/>}</label>)}</div>
    <div className="actions"><button className="primary" type="submit">{t('Save calculation')} <span aria-hidden="true">→</span></button><button className="secondary" type="button" onClick={reset}>{t('Reset example')}</button></div>
    {snapshot.error&&<p className="error" role="alert">{t(snapshot.error)}</p>}{notice&&<p className="muted" role="status">{notice}</p>}
    </form></section>
    <div className="resultStack"><section className="panel output"><div className="sectionHead"><h2>{t('Results')} <span className="liveTag">{t('Live preview')}</span></h2><button className="copy" disabled={!snapshot.result} onClick={copy}>{copied==='Copied'?t('Copied')+' ✓':t('Copy results')}</button></div>
    <div className="resultGrid" aria-live="polite">{snapshot.result?tool.results.map(r=><div className="result" key={r.key}><span>{t(r.label)}</span><strong>{formatNumber(snapshot.result![r.key])} <small>{r.unit}</small></strong></div>):<p className="empty">{t(snapshot.error?'No valid result.':'Inputs changed. Select Calculate.')}</p>}</div>
    <div className="actions reportActions"><button className="secondary" disabled={!snapshot.result} onClick={exportOne}>{t('Export CSV')}</button><button className="secondary" disabled={!snapshot.result} onClick={exportExcel}>{lang==='vi'?'Xuất Excel':'Export Excel'}</button><button className="secondary" disabled={!snapshot.result} onClick={()=>window.print()}>{t('Print / PDF')}</button></div>
    {copied&&copied!=='Copied'&&<p role="status" className="muted">{t(copied)}</p>}</section>
    {snapshot.result&&<Visual tool={tool} data={data} r={snapshot.result} t={t} lang={lang}/>}</div></div><section className="panel formula"><h2>{t('Formula & assumptions')}</h2><code>{tool.formula}</code><p>{t(tool.assumptions)}</p></section>
  </>:null}
  <footer>{t('Estimates only. Verify applicable standards, real equipment limits and installation conditions before engineering decisions.')}</footer>
  </div>
 </main>
 </div>;
}
createRoot(document.getElementById('root')!).render(<App/>);
if(import.meta.env.PROD&&'serviceWorker' in navigator){window.addEventListener('load',()=>{navigator.serviceWorker.register('./sw.js').catch(()=>{/* offline installation optional */});});}
