const prefix='optica:'+self.registration.scope+':',current=prefix+'dfb0bd6149c07b';
const files=["icon-192.png","icon-512.png","manifest.webmanifest","studio.css","studio.js","index.html"],url=name=>new URL(name,self.registration.scope).href;
async function ready(id){
 const store=await caches.open(id);
 for(const name of files)if(!await store.match(url(name)))return false;
 return true
}
self.addEventListener('install',ev=>ev.waitUntil((async()=>{
 const c=await caches.open(current);
 try{
 await c.addAll(files.map(f=>new Request(url(f),{cache:'reload'})));
 if(!await ready(current))throw Error('Incomplete local cache')
 }catch(error){await caches.delete(current);throw error}
})()));
self.addEventListener('activate',ev=>ev.waitUntil((async()=>{
 const keys=(await caches.keys()).filter(k=>k.startsWith(prefix)&&k!==current&&k!==prefix+'selection');
 for(const k of keys.slice(0,-1))await caches.delete(k);
 await caches.delete(prefix+'selection');await self.clients.claim()
})()));
async function selected(){
 const item=await (await caches.open(prefix+'selection')).match(url('choice'));
 return item?await item.text():current
}
self.addEventListener('fetch',ev=>{
 const u=new URL(ev.request.url);if(ev.request.method!=='GET'||!u.href.startsWith(self.registration.scope))return;
 const path=u.pathname.slice(new URL(self.registration.scope).pathname.length)||'index.html';
 if(!files.includes(path))return;
 ev.respondWith((async()=>{
  const c=await caches.open(await selected());
  return await c.match(url(path))||fetch(ev.request)
 })())
});
self.addEventListener('message',ev=>{
 if(ev.data==='activate'){ev.waitUntil(self.skipWaiting());return}
 if(!ev.ports[0])return;
 ev.waitUntil((async()=>{
  const old=(await caches.keys()).filter(k=>k.startsWith(prefix)&&k!==current&&k!==prefix+'selection').at(-1);
  if(ev.data==='switch'){
   const next=(await selected())===current?old:current;
   if(next&&await ready(next))await (await caches.open(prefix+'selection')).put(url('choice'),new Response(next))
  }
  const k=await selected();
  ev.ports[0].postMessage({text:(await ready(k)?'Offline cache complete · ':'Incomplete cache · ')+k.slice(prefix.length),alternate:!!old&&await ready(old),previous:k!==current})
 })())
})
