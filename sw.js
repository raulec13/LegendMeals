// Legend Foods offline worker: the app always opens from the copy saved on the phone,
// then quietly checks for an update in the background when there is real internet.
const C='legend-foods-v35',F=['./','./index.html','./manifest.webmanifest','./icon-anchor.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))));self.clients.claim()});
function update(req){const ctl=new AbortController();const t=setTimeout(()=>ctl.abort(),8000);
 return fetch(req,{signal:ctl.signal,cache:'no-store'}).then(res=>{clearTimeout(t);
  // Only keep real copies of our own files: never a wifi sign-in page or a redirect.
  if(!(res.ok&&res.type==='basic'&&!res.redirected))return null;
  const ct=res.headers.get('content-type')||'',path=new URL(req.url).pathname;
  if(/\.png$/.test(path)){if(!ct.includes('image'))return null}else if(/manifest/.test(path)){if(!ct.includes('json')&&!ct.includes('manifest'))return null}
  else if(/\.js$/.test(path)){if(!ct.includes('javascript'))return null}
  // A page must really be Legend Foods, not a wifi sign-in page served at the same address.
  return res.clone().text().then(txt=>{if(/\.(html)?$|\/$/.test(path)||!/\./.test(path.split('/').pop())){if(!(txt.includes('id="app"')&&txt.includes('Legend Foods')))return null}
   const cp=res.clone();return caches.open(C).then(c=>c.put(req,cp)).then(()=>res)})}).catch(()=>{clearTimeout(t);return null})}
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 const isPage=e.request.mode==='navigate';const key=isPage?'./index.html':e.request;
 e.respondWith(caches.match(key,{ignoreSearch:true}).then(hit=>{const net=update(isPage?new Request('./index.html'):e.request);
  if(hit){e.waitUntil(net);return hit}
  return net.then(r=>r||caches.match('./index.html'))}))});
