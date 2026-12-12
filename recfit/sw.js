// The RecFit phone app is retired. This worker removes the saved offline copy and steps aside.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>{e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith('recfit-'))await caches.delete(k);
  await self.clients.claim();
  for(const c of await self.clients.matchAll({type:'window'}))c.navigate(c.url).catch(()=>{});
  await self.registration.unregister();})())});
