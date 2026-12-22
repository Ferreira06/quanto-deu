const V="quantodeu-v1";
const FB="https://www.gstatic.com/firebasejs/13.5.1/";
const ARQ=["./","index.html","nuvem.js","pdf.js","pdf.worker.js","manifest.webmanifest","icon-192.png","icon-512.png",FB+"firebase-app.js",FB+"firebase-auth.js",FB+"firebase-firestore.js"];
self.addEventListener("install",e=>e.waitUntil(caches.open(V).then(c=>c.addAll(ARQ)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==V).map(n=>caches.delete(n)))).then(()=>clients.claim())));
self.addEventListener("fetch",e=>{
  const u=new URL(e.request.url),meu=u.origin===location.origin,fb=u.href.startsWith(FB);
  if(e.request.method!=="GET"||!(meu||fb))return;
  const rede=()=>fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(V).then(x=>x.put(e.request,c))}return r});
  // arquivos do app: rede primeiro, para receber atualizações; SDK com versão fixa: cache primeiro
  e.respondWith(fb?caches.match(e.request).then(r=>r||rede()):rede().catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
