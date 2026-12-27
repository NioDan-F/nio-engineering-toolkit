import {describe,it,expect} from 'vitest';
import {circuit,lightGrid,solarDesign,parseSamples,spectrum,decodeWords,pidSim} from '../src/lab';
import {extendedTools} from '../src/extended';
import {defaults} from '../src/tools';
describe('extended tools',()=>{
 for(const tool of extendedTools)it(tool.id+' produces finite default outputs',()=>{const r=tool.calculate(defaults(tool));for(const k of tool.results)expect(Number.isFinite(r[k.key])).toBe(true);});
 it('validates division, integer and range',()=>{for(const [id,key,val] of [['divider','r1','0'],['pv-string','ns','2.5'],['led-resistor','vf','9'],['pump','eff','1.1']]){const t=extendedTools.find(t=>t.id===id)!;expect(()=>t.calculate({...defaults(t),[key]:val})).toThrow();}});
 it('PV string known example',()=>{const t=extendedTools.find(t=>t.id==='pv-string')!;expect(t.calculate(defaults(t))).toEqual({vmp:420,imp:30,kw:12.6});});
});
describe('engineering lab models',()=>{
 it('series and parallel circuit',()=>{expect(circuit(12,6,6,'series').current).toBe(1);expect(circuit(12,6,6,'parallel').current).toBe(4);});
 it('lighting symmetry and valid average',()=>{const r=lightGrid(10,10,3,2,2,1000,.8);expect(r.lamps).toHaveLength(4);expect(r.grid[0][0]).toBeCloseTo(r.grid[23][23]);expect(r.min).toBeLessThan(r.avg);expect(r.avg).toBeLessThan(r.max);expect(()=>lightGrid(1,1,0,1,1,1000,1)).toThrow();});
 it('solar model and voltage margin',()=>{const r=solarDesign(10,2,42,15,50,-.28,0,600,150,500,35);expect(r.kw).toBeCloseTo(12.6);expect(r.coldVoc).toBeCloseTo(535);expect(r.currentMargin).toBe(5);});
 it('FFT amplitude and frequency for exact sinusoid',()=>{const r=spectrum(Array.from({length:1024},(_,i)=>2*Math.sin(2*Math.PI*64*i/1024)),1024,false);expect(r.peaks[0].hz).toBe(64);expect(r.peaks[0].amplitude).toBeCloseTo(2);expect(r.rms).toBeCloseTo(Math.sqrt(2));});
 it('parses timestamped CSV and rejects nonuniform',()=>{const lines=Array.from({length:32},(_,i)=>i/100+','+i);expect(parseSamples('time,value\n'+lines.join('\n')).fs).toBeCloseTo(100);expect(()=>parseSamples('0,0\n1,2')).toThrow();});
 it('float word order and signed',()=>{expect(decodeWords('3F80','0000','ABCD').float32).toBe(1);expect(decodeWords('0000','3F80','CDAB').float32).toBe(1);expect(decodeWords('FFFF','FFFF','ABCD').int32).toBe(-1);});
 it('PID bounded output',()=>{const r=pidSim(2,1,0,1,50);expect(r.every(x=>x.u>=0&&x.u<=100)).toBe(true);expect(r.at(-1)!.y).toBeCloseTo(50,1);});
});
import {workbook} from '../src/xlsx';
import {validateProjects} from '../src/projects';
it('produces ZIP XLSX with inline strings, escaped XML, and no spreadsheet formula',()=>{
 const data=workbook([['NIO & test','12','=1+1']]);expect(Array.from(data.slice(0,4))).toEqual([80,75,3,4]);const content=new TextDecoder().decode(data);expect(content).toContain('NIO &amp; test');expect(content).toContain('<v>12</v>');expect(content).toContain('=1+1');expect(content).not.toContain('<f>');
});
it('validates project structure and rejects duplicates',()=>{const p={id:'a',name:'Demo',notes:'',entries:[]};expect(validateProjects([p],(_):_ is never=>false)).toEqual([p]);expect(()=>validateProjects([p,p],(_):_ is never=>false)).toThrow();});
