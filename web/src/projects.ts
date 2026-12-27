import type {Values} from './tools';
export type Entry={id:string;date:string;toolId:string;values:Values;result:Record<string,number>};
export type Project={id:string;name:string;notes:string;entries:Entry[]};
export function validateProjects(value:unknown,validEntry:(e:unknown)=>e is Entry):Project[]{
 if(!Array.isArray(value)||value.length>50)throw new Error('Invalid projects');
 const ids=new Set<string>();
 for(const p of value){
  if(!p||typeof p.id!=='string'||!p.id||p.id.length>100||ids.has(p.id)||typeof p.name!=='string'||!p.name.trim()||p.name.length>120||typeof p.notes!=='string'||p.notes.length>3000||!Array.isArray(p.entries)||p.entries.length>100||!p.entries.every(validEntry)||new Set(p.entries.map((e:Entry)=>e.id)).size!==p.entries.length)throw new Error('Invalid projects');
  ids.add(p.id);
 }
 return value as Project[];
}
