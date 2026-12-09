// RecFit offline worker: the app opens from the copy saved on the phone, then quietly
// fetches the latest version when there is internet and tells the app it updated.
const C='recfit-v6',F=['./','./index.html','./manifest.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('recfit-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
async function tell(m){for(const c of await self.clients.matchAll({type:'window'}))c.postMessage(m)}
function fresh(req,isPage){const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),8000);
 return fetch(req,{signal:ctl.signal,cache:'no-store'}).then(async res=>{clearTimeout(t);
  if(!res.ok||res.redirected)return null;const cache=await caches.open(C);
  if(isPage){const txt=await res.clone().text();if(!txt.includes('id="app"')||!txt.includes('RecFit'))return null; // never cache a wifi sign-in page
   const old=await cache.match('./index.html');const oldTxt=old?await old.text():null;await cache.put('./index.html',res.clone());if(oldTxt!==null&&oldTxt!==txt)tell({type:'updated'});return res}
  await cache.put(req,res.clone());return res}).catch(()=>{clearTimeout(t);return null})}
self.addEventListener('message',e=>{if(e.data==='check')e.waitUntil(fresh(new Request('./index.html'),true))});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const u=new URL(e.request.url);
 const fonts=/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);if(u.origin!==location.origin&&!fonts)return;
 if(u.origin===location.origin&&!u.pathname.includes('/recfit/'))return;
 const isPage=e.request.mode==='navigate';const key=isPage?'./index.html':e.request;
 e.respondWith(caches.match(key,{ignoreSearch:isPage}).then(hit=>{const net=fresh(isPage?new Request('./index.html'):e.request,isPage);
  if(hit){e.waitUntil(net);return hit}return net.then(r=>r||(isPage?caches.match('./index.html'):Response.error()))}))});
