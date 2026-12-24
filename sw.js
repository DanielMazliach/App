// Store only this app's static files. Balances and settings live outside this cache.
const CACHE='ft-shell-v2';
const root=new URL('./',self.location.href);
const page=new URL('index.html',root).href;
const assets=['icon-180.png','icon-512.png','manifest.webmanifest'].map(name=>new URL(name,root).href);
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll([page,...assets].map(url=>new Request(url,{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  await self.clients.claim();
  await caches.delete('ft-shell-v1');
})()));
self.addEventListener('fetch',event=>{
  const req=event.request,url=new URL(req.url);
  if(req.method!=='GET'||url.origin!==root.origin)return;
  url.search='';url.hash='';
  const isPage=url.href===root.href||url.href===page;
  if(!isPage&&!assets.includes(url.href))return;
  const key=isPage?page:url.href;
  // Always ask for fresh HTML, including when opened from the home screen.
  const network=fetch(req,isPage?{cache:'no-store'}:{}).catch(()=>null);
  event.waitUntil(network.then(async response=>{
    if(response&&response.ok&&!response.redirected){
      const copy=response.clone();
      const cache=await caches.open(CACHE);
      await cache.put(key,copy);
    }
  }).catch(()=>{}));
  event.respondWith(network.then(async response=>{
    if(response&&response.ok)return response;
    const cache=await caches.open(CACHE);
    return (await cache.match(key))||response||Response.error();
  }));
});
