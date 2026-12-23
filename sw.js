// Legend Foods offline worker: the app always opens from the copy saved on the phone.
// When there is real internet it quietly fetches the latest version and tells the app to refresh.
const C='legend-foods-v111',F=['./','./index.html','./manifest.webmanifest','./icon-anchor.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('legend-foods-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
async function tell(msg){for(const c of await self.clients.matchAll({type:'window'}))c.postMessage(msg)}
function update(req){const ctl=new AbortController();const t=setTimeout(()=>ctl.abort(),8000);
 return fetch(req,{signal:ctl.signal,cache:'no-store'}).then(async res=>{clearTimeout(t);
  if(!(res.ok&&res.type==='basic'&&!res.redirected))return null;
  const ct=res.headers.get('content-type')||'',path=new URL(req.url).pathname,last=path.split('/').pop();
  if(/\.png$/.test(path)){if(!ct.includes('image'))return null}else if(/manifest/.test(path)){if(!ct.includes('json')&&!ct.includes('manifest'))return null}
  else if(/\.js$/.test(path)){if(!ct.includes('javascript'))return null}
  const isPage=/\.html$/.test(path)||!/\./.test(last);const txt=await res.clone().text();
  // A page must really be Legend Foods, never a wifi sign-in page served at the same address.
  if(isPage&&!(txt.includes('id="app"')&&txt.includes('Legend Foods')))return null;
  const cache=await caches.open(C),old=await cache.match(req,{ignoreSearch:true});const oldTxt=old?await old.text():null;
  await cache.put(req,res.clone());if(isPage&&oldTxt!==null&&oldTxt!==txt)tell({type:'updated'});return res}).catch(()=>{clearTimeout(t);return null})}
self.addEventListener('message',e=>{if(e.data==='check')e.waitUntil(update(new Request('./index.html')))});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 if(u.pathname.includes('/recfit/'))return; // RecFit has its own offline worker
 const isPage=e.request.mode==='navigate';const key=isPage?'./index.html':e.request;
 e.respondWith(caches.match(key,{ignoreSearch:true}).then(hit=>{const net=update(isPage?new Request('./index.html'):e.request);
  if(hit){e.waitUntil(net);return hit}
  return net.then(r=>r||caches.match('./index.html'))}))});
