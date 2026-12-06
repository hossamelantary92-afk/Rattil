const CACHE='rattil-v723';
const PAGES='rattil-mushaf-e917d152-v1';
const LIMIT=24;
const CORE=['./','./index.html','./manifest.json','./icon.svg','./shamarly-page-map.json'];
const OPTIONAL=['./pdfjs/pdf.min.mjs','./pdfjs/pdf.worker.min.mjs','./shamarly-ayah-coordinates.json','./rattil-highlight-combined.json','./rattil-continuations-experimental.json','./rattil-first-fragments.txt','./rattil-nine-fragments.txt'];
const allowed=new Set([...CORE,...OPTIONAL].map(x=>new URL(x,self.registration.scope).href));
const manifest=new URL('./mushaf-pages/manifest.json',self.registration.scope).href;
let trimQueue=Promise.resolve();
function trim(c){trimQueue=trimQueue.catch(()=>{}).then(async()=>{const keys=(await c.keys()).filter(k=>k.url!==manifest);for(const key of keys.slice(0,Math.max(0,keys.length-LIMIT)))await c.delete(key)});return trimQueue}
self.addEventListener('install',e=>{e.waitUntil((async()=>{const c=await caches.open(CACHE);await c.addAll(CORE);await Promise.allSettled(OPTIONAL.map(x=>c.add(x)));await self.skipWaiting()})())});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>/^rattil-v\d+$/.test(k)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==self.location.origin||r.headers.has('range'))return;
if(r.mode==='navigate'&&r.url.startsWith(self.registration.scope)){e.respondWith((async()=>{try{const res=await fetch(r);return res.ok?res:await caches.match('./index.html')||res}catch{return await caches.match('./index.html')||Response.error()}})());return}
const relative=r.url.startsWith(self.registration.scope)?r.url.slice(self.registration.scope.length):'';
if(r.url===manifest||/^mushaf-pages\/(?:00[1-9]|0[1-9]\d|[1-4]\d\d|5[01]\d|52[0-3])\.webp$/.test(relative)){
e.respondWith((async()=>{const c=await caches.open(PAGES);const hit=await c.match(r);if(hit)return hit;const res=await fetch(r);const type=res.headers.get('content-type')||'';if(res.ok&&res.type==='basic'&&(r.url===manifest?/json/i.test(type):/image\/webp/i.test(type)))try{await c.put(r,res.clone());await trim(c)}catch{}return res})());return}
if(!allowed.has(r.url))return;e.respondWith((async()=>{const c=await caches.open(CACHE);try{const res=await fetch(r);if(res.ok&&res.type==='basic')try{await c.put(r,res.clone())}catch{}return res}catch{return await c.match(r)||Response.error()}})())});
