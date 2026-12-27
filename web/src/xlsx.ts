/** Minimal XLSX writer: one worksheet, UTF-8 inline text, numerical cells, ZIP store. No external service. */
const encoder=new TextEncoder();
const esc=(s:string)=>s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const crc32=(data:Uint8Array)=>{let crc=0xffffffff;for(const byte of data){crc^=byte;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}return (crc^0xffffffff)>>>0;};
function zip(files:Record<string,string>){
 const chunks:Uint8Array[]=[],central:Uint8Array[]=[];let offset=0,size=0;
 for(const [name,content] of Object.entries(files)){
  const key=encoder.encode(name),body=encoder.encode(content),crc=crc32(body);
  const local=new Uint8Array(30+key.length),l=new DataView(local.buffer);l.setUint32(0,0x04034b50,true);l.setUint16(4,20,true);l.setUint16(6,0x800,true);l.setUint32(14,crc,true);l.setUint32(18,body.length,true);l.setUint32(22,body.length,true);l.setUint16(26,key.length,true);local.set(key,30);
  const directory=new Uint8Array(46+key.length),d=new DataView(directory.buffer);d.setUint32(0,0x02014b50,true);d.setUint16(4,20,true);d.setUint16(6,20,true);d.setUint16(8,0x800,true);d.setUint32(16,crc,true);d.setUint32(20,body.length,true);d.setUint32(24,body.length,true);d.setUint16(28,key.length,true);d.setUint32(42,offset,true);directory.set(key,46);
  chunks.push(local,body);central.push(directory);offset+=local.length+body.length;size+=directory.length;
 }
 const footer=new Uint8Array(22),f=new DataView(footer.buffer);f.setUint32(0,0x06054b50,true);f.setUint16(8,central.length,true);f.setUint16(10,central.length,true);f.setUint32(12,size,true);f.setUint32(16,offset,true);
 const data=new Uint8Array(offset+size+22);let cursor=0;for(const c of [...chunks,...central,footer]){data.set(c,cursor);cursor+=c.length;}return data;
}
function col(i:number){let s='';for(i++;i>0;i=Math.floor((i-1)/26))s=String.fromCharCode(65+(i-1)%26)+s;return s;}
export function workbook(rows:string[][]){
 const xml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
 const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main',rels='http://schemas.openxmlformats.org/package/2006/relationships',doc='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
 const body=rows.map((row,i)=>`<row r="${i+1}">${row.map((v,j)=>{const ref=col(j)+(i+1);const numeric=/^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:e[-+]?\d+)?$/i.test(v)&&Number.isFinite(Number(v));return numeric?`<c r="${ref}"><v>${Number(v)}</v></c>`:`<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${esc(v)}</t></is></c>`;}).join('')}</row>`).join('');
 return zip({
 '[Content_Types].xml':xml+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
 '_rels/.rels':xml+`<Relationships xmlns="${rels}"><Relationship Id="rId1" Type="${doc}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
 'xl/workbook.xml':xml+`<workbook xmlns="${ns}" xmlns:r="${doc}"><sheets><sheet name="NIO Report" sheetId="1" r:id="rId1"/></sheets></workbook>`,
 'xl/_rels/workbook.xml.rels':xml+`<Relationships xmlns="${rels}"><Relationship Id="rId1" Type="${doc}/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`,
 'xl/worksheets/sheet1.xml':xml+`<worksheet xmlns="${ns}"><cols><col min="1" max="6" width="25" customWidth="1"/></cols><sheetData>${body}</sheetData></worksheet>`
 });
}
export function downloadXlsx(rows:string[][],filename:string){const bytes=workbook(rows);const blob=new Blob([bytes.buffer as ArrayBuffer],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
