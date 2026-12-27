/** Ideal electrical estimates using SI-derived units. */
export type Quantity = 'V' | 'I' | 'R' | 'P';
type Results = Record<string, number>;
function positive(n: number, label: string) {
  if (!Number.isFinite(n) || n <= 0) throw new Error(label + ' must be a finite number greater than zero.');
  return n;
}
function fraction(n: number, label: string) {
  positive(n, label);
  if (n > 1) throw new Error(label + ' must not exceed 1.');
  return n;
}
function checked<T extends Results>(results: T): T {
  if (!Object.values(results).every(Number.isFinite)) throw new Error('Result is outside the supported numeric range.');
  return results;
}
export function parseNumber(value: string) {
  const s = value.trim().replace(',', '.');
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(s)) throw new Error('Enter a valid number (no thousands separators).');
  const n = Number(s);
  if (!Number.isFinite(n)) throw new Error('Enter a finite number.');
  return n;
}
export function ohmsLaw(a: Quantity, x: number, b: Quantity, y: number) {
  if (a === b || !['V','I','R','P'].includes(a) || !['V','I','R','P'].includes(b)) throw new Error('Choose two different quantities.');
  positive(x,a); positive(y,b);
  const k: Partial<Record<Quantity, number>> = {[a]:x,[b]:y};
  let v: number, i: number;
  if (k.V !== undefined && k.I !== undefined) { v=k.V; i=k.I; }
  else if (k.V !== undefined && k.R !== undefined) { v=k.V; i=v/k.R; }
  else if (k.V !== undefined && k.P !== undefined) { v=k.V; i=k.P/v; }
  else if (k.I !== undefined && k.R !== undefined) { i=k.I; v=i*k.R; }
  else if (k.I !== undefined && k.P !== undefined) { i=k.I; v=k.P/i; }
  else { v=Math.sqrt(k.P!*k.R!); i=Math.sqrt(k.P!/k.R!); }
  return checked({V:v,I:i,R:v/i,P:v*i});
}
export function acPower(v:number,i:number,pf:number,threePhase=false) {
  positive(v,'Voltage'); positive(i,'Current'); fraction(pf,'Power factor');
  const s=v*i*(threePhase?Math.sqrt(3):1);
  return checked({active_kw:s*pf/1000,apparent_kva:s/1000,reactive_kvar:s*Math.sqrt(1-pf**2)/1000});
}
export function voltageDrop(v:number,i:number,length:number,area:number,rho:number) {
  Object.entries({Voltage:v,Current:i,Length:length,Area:area,Resistivity:rho}).forEach(([k,n])=>positive(n,k));
  const r=2*rho*length/area, drop=i*r;
  if (drop>=v) throw new Error('Calculated drop reaches supply voltage; check the inputs.');
  return checked({drop_v:drop,drop_percent:drop/v*100,load_v:v-drop,resistance:r,loss_w:i*i*r});
}
export function resistorBank(v:number,r:number,count:number,parallel=true) {
  positive(v,'Voltage'); positive(r,'Resistance');
  if(!Number.isInteger(count)||count<1||count>10000) throw new Error('Count must be an integer from 1 to 10000.');
  const equivalent=parallel?r/count:r*count, current=v/equivalent, power=v*current;
  return checked({equivalent,current,power,per_resistor_w:power/count});
}
export function batteryRuntime(v:number,ah:number,load:number,usable:number,eff:number) {
  positive(v,'Voltage'); positive(ah,'Capacity'); positive(load,'Load');
  fraction(usable,'Usable fraction'); fraction(eff,'Efficiency');
  const nominal=v*ah, delivered=nominal*usable*eff;
  return checked({nominal_wh:nominal,delivered_wh:delivered,runtime_h:delivered/load,battery_current_a:load/(v*eff)});
}

export type UnitKind = 'length'|'area'|'mass'|'pressure'|'power'|'energy'|'temperature'|'flow';
export const unitFactors: Record<Exclude<UnitKind,'temperature'>,Record<string,number>> = {
 length:{mm:.001,cm:.01,m:1,km:1000,in:.0254,ft:.3048},
 area:{'mm²':1e-6,'cm²':1e-4,'m²':1,ha:10000,'ft²':.09290304},
 mass:{g:.001,kg:1,t:1000,lb:.45359237},
 pressure:{Pa:1,kPa:1000,MPa:1e6,bar:1e5,psi:6894.757293168},
 power:{W:1,kW:1000,MW:1e6,hp:745.699871582},
 energy:{J:1,kJ:1000,Wh:3600,kWh:3600000},
 flow:{'L/min':1/60000,'L/s':.001,'m³/h':1/3600,'m³/s':1},
};
export function convertUnit(kind:UnitKind,value:number,from:string,to:string){
 if(!Number.isFinite(value))throw new Error('Enter a finite number.');
 if(kind==='temperature'){
  const units=['°C','°F','K'];
  if(!units.includes(from)||!units.includes(to))throw new Error('Invalid unit.');
  const c=from==='°C'?value:from==='°F'?(value-32)*5/9:value-273.15;
  if(c< -273.15-1e-9)throw new Error('Temperature is below absolute zero.');
  return checked({value:to==='°C'?c:to==='°F'?c*9/5+32:c+273.15}).value;
 }
 const factors=unitFactors[kind];
 if(!factors||!Object.hasOwn(factors,from)||!Object.hasOwn(factors,to))throw new Error('Invalid unit.');
 return checked({value:value*factors[from]/factors[to]}).value;
}
export function solarYield(panelW:number,count:number,sunHours:number,performance:number){
 positive(panelW,'Panel power');positive(sunHours,'Peak sun hours');fraction(performance,'Performance ratio');
 if(!Number.isInteger(count)||count<1||count>100000)throw new Error('Count must be an integer from 1 to 100000.');
 if(sunHours>24)throw new Error('Peak sun hours must not exceed 24.');
 const kw=panelW*count/1000, daily=kw*sunHours*performance;
 return checked({array_kw:kw,daily_kwh:daily,monthly_kwh:daily*30});
}
export function lighting(area:number,lux:number,lumens:number,uf:number,mf:number,watts:number){
 positive(area,'Area');positive(lux,'Illuminance');positive(lumens,'Lumens');positive(watts,'Power');fraction(uf,'Utilization factor');fraction(mf,'Maintenance factor');
 const count=Math.ceil(area*lux/(lumens*uf*mf));
 return checked({count,avg_lux:count*lumens*uf*mf/area,power_kw:count*watts/1000,installed_lm:count*lumens});
}
export function shaftPower(torque:number,rpm:number){
 positive(torque,'Torque');positive(rpm,'Speed');
 const omega=rpm*2*Math.PI/60;
 return checked({power_kw:torque*omega/1000,angular_speed:omega});
}
export function gearDrive(driver:number,driven:number,rpm:number){
 if(![driver,driven].every(x=>Number.isInteger(x)&&x>0))throw new Error('Tooth counts must be positive integers.');
 positive(rpm,'Speed');const ratio=driven/driver;
 return checked({ratio,output_rpm:rpm/ratio});
}
export function hydraulicCylinder(bore:number,rod:number,pressure:number,flow:number){
 positive(bore,'Bore');positive(rod,'Rod diameter');positive(pressure,'Pressure');positive(flow,'Flow');
 if(rod>=bore)throw new Error('Rod diameter must be smaller than bore.');
 const cap=Math.PI*(bore/1000)**2/4,annulus=cap-Math.PI*(rod/1000)**2/4,pa=pressure*1e5,q=flow/60000;
 return checked({extend_kn:pa*cap/1000,retract_kn:pa*annulus/1000,extend_mm_s:q/cap*1000,retract_mm_s:q/annulus*1000,hydraulic_kw:pa*q/1000});
}

// Industrial electrical estimates, not protection or equipment selection.
export function motorCurrent(kw:number,v:number,pf:number,eff:number,three=true){
 positive(kw,'Mechanical power');positive(v,'Voltage');fraction(pf,'Power factor');fraction(eff,'Efficiency');
 const input=kw/eff, kva=input/pf;
 return checked({current:kva*1000/(v*(three?Math.sqrt(3):1)),input_kw:input,kva,loss_kw:input-kw});
}
export function powerCorrection(kw:number,initial:number,target:number){
 positive(kw,'Active power');fraction(initial,'Power factor');fraction(target,'Target power factor');
 if(target<initial)throw new Error('Target power factor must be at least the initial value.');
 return checked({kvar:kw*(Math.tan(Math.acos(initial))-Math.tan(Math.acos(target))),before_kva:kw/initial,after_kva:kw/target});
}
export function transformerCurrent(kva:number,v1:number,v2:number,three=true){
 positive(kva,'Apparent power');positive(v1,'Primary voltage');positive(v2,'Secondary voltage');
 const factor=three?Math.sqrt(3):1;
 return checked({primary_a:kva*1000/(v1*factor),secondary_a:kva*1000/(v2*factor),ratio:v1/v2});
}
export function scaleCurrent(ma:number,min:number,max:number){
 if(![ma,min,max].every(Number.isFinite)||ma<4||ma>20||max<=min)throw new Error('Use 4–20 mA and an increasing measurement range.');
 const fraction=(ma-4)/16;
 return checked({value:min+fraction*(max-min),percent:fraction*100});
}
