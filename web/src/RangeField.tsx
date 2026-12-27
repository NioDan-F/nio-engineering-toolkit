type Props={value:string;initial:string;unit?:string;field:string;label:string;onChange:(v:string)=>void};
export function rangeFor(value:string,initial:string,unit='',field=''){
 const parse=(v:string)=>v.trim()===''?NaN:Number(v.replace(',','.'));
 const def=parse(initial),v=parse(value);if(!Number.isFinite(def)||!Number.isFinite(v)||Math.abs(v)>1e12)return null;
 const fraction=unit==='0–1'||unit==='0-1',percent=unit==='%'&&def>=0,integral=unit==='pcs'||/^(count|rows|cols|teeth|poles|ns|np|n|z1|z2)$/.test(field)&&Number.isInteger(def);
 let min=fraction||percent?0:def<0||unit==='°C'||unit==='°'?-Math.max(10,Math.abs(def)*2):0;
 let max=fraction?1:percent?100:Math.max(Math.abs(def)*3,def===0?10:Math.abs(def)*.1);
 min=Math.min(min,v);max=Math.max(max,v);const target=(max-min)/200;
 const step=integral?1:fraction?.005:percent?.5:10**Math.floor(Math.log10(Math.max(target,1e-9)));
 return {min,max,step,value:v};
}
export default function RangeField({value,initial,unit,field,label,onChange}:Props){
 const r=rangeFor(value,initial,unit,field);if(!r)return null;
 return <div className="fieldRange"><input className="valueRange" type="range" aria-label={label} min={r.min} max={r.max} step={r.step} value={r.value} onChange={e=>onChange(e.target.value)}/><small>{Number(r.max.toPrecision(4))} {unit==='0–1'?'':unit}</small></div>
}
