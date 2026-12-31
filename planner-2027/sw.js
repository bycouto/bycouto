// Guarda o app e todas as páginas para uso sem internet. V e arquivos.js são gerados por tools/pacote.js.
const V = 'planner-2027-0';
importScripts('arquivos.js');   // ARQUIVOS: [caminho, sha-256]
const hex = b => Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join('');
// Aproveita o que já está no aparelho e baixa só o que mudou; o que baixou fica, então uma atualização interrompida continua de onde parou.
async function take(c, old, u, h) {
  for (const k of [c, ...old]) { const r = await k.match(u); if (!r) continue; const b = await r.arrayBuffer(); if (hex(await crypto.subtle.digest('SHA-256', b)) !== h) continue; if (k !== c) await c.put(u, new Response(b, { headers: { 'Content-Type': r.headers.get('Content-Type') || '' } })); return; }
  for (let i = 0; ; i++) try { const r = await fetch(u, { cache: 'no-cache' }); if (!r.ok) throw Error(r.status + ' ' + u); return await c.put(u, new Response(await r.arrayBuffer(), { headers: { 'Content-Type': r.headers.get('Content-Type') || '' } })); }
  catch (e) { if (i > 2) throw e; await new Promise(f => setTimeout(f, 800 << i)); }
}
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(V), old = await Promise.all((await caches.keys()).filter(k => k.startsWith('planner-2027-') && k !== V).map(k => caches.open(k))), q = ARQUIVOS.slice();
  await Promise.all(Array.from({ length: 6 }, async () => { let f; while (f = q.shift()) await take(c, old, ...f); }));
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('planner-2027-') && k !== V) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => { if (e.request.method === 'GET' && e.request.url.startsWith(self.location.origin)) e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request))); });
