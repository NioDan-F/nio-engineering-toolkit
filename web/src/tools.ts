import {acPower,batteryRuntime,ohmsLaw,parseNumber,resistorBank,voltageDrop,type Quantity} from './calculations';
export type Values = Record<string,string>;
type Field = {key:string;label:string;unit?:string;default:string;options?:{label:string;value:string}[]};
type Result = {key:string;label:string;unit:string};
export type Tool = {id:string;name:string;symbol:string;description:string;formula:string;assumptions:string;fields:Field[];results:Result[];calculate:(v:Values)=>Record<string,number>};
const field=(key:string,label:string,unit:string,def:number):Field=>({key,label,unit,default:String(def)});
const choice=(key:string,label:string,def:string,options:[string,string][]):Field=>({key,label,default:def,options:options.map(([label,value])=>({label,value}))});
const result=(key:string,label:string,unit:string):Result=>({key,label,unit});
const quantities:[string,string][]=[['Voltage (V)','V'],['Current (A)','I'],['Resistance (Ω)','R'],['Power (W)','P']];
const n=(v:Values,key:string)=>parseNumber(v[key]);
export const tools:Tool[]=[
 {id:'ohm',name:"Ohm’s law",symbol:'Ω',description:'Solve voltage, current, resistance and power from any two known quantities.',
 formula:'V = I × R    ·    P = V × I',assumptions:'Positive, ideal DC resistive loads. Select two different quantities.',
 fields:[choice('a','First quantity','V',quantities),field('x','First value','',24),choice('b','Second quantity','I',quantities),field('y','Second value','',17)],
 results:[result('V','Voltage','V'),result('I','Current','A'),result('R','Resistance','Ω'),result('P','Power','W')],
 calculate:v=>ohmsLaw(v.a as Quantity,n(v,'x'),v.b as Quantity,n(v,'y'))},
 {id:'ac',name:'AC power',symbol:'∿',description:'Calculate active, apparent and reactive power in AC circuits.',
 formula:'S = V × I (1φ) or √3 × V × I (3φ)    ·    P = S × PF',assumptions:'Sinusoidal AC, RMS values; balanced three-phase circuits use line-to-line voltage. Reactive power is a magnitude.',
 fields:[choice('phase','System','single',[['Single-phase','single'],['Three-phase (balanced)','three']]),field('v','RMS voltage','V',230),field('i','Line current RMS','A',10),field('pf','Power factor','0–1',.85)],
 results:[result('active_kw','Active power','kW'),result('apparent_kva','Apparent power','kVA'),result('reactive_kvar','Reactive power','kvar')],calculate:v=>acPower(n(v,'v'),n(v,'i'),n(v,'pf'),v.phase==='three')},
 {id:'drop',name:'DC voltage drop',symbol:'Δ',description:'Estimate round-trip conductor resistance, voltage drop and power loss.',
 formula:'R = 2ρL / A    ·    ΔV = I × R',assumptions:'One-way length, two identical conductors at fixed approximate 20 °C resistivity. Not a cable-sizing or protection recommendation.',
 fields:[field('v','Supply voltage','V',24),field('i','Current','A',17),field('l','One-way length','m',5),field('a','Conductor area','mm²',2.5),choice('rho','Material','0.0175',[['Copper','0.0175'],['Aluminium','0.0282']])],
 results:[result('drop_v','Voltage drop','V'),result('drop_percent','Voltage drop','%'),result('load_v','Load voltage','V'),result('resistance','Loop resistance','Ω'),result('loss_w','Cable power loss','W')],calculate:v=>voltageDrop(n(v,'v'),n(v,'i'),n(v,'l'),n(v,'a'),n(v,'rho'))},
 {id:'resistor',name:'Resistor bank',symbol:'R',description:'Analyze identical resistors connected in series or parallel.',
 formula:'Rtotal = R / n (parallel) or R × n (series)    ·    P = V² / Rtotal',assumptions:'Ideal identical resistors. Real component ratings, cooling, wiring, and power-supply limits must be verified separately.',
 fields:[choice('mode','Connection','parallel',[['Parallel','parallel'],['Series','series']]),field('v','Applied voltage','V',5),field('r','Each resistor','Ω',.47),field('count','Resistor count','pcs',5)],
 results:[result('equivalent','Equivalent resistance','Ω'),result('current','Total current','A'),result('power','Total power','W'),result('per_resistor_w','Power per resistor','W')],calculate:v=>resistorBank(n(v,'v'),n(v,'r'),n(v,'count'),v.mode==='parallel')},
 {id:'battery',name:'Battery runtime',symbol:'±',description:'Estimate usable battery energy and runtime at a constant load.',
 formula:'E = V × Ah    ·    t = E × usable fraction × efficiency / load',assumptions:'Constant nominal voltage and load; excludes temperature, aging, BMS cutoffs and variable load. Not a battery-selection recommendation.',
 fields:[field('v','Nominal voltage','V',51.2),field('ah','Capacity','Ah',100),field('load','Load power','W',500),field('usable','Usable capacity','%',80),field('eff','System efficiency','%',90)],
 results:[result('runtime_h','Estimated runtime','h'),result('nominal_wh','Nominal energy','Wh'),result('delivered_wh','Delivered energy','Wh'),result('battery_current_a','Battery current','A')],calculate:v=>batteryRuntime(n(v,'v'),n(v,'ah'),n(v,'load'),n(v,'usable')/100,n(v,'eff')/100)},
];
export const defaults=(tool:Tool):Values=>Object.fromEntries(tool.fields.map(f=>[f.key,f.default]));
export const formatNumber=(value:number)=>new Intl.NumberFormat('en-US',{maximumSignificantDigits:6}).format(value);
