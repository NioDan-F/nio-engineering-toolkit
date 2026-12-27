import {useState,useRef,useEffect} from 'react';
export type Tr=(en:string,vi:string)=>string;
export function useDesign<T>(initial:()=>T){
 const [value,setValue]=useState(initial),[past,setPast]=useState<T[]>([]),[future,setFuture]=useState<T[]>([]);
 const current=useRef(value);current.current=value;const gesture=useRef<T|null>(null);
 const commit=(next:T)=>{setPast(p=>[...p,current.current].slice(-40));setFuture([]);current.current=next;setValue(next)};
 const begin=()=>{gesture.current=current.current;};
 const update=(next:T)=>{current.current=next;setValue(next)};
 const end=()=>{if(gesture.current&&gesture.current!==current.current){const before=gesture.current;setPast(p=>[...p,before].slice(-40));setFuture([]);}gesture.current=null;};
 const undo=()=>{if(!past.length)return;const prior=past.at(-1)!;setFuture(f=>[current.current,...f]);setPast(p=>p.slice(0,-1));update(prior)};
 const redo=()=>{if(!future.length)return;const next=future[0];setPast(p=>[...p,current.current]);setFuture(f=>f.slice(1));update(next)};
 return {value,commit,begin,update,end,undo,redo,canUndo:past.length>0,canRedo:future.length>0};
}
export function DesignToolbar<T>({id,t,value,valid,load,undo,redo,canUndo,canRedo,reset}:{id:string;t:Tr;value:T;valid:(x:unknown)=>x is T;load:(x:T)=>void;undo:()=>void;redo:()=>void;canUndo:boolean;canRedo:boolean;reset:()=>void}){
 type Saved={name:string;design:T};
 const key='nio.studio.'+id+'.v1';
 const read=():Saved[]=>{try{const x=JSON.parse(localStorage.getItem(key)??'[]');return Array.isArray(x)?x.filter(p=>p&&typeof p.name==='string'&&valid(p.design)).slice(0,20):[]}catch{return []}};
 const [saved,setSaved]=useState(read),[name,setName]=useState(''),[selected,setSelected]=useState(''),[status,setStatus]=useState('');
 useEffect(()=>{setStatus('')},[id]);
 const save=()=>{if(!name.trim()||!valid(value))return;const n=name.trim().slice(0,80),next=[...saved.filter(x=>x.name!==n),{name:n,design:value}].slice(-20);try{localStorage.setItem(key,JSON.stringify(next));setSaved(next);setSelected(n);setStatus(t('Saved on this device.','Đã lưu trên thiết bị.'))}catch{setStatus(t('Storage unavailable. Export JSON instead.','Không lưu được. Hãy xuất JSON.'))}};
 const download=()=>{if(!valid(value))return;const url=URL.createObjectURL(new Blob([JSON.stringify({format:'nio-studio-v1',studio:id,design:value},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='nio-'+id+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
 const imported=async(f:File|undefined)=>{if(!f)return;try{if(f.size>1000000)throw Error();const x=JSON.parse(await f.text());if(x.format!=='nio-studio-v1'||x.studio!==id||!valid(x.design))throw Error();load(x.design);setStatus(t('Design imported.','Đã nhập thiết kế.'))}catch{setStatus(t('Invalid design file.','File thiết kế không hợp lệ.'))}};
 return <div className="studioToolbar noPrint"><div className="toolbarGroup"><button className="secondary" disabled={!canUndo} onClick={undo} title="Undo">↶ {t('Undo','Hoàn tác')}</button><button className="secondary" disabled={!canRedo} onClick={redo} title="Redo">↷ {t('Redo','Làm lại')}</button><button className="secondary" onClick={reset}>{t('Reset','Mẫu mặc định')}</button></div><div className="toolbarGroup"><input aria-label={t('Design name','Tên thiết kế')} value={name} maxLength={80} placeholder={t('Design name','Tên thiết kế')} onChange={e=>setName(e.target.value)}/><button className="primary" disabled={!name.trim()||!valid(value)} onClick={save}>{t('Save','Lưu')}</button><select aria-label={t('Saved designs','Thiết kế đã lưu')} value={selected} onChange={e=>setSelected(e.target.value)}><option value="">{t('Saved designs','Thiết kế đã lưu')}</option>{saved.map(x=><option key={x.name}>{x.name}</option>)}</select><button className="secondary" disabled={!saved.some(x=>x.name===selected)} onClick={()=>{const x=saved.find(x=>x.name===selected);if(x)load(x.design)}}>{t('Open','Mở')}</button><button className="secondary" onClick={download} disabled={!valid(value)}>JSON ↓</button><label className="fileButton secondary">JSON ↑<input type="file" accept=".json" aria-label={t('Import design','Nhập thiết kế')} onChange={e=>{void imported(e.target.files?.[0]);e.target.value=''}}/></label></div>{status&&<p className="muted" role="status">{status}</p>}</div>;
}
