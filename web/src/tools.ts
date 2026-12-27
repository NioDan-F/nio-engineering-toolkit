import {acPower,batteryRuntime,ohmsLaw,parseNumber,resistorBank,voltageDrop,solarYield,lighting,shaftPower,gearDrive,hydraulicCylinder,motorCurrent,powerCorrection,transformerCurrent,scaleCurrent,type Quantity} from './calculations';
export type Values = Record<string,string>;
type Field = {key:string;label:string;unit?:string;default:string;options?:{label:string;value:string}[]};
type Result = {key:string;label:string;unit:string};
export type Tool = {category?:string;id:string;name:string;symbol:string;description:string;formula:string;assumptions:string;fields:Field[];results:Result[];calculate:(v:Values)=>Record<string,number>};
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
 {id:'solar',category:'Energy & lighting',name:'Solar PV yield',symbol:'☀',description:'Estimate daily photovoltaic energy from array power and peak sun hours.',
 formula:'Eday = Parray × PSH × PR',assumptions:'Uses user-supplied peak sun hours and performance ratio. Not an inverter, string voltage or protection design. Monthly output assumes 30 identical days.',
 fields:[field('p','Panel rated power','W',650),field('count','Panel count','pcs',10),field('sun','Peak sun hours','h/day',4.5),field('pr','Performance ratio','%',80)],
 results:[result('array_kw','Array rated power','kWp'),result('daily_kwh','Daily energy','kWh'),result('monthly_kwh','30-day energy','kWh')],calculate:v=>solarYield(n(v,'p'),n(v,'count'),n(v,'sun'),n(v,'pr')/100)},
 {id:'lighting',category:'Energy & lighting',name:'Lighting estimate',symbol:'✳',description:'Estimate luminaire quantity using the average lumen method.',
 formula:'N = ceil(E × A / (Φ × UF × MF))',assumptions:'Average maintained illuminance only. UF and MF must be justified from photometry and room conditions. Verify uniformity, glare, mounting height and standards separately in DIALux or equivalent.',
 fields:[field('area','Floor area','m²',4100),field('lux','Target illuminance','lx',200),field('lm','Lumens per fixture','lm',30000),field('uf','Utilization factor','%',60),field('mf','Maintenance factor','%',80),field('w','Power per fixture','W',200)],
 results:[result('count','Fixture estimate','pcs'),result('avg_lux','Estimated average','lx'),result('power_kw','Installed power','kW'),result('installed_lm','Total rated lumens','lm')],calculate:v=>lighting(n(v,'area'),n(v,'lux'),n(v,'lm'),n(v,'uf')/100,n(v,'mf')/100,n(v,'w'))},
 {id:'shaft',category:'Mechanical',name:'Shaft power',symbol:'τ',description:'Convert shaft torque and rotational speed into mechanical power.',
 formula:'P = T × 2π × n / 60',assumptions:'Steady shaft speed and torque, excluding drive losses. Not a motor or shaft strength sizing recommendation.',
 fields:[field('torque','Torque','N·m',100),field('rpm','Rotational speed','rpm',1450)],
 results:[result('power_kw','Mechanical power','kW'),result('angular_speed','Angular speed','rad/s')],calculate:v=>shaftPower(n(v,'torque'),n(v,'rpm'))},
 {id:'gear',category:'Mechanical',name:'Gear ratio',symbol:'⚙',description:'Calculate ideal output speed for a simple gear pair.',
 formula:'Ratio = Zdriven / Zdriver    ·    nout = nin / Ratio',assumptions:'Single external gear pair, magnitude of speed only. Does not assess tooth strength, backlash, lubrication or load.',
 fields:[field('driver','Driver teeth','pcs',20),field('driven','Driven teeth','pcs',60),field('rpm','Input speed','rpm',1450)],
 results:[result('ratio','Reduction ratio',':1'),result('output_rpm','Output speed','rpm')],calculate:v=>gearDrive(n(v,'driver'),n(v,'driven'),n(v,'rpm'))},
 {id:'hydraulic',category:'Mechanical',name:'Hydraulic cylinder',symbol:'↔',description:'Estimate ideal cylinder extension and retraction force and speed.',
 formula:'F = p × A    ·    v = Q / A',assumptions:'Ideal double-acting cylinder with equal pressure and flow inputs, no friction or pressure loss. Verify working pressure, load holding, buckling and relief settings independently.',
 fields:[field('bore','Bore diameter','mm',80),field('rod','Rod diameter','mm',45),field('p','Pressure','bar',150),field('flow','Flow rate','L/min',20)],
 results:[result('extend_kn','Extension force','kN'),result('retract_kn','Retraction force','kN'),result('extend_mm_s','Extension speed','mm/s'),result('retract_mm_s','Retraction speed','mm/s'),result('hydraulic_kw','Hydraulic power','kW')],calculate:v=>hydraulicCylinder(n(v,'bore'),n(v,'rod'),n(v,'p'),n(v,'flow'))},
 {id:'motor',name:'Motor current',symbol:'M',description:'Estimate running current from shaft power, efficiency and power factor.',
 formula:'I = 1000 × Pout(kW) / (η × PF × V × k), k = √3 (3φ) or 1 (1φ)',assumptions:'Rated steady-state estimate only; not starting current, breaker or cable selection.',
 fields:[choice('phase','System','three',[['Single-phase','single'],['Three-phase (balanced)','three']]),field('kw','Mechanical power','kW',15),field('v','RMS voltage','V',400),field('pf','Power factor','0–1',.85),field('eff','Efficiency','%',90)],
 results:[result('current','Line current RMS','A'),result('input_kw','Input power','kW'),result('kva','Apparent power','kVA'),result('loss_kw','Estimated losses','kW')],calculate:v=>motorCurrent(n(v,'kw'),n(v,'v'),n(v,'pf'),n(v,'eff')/100,v.phase==='three')},
 {id:'correction',name:'Power factor correction',symbol:'φ',description:'Estimate reactive compensation for an inductive load.',
 formula:'Qc = P × (tan arccos PF₁ − tan arccos PF₂)',assumptions:'Sinusoidal inductive load; theoretical compensation only. Harmonics, resonance and equipment selection require separate study.',
 fields:[field('kw','Active power','kW',100),field('initial','Initial power factor','0–1',.75),field('target','Target power factor','0–1',.95)],
 results:[result('kvar','Compensation','kvar'),result('before_kva','Before correction','kVA'),result('after_kva','After correction','kVA')],calculate:v=>powerCorrection(n(v,'kw'),n(v,'initial'),n(v,'target'))},
 {id:'transformer',name:'Transformer current',symbol:'T',description:'Estimate nominal primary and secondary line current.',
 formula:'I = 1000 × S(kVA) / (V × k), k = √3 (3φ) or 1 (1φ)',assumptions:'Ideal rated apparent power and balanced line-to-line voltages for three phase; not fault current or protection sizing.',
 fields:[choice('phase','System','three',[['Single-phase','single'],['Three-phase (balanced)','three']]),field('kva','Apparent power','kVA',100),field('v1','Primary voltage','V',22000),field('v2','Secondary voltage','V',400)],
 results:[result('primary_a','Primary current','A'),result('secondary_a','Secondary current','A'),result('ratio','Voltage ratio',':1')],calculate:v=>transformerCurrent(n(v,'kva'),n(v,'v1'),n(v,'v2'),v.phase==='three')},
 {id:'scaling',category:'Utilities',name:'4–20 mA scaling',symbol:'↗',description:'Convert a current signal into a linear process value.',
 formula:'PV = min + (I − 4) / 16 × (max − min)',assumptions:'Linear, in-range signal only. Measurement units follow the entered range.',
 fields:[field('ma','Signal current','mA',12),field('min','Range minimum','',0),field('max','Range maximum','',100)],
 results:[result('value','Process value',''),result('percent','Signal percentage','%')],calculate:v=>scaleCurrent(n(v,'ma'),n(v,'min'),n(v,'max'))},
];
export const defaults=(tool:Tool):Values=>Object.fromEntries(tool.fields.map(f=>[f.key,f.default]));
export const formatNumber=(value:number)=>new Intl.NumberFormat('en-US',{maximumSignificantDigits:6}).format(value);
