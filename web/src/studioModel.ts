/** Local, bounded interactive models; no real equipment control. */
export type Part={id:string;kind:'source'|'resistor';x:number;y:number;value:number};
export type Terminal={id:string;pin:0|1};
export type Wire={a:Terminal;b:Terminal};
export type CircuitDesign={parts:Part[];wires:Wire[]};
export type Lamp={id:string;x:number;y:number}; // normalized room coordinates
export type LightingDesign={length:number;width:number;height:number;lumens:number;mf:number;lamps:Lamp[]};
export type PVDesign={vmp:number;imp:number;voc:number;beta:number;temp:number;maxV:number;minMppt:number;maxMppt:number;maxI:number;strings:string[][]};
const valid=(v:unknown,min:number,max:number):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const id=(v:unknown):v is string=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(v);
const unique=(xs:string[])=>new Set(xs).size===xs.length;
const key=(t:Terminal)=>t.id+':'+t.pin;
const fail=(s='Invalid input or design.'):never=>{throw Error(s)};
export function validateCircuit(x:unknown):x is CircuitDesign{
 const d=x as CircuitDesign;return !!(d&&Array.isArray(d.parts)&&d.parts.length>=1&&d.parts.length<=30&&Array.isArray(d.wires)&&d.wires.length<=150&&d.parts.every(p=>p&&id(p.id)&&['source','resistor'].includes(p.kind)&&valid(p.x,45,755)&&valid(p.y,35,425)&&valid(p.value,p.kind==='source'?0:1e-6,p.kind==='source'?10000:1e12))&&unique(d.parts.map(p=>p.id))&&d.parts.filter(p=>p.kind==='source').length===1&&d.wires.every(w=>w&&[w.a,w.b].every(t=>t&&d.parts.some(p=>p.id===t.id)&&(t.pin===0||t.pin===1))&&key(w.a)!==key(w.b)));
}
export function circuitPreset(mode:'series'|'parallel'='series'):CircuitDesign{
 const parts:Part[]=[{id:'V1',kind:'source',x:130,y:220,value:12},{id:'R1',kind:'resistor',x:370,y:120,value:100},{id:'R2',kind:'resistor',x:600,y:300,value:200}];
 const w=(a:string,pin:0|1,b:string,q:0|1):Wire=>({a:{id:a,pin},b:{id:b,pin:q}});
 return {parts,wires:mode==='series'?[w('V1',0,'R1',0),w('R1',1,'R2',0),w('R2',1,'V1',1)]:[w('V1',0,'R1',0),w('V1',0,'R2',0),w('R1',1,'V1',1),w('R2',1,'V1',1)]};
}
export function solveCircuit(d:CircuitDesign){
 if(!validateCircuit(d))fail();const parent=new Map<string,string>();for(const p of d.parts)for(const pin of [0,1] as const)parent.set(key({id:p.id,pin}),key({id:p.id,pin}));
 const root=(k:string):string=>{const p=parent.get(k)!;if(p===k)return k;const r=root(p);parent.set(k,r);return r};
 for(const w of d.wires)parent.set(root(key(w.a)),root(key(w.b)));
 const source=d.parts.find(p=>p.kind==='source')!,plus=root(key({id:source.id,pin:0})),minus=root(key({id:source.id,pin:1}));if(plus===minus)fail('Source terminals are shorted.');
 const resistors=d.parts.filter(p=>p.kind==='resistor').map(p=>({...p,a:root(key({id:p.id,pin:0})),b:root(key({id:p.id,pin:1}))}));
 // Strip floating islands instead of pretending their absolute potential is determined.
 const reachable=new Set([plus,minus]);let changed=true;while(changed){changed=false;for(const r of resistors){if(reachable.has(r.a)&&!reachable.has(r.b)){reachable.add(r.b);changed=true}if(reachable.has(r.b)&&!reachable.has(r.a)){reachable.add(r.a);changed=true}}}
 const nodes=[...reachable].filter(k=>k!==plus&&k!==minus),n=nodes.length,idx=new Map(nodes.map((k,i)=>[k,i])),a=Array.from({length:n},()=>Array(n+1).fill(0) as number[]);
 const known=(k:string)=>k===plus?source.value:0;
 for(const r of resistors){if(!reachable.has(r.a)||r.a===r.b)continue;const g=1/r.value;for(const [u,v] of [[r.a,r.b],[r.b,r.a]]){const i=idx.get(u);if(i===undefined)continue;a[i][i]+=g;const j=idx.get(v);if(j===undefined)a[i][n]+=g*known(v);else a[i][j]-=g;}}
 for(let i=0;i<n;i++){let pivot=i;for(let j=i+1;j<n;j++)if(Math.abs(a[j][i])>Math.abs(a[pivot][i]))pivot=j;if(Math.abs(a[pivot][i])<1e-25)fail('Network is numerically singular.');[a[i],a[pivot]]=[a[pivot],a[i]];const v=a[i][i];for(let j=i;j<=n;j++)a[i][j]/=v;for(let k=0;k<n;k++)if(k!==i){const f=a[k][i];for(let j=i;j<=n;j++)a[k][j]-=f*a[i][j];}}
 const voltage=(k:string)=>idx.has(k)?a[idx.get(k)!][n]:known(k);
 const branches=resistors.map(r=>{const connected=reachable.has(r.a)&&reachable.has(r.b),v=connected?voltage(r.a)-voltage(r.b):0,i=v/r.value;return {id:r.id,v,i,power:v*i,connected}});
 const current=resistors.reduce((s,r,i)=>s+(r.a===plus?branches[i].i:0)-(r.b===plus?branches[i].i:0),0);if(!Number.isFinite(current)||branches.some(b=>![b.v,b.i,b.power].every(Number.isFinite)))fail();
 return {current:Math.max(0,current),power:source.value*Math.max(0,current),equivalent:current>0?source.value/current:null,branches};
}
export function gridLamps(rows:number,cols:number):Lamp[]{if(!Number.isInteger(rows)||!Number.isInteger(cols)||rows<1||cols<1||rows*cols>200)fail();return Array.from({length:rows*cols},(_,i)=>({id:'L'+(i+1),x:((i%cols)+.5)/cols,y:(Math.floor(i/cols)+.5)/rows}));}
export const initialLighting=():LightingDesign=>({length:40,width:25,height:8,lumens:25000,mf:.8,lamps:gridLamps(4,6)});
export function validateLighting(x:unknown):x is LightingDesign{const d=x as LightingDesign;return !!(d&&valid(d.length,.1,10000)&&valid(d.width,.1,10000)&&valid(d.height,.1,1000)&&valid(d.lumens,1,1e7)&&valid(d.mf,.01,1)&&Array.isArray(d.lamps)&&d.lamps.length<=200&&d.lamps.every(l=>l&&id(l.id)&&valid(l.x,0,1)&&valid(l.y,0,1))&&unique(d.lamps.map(l=>l.id)));}
export function illumination(d:LightingDesign,res=32){
 if(!validateLighting(d)||!Number.isInteger(res)||res<2||res>64)fail();const h2=d.height**2,grid=Array.from({length:res},(_,y)=>Array.from({length:res},(_,x)=>d.lamps.reduce((s,l)=>{const dx=((x+.5)/res-l.x)*d.length,dy=((y+.5)/res-l.y)*d.width;return s+d.lumens/Math.PI*h2/(h2+dx*dx+dy*dy)**2*d.mf;},0)));
 const a=grid.flat(),avg=a.reduce((s,v)=>s+v,0)/a.length,min=Math.min(...a),max=Math.max(...a);return {grid,avg,min,max,uniformity:avg?min/avg:0};
}
export const initialPV=():PVDesign=>({vmp:42,imp:15,voc:50,beta:-.28,temp:0,maxV:600,minMppt:150,maxMppt:500,maxI:35,strings:Array.from({length:2},(_,s)=>Array.from({length:10},(_,i)=>'P'+(s*10+i+1)))});
export function validatePV(x:unknown):x is PVDesign{const d=x as PVDesign;return !!(d&&valid(d.vmp,.01,1000)&&valid(d.imp,.01,1000)&&valid(d.voc,.01,1000)&&d.voc>d.vmp&&valid(d.beta,-5,0)&&valid(d.temp,-100,100)&&valid(d.maxV,.01,10000)&&valid(d.minMppt,.01,10000)&&valid(d.maxMppt,.01,10000)&&d.maxMppt>d.minMppt&&valid(d.maxI,.01,10000)&&Array.isArray(d.strings)&&d.strings.length>=1&&d.strings.length<=12&&d.strings.every(s=>Array.isArray(s)&&s.length<=40&&s.every(id))&&unique(d.strings.flat()));}
export function pvLayout(d:PVDesign){if(!validatePV(d))fail();const active=d.strings.filter(s=>s.length),equal=active.length>0&&active.every(s=>s.length===active[0].length);const coldFactor=1+d.beta*(d.temp-25)/100;if(coldFactor<=0)fail();return {count:active.reduce((s,x)=>s+x.length,0),equal,kw:active.flat().length*d.vmp*d.imp/1000,current:equal?active.length*d.imp:null,strings:d.strings.map(s=>({count:s.length,vmp:s.length*d.vmp,voc:s.length*d.voc*coldFactor,lowMargin:s.length*d.vmp-d.minMppt,highMargin:d.maxMppt-s.length*d.vmp,vocMargin:d.maxV-s.length*d.voc*coldFactor}))};}
export function movePanel(d:PVDesign,panel:string,target:number,index?:number):PVDesign{if(!validatePV(d)||!Number.isInteger(target)||target<0||target>=d.strings.length||!d.strings.flat().includes(panel))fail();const strings=d.strings.map(s=>s.filter(p=>p!==panel));if(strings[target].length>=40)fail();strings[target].splice(index===undefined?strings[target].length:Math.max(0,Math.min(strings[target].length,index)),0,panel);return {...d,strings};}
