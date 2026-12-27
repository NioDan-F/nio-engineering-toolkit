import {describe,it,expect} from 'vitest';
import {circuitPreset,solveCircuit,validateCircuit,initialLighting,illumination,gridLamps,initialPV,pvLayout,movePanel,validatePV} from '../src/studioModel';
import {rangeFor} from '../src/RangeField';
describe('Interactive design models',()=>{
 it('series and parallel DC networks',()=>{expect(solveCircuit(circuitPreset('series')).current).toBeCloseTo(.04);expect(solveCircuit(circuitPreset('parallel')).current).toBeCloseTo(.18)});
 it('coordinates do not change electrical solution',()=>{const d=circuitPreset();const b=solveCircuit(d);d.parts[1].x=500;expect(solveCircuit(d)).toEqual(b)});
 it('detects short and bad terminal',()=>{const d=circuitPreset();d.wires.push({a:{id:'V1',pin:0},b:{id:'V1',pin:1}});expect(()=>solveCircuit(d)).toThrow(/short/);d.wires.at(-1)!.a.id='missing';expect(validateCircuit(d)).toBe(false)});
 it('isolated resistor does not draw current',()=>{const d=circuitPreset();d.parts.push({id:'floating',kind:'resistor',x:100,y:100,value:1});const r=solveCircuit(d);expect(r.current).toBeCloseTo(.04);expect(r.branches.at(-1)!.connected).toBe(false)});
 it('arbitrary network balanced bridge',()=>{const d=circuitPreset('parallel');d.parts=[d.parts[0],...Array.from({length:5},(_,i)=>({id:'R'+(i+1),kind:'resistor' as const,x:200+i*100,y:100,value:100}))];const pair=(a:string,p:0|1,b:string,q:0|1)=>({a:{id:a,pin:p},b:{id:b,pin:q}});d.wires=[pair('V1',0,'R1',0),pair('V1',0,'R3',0),pair('R1',1,'R2',0),pair('R3',1,'R4',0),pair('R2',1,'V1',1),pair('R4',1,'V1',1),pair('R5',0,'R1',1),pair('R5',1,'R3',1)];const r=solveCircuit(d);expect(r.current).toBeCloseTo(.12);expect(r.branches.at(-1)!.i).toBeCloseTo(0)});
 it('lamp positions affect light grid; empty grid is zero',()=>{const d=initialLighting();const a=illumination(d);d.lamps[0].x=.8;expect(illumination(d).grid).not.toEqual(a.grid);d.lamps=[];expect(illumination(d).avg).toBe(0);expect(()=>gridLamps(20,20)).toThrow()});
 it('solar move preserves module count and suppresses unequal-array current',()=>{const d=initialPV();expect(pvLayout(d).current).toBe(30);const moved=movePanel(d,d.strings[0][0],1);expect(pvLayout(moved).count).toBe(20);expect(pvLayout(moved).current).toBeNull();expect(pvLayout(moved).strings[1].vmp).toBe(462);expect(d.strings[0].length).toBe(10)});
 it('rejects duplicate PV identifiers',()=>{const d=initialPV();d.strings[1][0]=d.strings[0][0];expect(validatePV(d)).toBe(false)});
 it('slider handles exact extended input and fractional ranges',()=>{expect(rangeFor('1000','10','V','v')?.max).toBe(1000);expect(rangeFor('.85','.8','0–1','pf')?.max).toBe(1);expect(rangeFor('','10')).toBeNull();expect(rangeFor('5','10','pcs')?.step).toBe(1)});
});
