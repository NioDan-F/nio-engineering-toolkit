import {describe,expect,it} from 'vitest';
import {convertUnit,gearDrive,hydraulicCylinder,lighting,shaftPower,solarYield} from '../src/calculations';
import {crc16,hex,parseHex,parseRtuResponse,rtuRequest,tcpRequest,type ReadRequest} from '../src/modbus';
import {tr} from '../src/i18n';
describe('engineering estimates',()=>{
 it('converts length, pressure, flow and energy',()=>{expect(convertUnit('length',1000,'mm','m')).toBe(1);expect(convertUnit('pressure',1,'bar','kPa')).toBe(100);expect(convertUnit('flow',60,'L/min','L/s')).toBeCloseTo(1);expect(convertUnit('energy',1,'kWh','J')).toBe(3600000);});
 it('converts temperature and rejects impossible values',()=>{expect(convertUnit('temperature',32,'°F','°C')).toBe(0);expect(convertUnit('temperature',0,'°C','K')).toBeCloseTo(273.15);expect(()=>convertUnit('temperature',-1,'K','°C')).toThrow();});
 it('calculates PV energy',()=>{const r=solarYield(650,10,4.5,.8);expect(r.array_kw).toBe(6.5);expect(r.daily_kwh).toBeCloseTo(23.4);expect(r.monthly_kwh).toBeCloseTo(702);});
 it('rejects invalid solar assumptions',()=>{expect(()=>solarYield(650,2.5,4,.8)).toThrow();expect(()=>solarYield(650,2,25,.8)).toThrow();expect(()=>solarYield(650,2,4,1.1)).toThrow();});
 it('rounds fixture estimates upward',()=>{const r=lighting(4100,200,30000,.6,.8,200);expect(r.count).toBe(57);expect(r.avg_lux).toBeGreaterThanOrEqual(200);expect(r.power_kw).toBeCloseTo(11.4);});
 it('rejects invalid lighting factors',()=>{expect(()=>lighting(100,200,1000,0,.8,20)).toThrow();});
 it('shaft power',()=>{expect(shaftPower(100,1450).power_kw).toBeCloseTo(15.18436);});
 it('gear ratio',()=>{expect(gearDrive(20,60,1500)).toEqual({ratio:3,output_rpm:500});expect(()=>gearDrive(1.5,60,1500)).toThrow();});
 it('hydraulic force and speed',()=>{const r=hydraulicCylinder(80,45,150,20);expect(r.extend_kn).toBeCloseTo(75.3982);expect(r.retract_kn).toBeLessThan(r.extend_kn);expect(r.retract_mm_s).toBeGreaterThan(r.extend_mm_s);expect(r.hydraulic_kw).toBeCloseTo(5);expect(()=>hydraulicCylinder(80,90,150,20)).toThrow();});
});
describe('Modbus read frames',()=>{
 const r:ReadRequest={unit:1,fn:3,address:0,count:2};
 it('generates known RTU request and TCP MBAP',()=>{expect(hex(rtuRequest(r))).toBe('01 03 00 00 00 02 C4 0B');expect(hex(tcpRequest(r))).toBe('00 01 00 00 00 06 01 03 00 00 00 02');});
 it('decodes CRC validated registers',()=>{const p=parseHex('01 03 04 00 01 00 02');const c=crc16(p);const data=Uint8Array.from([...p,c&255,c>>>8]);expect(parseRtuResponse(r,data)).toEqual([1,2]);data[7]^=1;expect(()=>parseRtuResponse(r,data)).toThrow('CRC');});
 it('rejects invalid requests and malformed hex',()=>{expect(()=>rtuRequest({...r,unit:0})).toThrow();expect(()=>rtuRequest({...r,address:65535,count:2})).toThrow();expect(()=>parseHex('ABC')).toThrow();});
 it('rejects valid CRC but wrong unit and exception',()=>{for(const p of [parseHex('02 03 04 00 01 00 02'),parseHex('01 83 02')]){const c=crc16(p);expect(()=>parseRtuResponse(r,Uint8Array.from([...p,c&255,c>>>8]))).toThrow();}});
});
it('translates labels',()=>{expect(tr('vi','Lighting estimate')).toBe('Tính toán chiếu sáng');expect(tr('en','Lighting estimate')).toBe('Lighting estimate');});
