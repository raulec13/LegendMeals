// RecFit offline worker.
// The app always opens from the copy saved on the phone, instantly, with or without internet.
// When there is a connection it quietly fetches the newest version in the background and
// tells the app, which reloads itself. Fonts are saved too, so the app looks the same offline.
const C='recfit-v7';
const F=['./','./index.html','./manifest.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png','./icon-mask.png'];
const FONTS='https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@400;500;600;700&display=swap';

self.addEventListener('install',e=>{e.waitUntil((async()=>{
  const c=await caches.open(C);
  // the app shell must be saved before this version takes over
  await c.addAll(F.map(u=>new Request(u,{cache:'reload'})));
  // fonts are a bonus: save them if the connection allows, never fail the install over them
  try{const r=await fetch(FONTS,{mode:'no-cors'});await c.put(FONTS,r);}catch(e){}
  await self.skipWaiting();})())});

self.addEventListener('activate',e=>{e.waitUntil((async()=>{
  const keep=await caches.open(C);
  // carry saved fonts over from the previous version so they survive updates made offline
  for(const k of await caches.keys()){if(k===C||!k.startsWith('recfit-'))continue;
    const old=await caches.open(k);for(const req of await old.keys()){if(!req.url.startsWith(self.registration.scope)&&!(await keep.match(req))){const r=await old.match(req);if(r)await keep.put(req,r);}}
    await caches.delete(k);}
  await self.clients.claim();})())});

async function tell(m){for(const c of await self.clients.matchAll({type:'window'}))c.postMessage(m)}

function fresh(req,isPage,ms){const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),ms||8000);
  return fetch(req,{signal:ctl.signal,cache:'no-store'}).then(async res=>{clearTimeout(t);
    const ok=res.ok||res.type==='opaque';if(!ok||res.redirected)return null;const cache=await caches.open(C);
    if(isPage){const txt=await res.clone().text();
      if(!txt.includes('id="app"')||!txt.includes('RecFit'))return null; // a wifi sign-in page, not the app: never save it
      const old=await cache.match('./index.html');const oldTxt=old?await old.text():null;
      await cache.put('./index.html',res.clone());if(oldTxt!==null&&oldTxt!==txt)tell({type:'updated'});return res;}
    await cache.put(req,res.clone());return res;}).catch(()=>{clearTimeout(t);return null})}

self.addEventListener('message',e=>{if(e.data==='check')e.waitUntil(fresh(new Request('./index.html'),true))});

self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const u=new URL(e.request.url);
  const font=/(^|\.)fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if(u.origin!==location.origin&&!font)return;
  if(u.origin===location.origin&&!u.pathname.includes('/recfit/'))return;
  // fonts: saved copy first, network only to fill the gap
  if(font){e.respondWith(caches.match(e.request).then(hit=>hit||fresh(e.request,false,5000).then(r=>r||new Response('',{status:504}))));return;}
  const isPage=e.request.mode==='navigate';
  // the connection check must really reach the internet, so it skips the saved copy
  if(u.searchParams.has('ping')){e.respondWith(fetch(e.request,{cache:'no-store'}).catch(()=>new Response('',{status:503})));return;}
  const key=isPage?'./index.html':e.request;
  e.respondWith(caches.match(key,{ignoreSearch:isPage}).then(hit=>{
    const net=fresh(isPage?new Request('./index.html'):e.request,isPage);
    if(hit){e.waitUntil(net);return hit;}
    return net.then(r=>r||(isPage?caches.match('./index.html'):null)).then(r=>r||new Response('',{status:504}));}));});
