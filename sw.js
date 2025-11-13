self.addEventListener('install',e=>{
  self.skipWaiting();
  e.waitUntil(caches.open('tg-cache-v5').then(c=>c.addAll([
    '/',
    '/index.html',
    '/styles.css',
    '/app.js',
    '/manifest.json'
  ])));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!=='tg-cache-v5').map(k=>caches.delete(k)))));
  self.clients && self.clients.claim && self.clients.claim();
});
self.addEventListener('fetch',e=>{
  e.respondWith(caches.match(e.request).then(res=>res||fetch(e.request)));
});

