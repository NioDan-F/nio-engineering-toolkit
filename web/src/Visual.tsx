import SimVisual from './SimVisual';
import {formatNumber,type Tool,type Values} from './tools';
type Props={tool:Tool;data:Values;r:Record<string,number>;t:(s:string)=>string;lang?:string};
export default function Visual({tool,data,r,t,lang}:Props){
 const fmt=formatNumber;
 const pairs:Record<string,{label:string;value:number;unit:string}[]> = {
  motor:[{label:'Mechanical power',value:r.input_kw-r.loss_kw,unit:'kW'},{label:'Estimated losses',value:r.loss_kw,unit:'kW'}],
  correction:[{label:'Before correction',value:r.before_kva,unit:'kVA'},{label:'After correction',value:r.after_kva,unit:'kVA'}],
  battery:[{label:'Nominal energy',value:r.nominal_wh,unit:'Wh'},{label:'Delivered energy',value:r.delivered_wh,unit:'Wh'}],
  gear:[{label:'Input speed',value:Number(data.rpm?.replace(',','.')),unit:'rpm'},{label:'Output speed',value:r.output_rpm,unit:'rpm'}],
  hydraulic:[{label:'Extension force',value:r.extend_kn,unit:'kN'},{label:'Retraction force',value:r.retract_kn,unit:'kN'}],
  lighting:[{label:'Target illuminance',value:Number(data.lux?.replace(',','.')),unit:'lx'},{label:'Estimated average',value:r.avg_lux,unit:'lx'}],
  drop:[{label:'Supply voltage',value:r.load_v+r.drop_v,unit:'V'},{label:'Load voltage',value:r.load_v,unit:'V'},{label:'Voltage drop',value:r.drop_v,unit:'V'}],
 };
 if(tool.id==='ohm')return <section className="panel visual"><h2>{t('Visualization')}</h2><svg className="circuit" viewBox="0 0 460 210" role="img" aria-label={t('Ohm’s law')}>
 <g fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round"><path d="M70 80V35H385V75 M385 143V178H70V122"/><path d="M48 86H92M57 116H83"/><path d="M385 75l-10 7 20 11 -20 11 20 11 -20 11 10 17" className="diagramAccent"/><path d="M195 35h70m-8 -6 8 6 -8 6" className="diagramAccent"/></g>
 <g fill="currentColor" fontSize="14"><text x="99" y="91">+ {fmt(r.V)} V</text><text x="99" y="119">−</text><text x="230" y="25" textAnchor="middle" className="diagramText">{fmt(r.I)} A</text><text x="353" y="106" textAnchor="end">{fmt(r.R)} Ω</text><text x="353" y="127" textAnchor="end">{fmt(r.P)} W</text></g></svg></section>;
 if(tool.id==='scaling')return <section className="panel visual"><h2>{t('Current signal')}</h2><div className="signalTrack"><div style={{width:r.percent+'%'}}/><span style={{left:r.percent+'%'}}/></div><div className="signalLabels"><span>4 mA</span><strong>{fmt(4+r.percent*.16)} mA · {fmt(r.percent)}%</strong><span>20 mA</span></div></section>;
 if(tool.id==='ac')return <section className="panel visual"><h2>{t('Visualization')}</h2><svg className="circuit" viewBox="0 0 460 220" role="img" aria-label={t('AC power')}><g stroke="currentColor" fill="none" strokeWidth="2"><path d={`M55 170 H${55+130*r.active_kw/r.apparent_kva} V${170-130*r.reactive_kvar/r.apparent_kva} Z`} className="diagramAccent"/></g><g fill="currentColor" fontSize="14"><text x="55" y="197">P = {fmt(r.active_kw)} kW</text><text x="55" y="25">S = {fmt(r.apparent_kva)} kVA</text><text x="55" y="47">Q = {fmt(r.reactive_kvar)} kvar</text></g></svg></section>;
 if(['gear','shaft','hydraulic','divider','led-resistor','rc-filter','rl-filter','pwm'].includes(tool.id))return <SimVisual key={tool.id} tool={tool} data={data} r={r} t={t} lang={lang}/>;
 const rows=pairs[tool.id];if(!rows)return <SimVisual key={tool.id} tool={tool} data={data} r={r} t={t} lang={lang}/>;
 const max=Math.max(...rows.map(x=>Math.abs(x.value)),1e-12);
 return <section className="panel visual"><h2>{t('Visualization')}</h2>{rows.map(x=><div className="barRow" key={x.label}><div><span>{t(x.label)}</span><strong>{fmt(x.value)} {x.unit}</strong></div><div className="barTrack"><div style={{width:Math.abs(x.value)/max*100+'%'}}/></div></div>)}</section>;
}
