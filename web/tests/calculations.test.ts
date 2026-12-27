import {describe,expect,it} from 'vitest';
import {acPower,batteryRuntime,ohmsLaw,parseNumber,resistorBank,voltageDrop,type Quantity} from '../src/calculations';
import {defaults,tools} from '../src/tools';

describe('Ohm’s law',()=>{
 const expected={V:24,I:4,R:6,P:96};const keys=Object.keys(expected) as Quantity[];
 for(let a=0;a<keys.length;a++)for(let b=a+1;b<keys.length;b++)it('solves '+keys[a]+' + '+keys[b],()=>{
  const r=ohmsLaw(keys[a],expected[keys[a]],keys[b],expected[keys[b]]);
  keys.forEach(k=>expect(r[k]).toBeCloseTo(expected[k]));
 });
 it('rejects duplicates and invalid values',()=>{
  expect(()=>ohmsLaw('V',24,'V',12)).toThrow();
  expect(()=>ohmsLaw('V',0,'I',4)).toThrow();
  expect(()=>ohmsLaw('V',Infinity,'I',4)).toThrow();
 });
});
describe('AC power',()=>{
 it('single phase',()=>{expect(acPower(230,10,.8).active_kw).toBeCloseTo(1.84);expect(acPower(230,10,.8).reactive_kvar).toBeCloseTo(1.38);});
 it('balanced three phase',()=>{expect(acPower(400,10,1,true).active_kw).toBeCloseTo(4*Math.sqrt(3));expect(acPower(400,10,1,true).reactive_kvar).toBe(0);});
 it('rejects invalid power factor',()=>{for(const pf of [0,-1,1.1,NaN])expect(()=>acPower(230,10,pf)).toThrow();});
});
describe('DC voltage drop',()=>{
 it('calculates loop, voltage and loss',()=>{const r=voltageDrop(24,17,5,2.5,.0175);expect(r.resistance).toBeCloseTo(.07);expect(r.drop_v).toBeCloseTo(1.19);expect(r.load_v).toBeCloseTo(22.81);expect(r.loss_w).toBeCloseTo(20.23);});
 it('rejects invalid or excessive drop',()=>{expect(()=>voltageDrop(24,17,5,0,.0175)).toThrow();expect(()=>voltageDrop(1,10,100,1,.0175)).toThrow();});
});
describe('resistor bank',()=>{
 it('parallel',()=>{const r=resistorBank(5,.47,5);expect(r.equivalent).toBeCloseTo(.094);expect(r.current).toBeCloseTo(5/.094);expect(r.per_resistor_w).toBeCloseTo(25/.47);});
 it('series',()=>{const r=resistorBank(24,6,4,false);expect(r.equivalent).toBe(24);expect(r.power).toBe(24);});
 it('invalid count',()=>{for(const n of [0,2.5,-1,10001])expect(()=>resistorBank(5,1,n)).toThrow();});
});
describe('battery',()=>{
 it('computes runtime and current',()=>{const r=batteryRuntime(51.2,100,500,.8,.9);expect(r.nominal_wh).toBe(5120);expect(r.runtime_h).toBeCloseTo(7.3728);expect(r.battery_current_a).toBeCloseTo(500/(51.2*.9));});
 it('rejects invalid efficiency and usable fraction',()=>{expect(()=>batteryRuntime(51.2,100,500,1.1,.9)).toThrow();expect(()=>batteryRuntime(51.2,100,500,.8,0)).toThrow();});
});
describe('input and tool definitions',()=>{
 it('parses decimal comma and rejects malformed numbers',()=>{expect(parseNumber('0,47')).toBe(.47);for(const v of ['','NaN','Infinity','1,2,3','0x12'])expect(()=>parseNumber(v)).toThrow();});
 for(const tool of tools)it('valid defaults and all result keys: '+tool.id,()=>{const r=tool.calculate(defaults(tool));tool.results.forEach(k=>expect(Number.isFinite(r[k.key])).toBe(true));});
});
