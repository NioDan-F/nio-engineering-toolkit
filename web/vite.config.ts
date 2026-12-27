import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { createHash } from 'node:crypto';
export default defineConfig({
 plugins: [react(),{
  name:'nio-offline-cache',
  apply:'build',
  generateBundle(_opts,bundle){
   const files=Object.keys(bundle).filter(n=>!n.endsWith('.map'));
   const version=createHash('sha256').update(files.join('|')).digest('hex').slice(0,12);
   const precache=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png',...files.map(f=>'./'+f)];
   this.emitFile({type:'asset',fileName:'sw.js',source:
  `const CACHE='nio-v0150-${version}';
const FILES=${JSON.stringify([...new Set(precache)])};
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('nio-v')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',event=>{const u=new URL(event.request.url);if(event.request.method!=='GET'||u.origin!==self.location.origin||!u.href.startsWith(self.registration.scope))return;
event.respondWith((async()=>{const cache=await caches.open(CACHE);if(event.request.mode==='navigate'){try{const response=await fetch(event.request);if(response.ok)await cache.put('./index.html',response.clone());return response;}catch{return await cache.match('./index.html')||Response.error();}}
const hit=await cache.match(event.request);if(hit)return hit;return fetch(event.request);})());});`});
  }}],
 base:'./',
});
