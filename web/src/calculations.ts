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
