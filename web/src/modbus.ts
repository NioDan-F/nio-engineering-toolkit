export type ReadRequest={unit:number;fn:3|4;address:number;count:number};
export function validateRead(r:ReadRequest){
 if(!Number.isInteger(r.unit)||r.unit<1||r.unit>247)throw new Error('Unit ID must be an integer from 1 to 247.');
 if(r.fn!==3&&r.fn!==4)throw new Error('Only read functions 03 and 04 are supported.');
 if(!Number.isInteger(r.address)||r.address<0||r.address>65535)throw new Error('Address must be an integer from 0 to 65535.');
 if(!Number.isInteger(r.count)||r.count<1||r.count>125||r.address+r.count>65536)throw new Error('Invalid register count or address range.');
}
export function crc16(data:Uint8Array){let crc=0xffff;for(const b of data){crc^=b;for(let i=0;i<8;i++)crc=(crc&1)?(crc>>>1)^0xa001:crc>>>1;}return crc;}
function payload(r:ReadRequest){validateRead(r);return [r.unit,r.fn,r.address>>>8,r.address&255,r.count>>>8,r.count&255];}
export function rtuRequest(r:ReadRequest){const p=payload(r),crc=crc16(Uint8Array.from(p));return Uint8Array.from([...p,crc&255,crc>>>8]);}
export function tcpRequest(r:ReadRequest,transaction=1){const p=payload(r);if(!Number.isInteger(transaction)||transaction<0||transaction>65535)throw new Error('Invalid transaction ID.');return Uint8Array.from([transaction>>>8,transaction&255,0,0,0,p.length,...p]);}
export function parseRtuResponse(r:ReadRequest,data:Uint8Array){
 validateRead(r);
 if(data.length<5)throw new Error('Incomplete response.');
 const crc=crc16(data.subarray(0,-2));if(data[data.length-2]!== (crc&255)||data[data.length-1]!==crc>>>8)throw new Error('CRC mismatch.');
 if(data[0]!==r.unit)throw new Error('Unexpected unit ID.');
 if(data[1]===(r.fn|0x80))throw new Error('Modbus exception '+data[2]+'.');
 if(data[1]!==r.fn||data[2]!==r.count*2||data.length!==r.count*2+5)throw new Error('Unexpected response function or length.');
 return Array.from({length:r.count},(_,i)=>(data[3+2*i]<<8)|data[4+2*i]);
}
export function hex(data:Uint8Array){return Array.from(data,b=>b.toString(16).padStart(2,'0').toUpperCase()).join(' ');}
export function parseHex(value:string){const s=value.trim().replace(/\s+/g,'');if(!s||s.length%2||!/^[0-9a-f]+$/i.test(s))throw new Error('Enter complete hexadecimal bytes.');return Uint8Array.from(s.match(/../g)!.map(x=>parseInt(x,16)));}
interface SerialPortLike{open(options:{baudRate:number;dataBits:8;stopBits:1|2;parity:'none'|'even'|'odd'}):Promise<void>;readable:ReadableStream<Uint8Array>|null;writable:WritableStream<Uint8Array>|null;close():Promise<void>;}
type SerialApi={requestPort():Promise<SerialPortLike>};
export function getSerial():SerialApi|undefined{return (navigator as Navigator&{serial?:SerialApi}).serial;}
export async function readSerial(r:ReadRequest,baudRate:number,parity:'none'|'even'|'odd',stopBits:1|2){
 const request=rtuRequest(r),serial=getSerial();if(!serial)throw new Error('Web Serial is unavailable in this browser.');
 const port=await serial.requestPort();let opened=false;let reader:ReadableStreamDefaultReader<Uint8Array>|undefined;let timer:ReturnType<typeof setTimeout>|undefined;
 try{
  await port.open({baudRate,dataBits:8,parity,stopBits});opened=true;
  if(!port.readable||!port.writable)throw new Error('Serial port unavailable.');
  reader=port.readable.getReader();
  const writer=port.writable.getWriter();try{await writer.write(request);}finally{writer.releaseLock();}
  const currentReader=reader;
  const receive=async()=>{let bytes:number[]=[];while(true){
   const {value,done}=await currentReader.read();if(done)throw new Error('Serial port disconnected.');
   if(value)bytes=bytes.concat(Array.from(value));
   const length=bytes.length>=2&&bytes[1]===(r.fn|0x80)?5:r.count*2+5;
   if(bytes.length>=length)return Uint8Array.from(bytes);
  }};
  const response=await Promise.race([receive(),new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(new Error('Response timeout (2 seconds).')),2000);})]);
  return {response,registers:parseRtuResponse(r,response)};
 }finally{if(timer)clearTimeout(timer);if(reader){try{await reader.cancel();}catch{/* disconnected */}reader.releaseLock();}if(opened)await port.close();}
}
