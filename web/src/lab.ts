/** Engineering workspace models. Pure functions, all quantities in documented units. */
const finite=(x:number)=>Number.isFinite(x);
function need(value:boolean):asserts value {if(!value)throw new Error('Check input range and physical assumptions.')}
function pos(...xs:number[]){need(xs.every(x=>finite(x)&&x>0))}
export function circuit(v:number,r1:number,r2:number,mode:'series'|'parallel'){
 pos(v,r1,r2);need(mode==='series'||mode==='parallel');const resistance=mode==='series'?r1+r2:1/(1/r1+1/r2),current=v/resistance,v1=mode==='series'?current*r1:v,v2=mode==='series'?current*r2:v;
 return {resistance,current,power:v*current,v1,v2,i1:v1/r1,i2:v2/r2};
}
export function lightGrid(length:number,width:number,height:number,rows:number,cols:number,lumen:number,mf:number){
 pos(length,width,height,rows,cols,lumen,mf);need(Number.isInteger(rows)&&Number.isInteger(cols)&&rows*cols<=400&&mf<=1&&height>=.1);
 const lamps=Array.from({length:rows*cols},(_,i)=>({x:((i%cols)+.5)*length/cols,y:(Math.floor(i/cols)+.5)*width/rows}));
 const nx=24,ny=24,grid=Array.from({length:ny},(_,iy)=>Array.from({length:nx},(_,ix)=>{
  const x=(ix+.5)*length/nx,y=(iy+.5)*width/ny;
  return lamps.reduce((sum,l)=>{const d2=(l.x-x)**2+(l.y-y)**2+height**2;return sum+lumen/Math.PI*height**2/d2**2*mf;},0);
 }));
 const a=grid.flat(),avg=a.reduce((s,x)=>s+x,0)/a.length,min=Math.min(...a),max=Math.max(...a);need([avg,min,max].every(finite));
 return {grid,lamps,avg,min,max,uniformity:min/avg};
}
export function solarDesign(ns:number,np:number,vmp:number,imp:number,voc:number,beta:number,temp:number,maxV:number,minMppt:number,maxMppt:number,maxI:number){
 pos(ns,np,vmp,imp,voc,maxV,minMppt,maxMppt,maxI);need(Number.isInteger(ns)&&Number.isInteger(np)&&ns*np<=100000&&voc>vmp&&beta<=0&&finite(beta)&&finite(temp)&&temp>=-273.15&&maxMppt>minMppt);
 const coldVoc=ns*voc*(1+beta*(temp-25)/100),arrayVmp=ns*vmp,arrayImp=np*imp;pos(coldVoc,arrayVmp,arrayImp);
 return {coldVoc,arrayVmp,arrayImp,kw:arrayVmp*arrayImp/1000,count:ns*np,vocMargin:maxV-coldVoc,lowMargin:arrayVmp-minMppt,highMargin:maxMppt-arrayVmp,currentMargin:maxI-arrayImp};
}
export function parseSamples(text:string){
 const lines=text.trim().split(/\r?\n/).filter(s=>s.trim());need(lines.length>0&&lines.length<=32769);
 const row=(s:string)=>s.trim().split(/[,;\t ]+/).map(x=>x.trim());
 const first=row(lines[0]);if(first.some(x=>x===''||!finite(Number(x))))lines.shift();
 need(lines.length>=16&&lines.length<=32768);
 const data=lines.map(s=>row(s));const cols=data[0].length;need((cols===1||cols===2)&&data.every(x=>x.length===cols&&x.every(v=>v!==''&&finite(Number(v)))));
 const samples=data.map(x=>Number(x[cols-1]));
 let fs:number|undefined;
 if(cols===2){const t=data.map(x=>Number(x[0])),dt=(t[t.length-1]-t[0])/(t.length-1);need(dt>0&&t.slice(1).every((x,i)=>Math.abs((x-t[i])-dt)<=dt*.01));fs=1/dt;pos(fs);}
 return {samples,fs};
}
export function spectrum(samples:number[],fs:number,hann=true){
 pos(fs);need(samples.length>=16&&samples.length<=32768&&samples.every(finite));
 const n=2**Math.floor(Math.log2(samples.length)),x=samples.slice(0,n),mean=x.reduce((s,v)=>s+v,0)/n;
 const weights=x.map((_,i)=>hann ? .5-.5*Math.cos(2*Math.PI*i/(n-1)):1),sumW=weights.reduce((s,v)=>s+v,0);
 const re=x.map((v,i)=>(v-mean)*weights[i]),im=Array(n).fill(0);
 for(let i=1,j=0;i<n;i++){let bit=n>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;if(i<j)[re[i],re[j]]=[re[j],re[i]];}
 for(let size=2;size<=n;size*=2){for(let offset=0;offset<n;offset+=size){for(let j=0;j<size/2;j++){const a=-2*Math.PI*j/size,wr=Math.cos(a),wi=Math.sin(a),k=offset+j,l=k+size/2,tr=wr*re[l]-wi*im[l],ti=wr*im[l]+wi*re[l];re[l]=re[k]-tr;im[l]=im[k]-ti;re[k]+=tr;im[k]+=ti;}}}
 const bins=Array.from({length:n/2+1},(_,i)=>({hz:i*fs/n,amplitude:Math.hypot(re[i],im[i])*(i===0||i===n/2?1:2)/sumW}));
 const rms=Math.sqrt(x.reduce((s,v)=>s+(v-mean)**2,0)/n);need(finite(rms)&&bins.every(b=>finite(b.amplitude)));
 const peaks=bins.slice(1,-1).filter((b,i)=>b.amplitude>bins[i].amplitude&&b.amplitude>=bins[i+2].amplitude).sort((a,b)=>b.amplitude-a.amplitude).slice(0,5);
 return {n,fs,df:fs/n,bins,samples:x,peaks,rms};
}
export function decodeWords(a:string,b:string,order:'ABCD'|'BADC'|'CDAB'|'DCBA'){
 need(/^[0-9a-f]{1,4}$/i.test(a)&&/^[0-9a-f]{1,4}$/i.test(b));
 const v=[parseInt(a,16)>>8,parseInt(a,16)&255,parseInt(b,16)>>8,parseInt(b,16)&255];
 const map={ABCD:[0,1,2,3],BADC:[1,0,3,2],CDAB:[2,3,0,1],DCBA:[3,2,1,0]};
 const bytes=Uint8Array.from(map[order].map(i=>v[i])),view=new DataView(bytes.buffer);
 return {uint32:view.getUint32(0),int32:view.getInt32(0),float32:view.getFloat32(0),hex:[...bytes].map(x=>x.toString(16).padStart(2,'0').toUpperCase()).join(' ')};
}
export function pidSim(kp:number,ki:number,kd:number,tau:number,setpoint:number){
 need([kp,ki,kd].every(x=>finite(x)&&x>=0&&x<=100));pos(tau,setpoint);need(tau>=.1&&tau<=100&&setpoint<=100);
 const dt=.02,N=1000;let y=0,integral=0,prev=setpoint;
 return Array.from({length:N},(_,i)=>{const e=setpoint-y,derivative=(e-prev)/dt,candidate=integral+e*dt,raw=kp*e+ki*candidate+kd*derivative,u=Math.max(0,Math.min(100,raw));if(raw===u||(raw>100&&e<0)||(raw<0&&e>0))integral=candidate;y+=dt*(u-y)/tau;prev=e;return {time:(i+1)*dt,y,u,setpoint};});
}
