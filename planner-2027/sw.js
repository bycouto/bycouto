// Guarda o app e todas as páginas para uso sem internet. Mude V ao atualizar.
const V = 'planner-2027-v1';
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(V), p = await (await fetch('planner.json')).json();
  await c.addAll(['./', 'app.css', 'store.js', 'fflate.js', 'app.js', 'planner.json', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png', ...p.pages.flatMap(x => [x.img, x.thumb])]);
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('planner-2027-') && k !== V) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => { if (e.request.method === 'GET') e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request))); });
