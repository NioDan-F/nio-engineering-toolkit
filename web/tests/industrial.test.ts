import {describe,it,expect} from 'vitest';
import {motorCurrent,powerCorrection,transformerCurrent,scaleCurrent} from '../src/calculations';
import {tools,defaults} from '../src/tools';
describe('industrial electrical tools',()=>{
 it('motor three phase and single phase',()=>{expect(motorCurrent(15,400,.85,.9).current).toBeCloseTo(28.3015,3);expect(motorCurrent(1,230,1,1,false).current).toBeCloseTo(1000/230);});
 it('motor rejects invalid efficiency',()=>expect(()=>motorCurrent(15,400,.85,1.1)).toThrow());
 it('compensation',()=>{expect(powerCorrection(100,.75,.95).kvar).toBeCloseTo(55.3233,3);expect(powerCorrection(100,.95,.95).kvar).toBe(0);expect(()=>powerCorrection(100,.95,.75)).toThrow();});
 it('transformer',()=>{expect(transformerCurrent(100,22000,400).secondary_a).toBeCloseTo(144.3376);expect(()=>transformerCurrent(100,0,400)).toThrow();});
 it('scaling including boundaries',()=>{expect(scaleCurrent(12,-50,150)).toEqual({value:50,percent:50});expect(scaleCurrent(4,0,100).value).toBe(0);expect(scaleCurrent(20,0,100).value).toBe(100);expect(()=>scaleCurrent(21,0,100)).toThrow();expect(()=>scaleCurrent(12,100,0)).toThrow();});
 it('all defaults return finite results',()=>{for(const t of tools)expect(Object.values(t.calculate(defaults(t))).every(Number.isFinite)).toBe(true);});
});
