'use strict';
/* Armazenamento: grava primeiro neste aparelho (IndexedDB) e depois na conta (db do Claude, área privada).
   Registro local: { items, rev, base, dirty }. base = última versão da conta que este aparelho conhece.
   Há duas contas possíveis: a do Claude (connect) e a do BK Planner (join, com conta.js).
   Na do Claude: um cabeçalho { rev, base, n, slot, z } por página e pedaços de até 180 KB, gravados em dois
   espaços alternados: o cabeçalho só muda depois que todos os pedaços novos chegaram. */
const Store = (() => {
  const mem = new Map(), heads = new Map(), queue = new Set(), seen = new Set();
  const local = new Set(); let lt = 0, dev = '', idb = null, col = null, chunks = null, timer = 0, busy = false, wait = 0, onRemote = () => {}, onState = () => {}, state = 'local';
  const setState = s => { if (s !== state) { state = s; onState(s); } };
  const RESCUE = 'planner-2027-resgate';
  const opened = new Promise(ok => { try { const r = indexedDB.open('planner-2027', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => { idb = r.result; ok(); }; r.onerror = r.onblocked = () => ok(); } catch { ok(); } });
  const run = (mode, fn) => new Promise((ok, no) => { const t = idb.transaction('kv', mode), q = fn(t.objectStore('kv')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); });
  const ready = opened.then(async () => { try { const o = JSON.parse(localStorage.getItem(RESCUE)); if (!o) return;
    for (const k in o) { const v = idb && await run('readonly', s => s.get(k)); if (!v || v.rev < o[k].rev) { if (idb) await run('readwrite', s => s.put(o[k], k)); else mem.set(k, o[k]); } } if (idb) localStorage.removeItem(RESCUE); } catch {} });
  async function get(k) { await ready; if (mem.has(k)) return mem.get(k); if (!idb) return; const v = await run('readonly', s => s.get(k)).catch(() => undefined); if (v !== undefined && !mem.has(k)) mem.set(k, v); return mem.get(k); }
  async function put(k, v) { mem.set(k, v); await ready; if (idb) await run('readwrite', s => s.put(v, k)).catch(() => {}); }
  async function del(k) { mem.delete(k); await ready; if (idb) await run('readwrite', s => s.delete(k)).catch(() => {}); }

  /* compactação: pontos viram diferenças inteiras (1/20 px), depois gzip */
  const pack = its => JSON.stringify(its.map(i => { if (!i.p) return i; let a = 0, b = 0, c = 0; return { ...i, p: i.p.map((v, n) => { const m = n % 3, q = Math.round(v * (m === 2 ? 50 : 20)); let d; if (!m) { d = q - a; a = q; } else if (m === 1) { d = q - b; b = q; } else { d = q - c; c = q; } return d; }) }; }));
  const unpack = s => JSON.parse(s).map(i => { if (!i.p) return i; const o = [0, 0, 0]; return { ...i, p: i.p.map((d, n) => (o[n % 3] += d) / (n % 3 === 2 ? 50 : 20)) }; });
  // Safari antes do 16.4 (iPadOS 15) não tem CompressionStream: usa a biblioteca fflate, carregada só nesse caso
  const native = typeof CompressionStream === 'function' && typeof DecompressionStream === 'function'; let libP;
  const lib = () => libP ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'fflate.js'; s.onload = () => ok(self.fflate); s.onerror = () => { libP = null; no({ code: 'unavailable' }); }; document.head.append(s); });
  const pipe = async (u, T) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new T('gzip'))).arrayBuffer());
  const gz = async u => native ? pipe(u, CompressionStream) : (await lib()).gzipSync(u);
  const gunz = async u => native ? pipe(u, DecompressionStream) : (await lib()).gunzipSync(u);
  async function enc(its) { const u = await gz(new TextEncoder().encode(pack(its))); let b = ''; for (let i = 0; i < u.length; i += 8192) b += String.fromCharCode(...u.subarray(i, i + 8192)); return [btoa(b), 1]; }
  async function dec(s, z) { if (!z) return unpack(s); const u = Uint8Array.from(atob(s), c => c.charCodeAt(0)); return unpack(new TextDecoder().decode(await gunz(u))); }

  const key = i => JSON.stringify(i.p ? [i.k, i.c, i.w, i.p.length, Math.round(i.p[0]), Math.round(i.p[1]), Math.round(i.p[i.p.length - 3]), Math.round(i.p[i.p.length - 2])] : i);
  const union = (a, b) => { const s = new Set(a.map(key)); return [...a, ...b.filter(i => !s.has(key(i)))]; };   // nunca descarta escrita
  const mergeOrder = (a, b) => { const r = a.slice(), h = new Set(a.map(o => o.id)); b.forEach((o, n) => { if (h.has(o.id)) return; const p = b[n - 1] && r.findIndex(q => q.id === b[n - 1].id); r.splice(p >= 0 ? p + 1 : r.length, 0, o); h.add(o.id); }); return r; };

  /* conta do BK Planner: a gravação só vale se a versão base ainda for a atual; se não for, o servidor devolve a dele e as duas são juntadas */
  let sb = null, on = false, polling = null, at = 0, tick = 0, dead = false, opened1 = () => '';
  const fresh = new Set(), pic = id => id[0] === 'i';     // fresh: chegou algo que a tela ainda não leu
  const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  async function sbPull(id, back) {
    const h = heads.get(id), r = await get('page:' + id); if (h ? r && r.base === h.rev : !pic(id) || r) return r;
    if (h && r && seen.has(id + h.rev)) { const v = { ...r, base: h.rev }; await put('page:' + id, v); return v; }   // é a minha própria gravação, cuja resposta se perdeu
    const items = pic(id) ? unpack(new TextDecoder().decode(await gunz(await sb.getPic(id)))) : await dec(h.d, 1);
    const now = await get('page:' + id); if (heads.get(id) !== h) return now; const rev = h ? h.rev : 1;
    const v = now?.dirty ? { items: id === 'order' ? mergeOrder(items, now.items) : pic(id) ? items : union(items, now.items), rev: now.rev, base: rev, dirty: !pic(id) } : { items, rev, base: rev, dirty: false };
    if (back) fresh.add(id); await put('page:' + id, v); return v;
  }
  async function sbPush(id, n = 0) {
    const r = await get('page:' + id); if (!r?.dirty) return; let d = null; if (pic(id)) await sb.putPic(id, await gz(new TextEncoder().encode(pack(r.items)))); else [d] = await enc(r.items);
    const rev = Math.max(Date.now() * 1000 + Math.floor(Math.random() * 1000), (r.base || 0) + 1); seen.add(id + rev);
    const a = await sb.save(id, rev, r.base || 0, d);
    if (!a.ok) { if (a.why !== 'newer' || n > 4) throw { code: a.why }; heads.set(id, { rev: a.rev, d: a.d }); await sbPull(id, true); onRemote(id); return sbPush(id, n + 1); }
    heads.set(id, { rev, d: null }); const c = await get('page:' + id); if (c) await put('page:' + id, { ...c, base: rev, dirty: c.items !== r.items }); if (c && c.items !== r.items) queue.add(id);
  }
  const poll = () => polling ||= (async () => {
    for (;;) { const rows = await sb.since(at); if (dead) return;
      for (const h of rows) { at = Math.max(at, h.seq); if (heads.get(h.id)?.rev === h.rev) continue; const r = await get('page:' + h.id); if (r && r.base === h.rev) { heads.set(h.id, { rev: h.rev, d: null }); continue; } heads.set(h.id, h);
        if (!pic(h.id) && h.id !== 'order' && h.id !== opened1()) await sbPull(h.id, true); onRemote(h.id); }
      if (rows.length < 40) break; }
    let all = true; for (const [id, h] of heads) if (!pic(id) && (await get('page:' + id))?.base !== h.rev) all = false; if (all) await put('nuvem', at);
    if (!on) { on = true; const ks = idb ? await run('readonly', q => q.getAllKeys()).catch(() => []) : [...mem.keys()]; for (const k of ks) if (String(k).startsWith('page:') && (await get(k))?.dirty) queue.add(k.slice(5)); setState('saved'); }
    if (['local', 'login'].includes(state) && !queue.size) setState('saved'); if (queue.size || (await get('drops'))?.length) { wait = 0; flush(); }
  })().catch(e => { if (!dead) setState(e?.code === 'login' ? 'login' : on && state !== 'local' && e?.code !== 'offline' ? state : 'local'); }).finally(() => { polling = null; });
  async function sbDrops() { const l = await get('drops') || []; while (l.length) { await sb.drop(l[0]); l.shift(); await put('drops', l.slice()); } }
  async function join(api, open) { sb = api; opened1 = open; at = await get('nuvem') || 0; clearInterval(tick); await poll(); clearInterval(tick); tick = setInterval(() => { if (!document.hidden) poll(); }, 30000); }
  /* saindo da conta: só apaga deste aparelho depois que tudo subiu */
  async function settle() { await writeLocal(); await flush(); for (let i = 0; busy && i < 200; i++) await new Promise(k => setTimeout(k, 100)); return !queue.size && !local.size && on && state === 'saved'; }
  async function wipe() { dead = true; clearInterval(tick); clearTimeout(timer); clearTimeout(lt); queue.clear(); local.clear(); mem.clear(); sb = null; localStorage.removeItem(RESCUE); if (idb) await run('readwrite', s => s.clear()); }

  async function forget() { await writeLocal(); dead = true; clearInterval(tick); clearTimeout(timer); sb = null; for (const k of idb ? await run('readonly', q => q.getAllKeys()) : [...mem.keys()]) if (String(k).startsWith('page:')) { const r = await get(k); await put(k, { ...r, base: 0, dirty: true }); } await del('nuvem'); await del('drops'); }

  async function pull(id) { if (sb) return sbPull(id);                      // traz a versão da conta, se for mais nova
    const h = heads.get(id), r = await get('page:' + id); if (!h || !col || (r && r.base === h.rev)) return r;
    let items; if (id === 'order') items = h.order.map(o => ({ ...o })); else { const parts = await Promise.all(Array.from({ length: h.n }, (_, k) => chunks.doc(`${id}-${h.slot}-${k}`).get()));
      if (parts.some(p => !p.exists || p.data().rev !== h.rev)) return r; items = await dec(parts.map(p => p.data().d).join(''), h.z); }
    const now = await get('page:' + id); if (heads.get(id) !== h) return now;
    // irmãs: dois aparelhos salvaram ao mesmo tempo a partir da mesma versão; junta as duas em vez de perder uma
    const twin = now && !now.dirty && h.base !== undefined && h.base === now.parent && h.rev !== now.base, join = now?.dirty || twin;
    const v = join ? { items: (id === 'order' ? mergeOrder : union)(items, now.items), rev: now.rev, base: h.rev, dirty: true } : { items, rev: h.rev, base: h.rev, dirty: false };
    await put('page:' + id, v); if (twin) later(id); return v;
  }
  async function push(id) { if (sb) return sbPush(id);
    let r = await get('page:' + id); if (!r?.dirty) return;
    if (heads.has(id) && heads.get(id).rev !== r.base) { await pull(id); r = await get('page:' + id); if (heads.get(id).rev !== r.base) throw { code: 'unavailable' }; onRemote(id); }
    const rev = Math.max(Date.now(), Math.floor(r.base || 0) + 1) + Math.floor(Math.random() * 1000) / 1000; let h;   // fração: nunca repete entre aparelhos
    if (id === 'order') h = { rev, base: r.base, order: r.items };
    else { const [s, z] = await enc(r.items), N = 180000, n = Math.max(1, Math.ceil(s.length / N)), slot = heads.get(id)?.slot === dev + '0' ? dev + '1' : dev + '0';
      for (let k = 0; k < n; k++) await chunks.doc(`${id}-${slot}-${k}`).set({ rev, d: s.slice(k * N, (k + 1) * N) }); h = { rev, base: r.base, n, slot, z }; }
    seen.add(id + rev); await col.doc(id).set(h); heads.set(id, h);
    const c = await get('page:' + id); if (c) await put('page:' + id, { ...c, base: rev, parent: r.base, dirty: c.items !== r.items }); if (c && c.items !== r.items) queue.add(id);
  }
  async function flush() {
    clearTimeout(timer); timer = 0; if (busy || !(col || on) || !(queue.size || sb && (await get('drops'))?.length) || busy) return; busy = true; setState('saving');
    try { if (sb) await sbDrops(); while (queue.size) { const id = queue.values().next().value; queue.delete(id); try { await push(id); } catch (e) { queue.add(id); throw e; } } wait = 0; setState('saved'); }
    catch (e) { if (dead) return; setState({ quota_exceeded: 'full', full: 'full', over: 'over', login: 'login' }[e?.code] || 'local'); wait = Math.min(60000, wait * 2 || 4000); timer = setTimeout(flush, wait); }
    busy = false; if (queue.size && !timer) timer = setTimeout(flush, 800);
  }
  async function save(id, items) { if (dead) return; const r = mem.get('page:' + id) || await get('page:' + id); if (fresh.delete(id) && r) { items = (id === 'order' ? mergeOrder : union)(items, r.items); setTimeout(onRemote, 0, id); } mem.set('page:' + id, { ...r, items, rev: Date.now(), base: r?.base || 0, dirty: true }); local.add('page:' + id); clearTimeout(lt); lt = setTimeout(writeLocal, 900); later(id); }
  function writeLocal() { clearTimeout(lt); const w = []; for (const k of local) { local.delete(k); if (mem.has(k)) w.push(put(k, mem.get(k))); } return Promise.all(w); }
  /* saindo do app: o banco pode não terminar a tempo, então o que falta vai também para uma cópia imediata, conferida na próxima abertura */
  function leave() { if (dead) return;
    if (local.size) { const o = {}; for (const k of local) if (mem.has(k)) o[k] = mem.get(k); try { localStorage.setItem(RESCUE, JSON.stringify(o)); } catch {} writeLocal().then(() => { if (!local.size) localStorage.removeItem(RESCUE); }).catch(() => {}); }
    flush();
  }
  function later(id) { queue.add(id); if ((col || on) && !wait) { clearTimeout(timer); timer = setTimeout(flush, 1200); } }
  async function remove(id) { queue.delete(id); local.delete('page:' + id); const h = heads.get(id); heads.delete(id); await del('page:' + id); if (sb) { await put('drops', [...(await get('drops') || []), id]); return flush(); } if (!col) return; try { await col.doc(id).delete(); if (h?.slot) for (const s of [h.slot.slice(0, -1) + '0', h.slot.slice(0, -1) + '1']) for (let k = 0; k < h.n + 1; k++) await chunks.doc(`${id}-${s}-${k}`).delete(); } catch {} }
  async function connect() {
    if (!window.claude?.use) return; dev = await get('device'); if (!dev) await put('device', dev = Math.random().toString(36).slice(2, 8)); const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]), uid = await user?.id(); if (!db || !uid) return;
    const c = db.collection('data/users/' + uid); chunks = db.collection(`data/users/${uid}/pedacos/lista`);
    let first = true;
    c.onSnapshot(async s => { if (s.metadata.fromCache || s.metadata.hasPendingWrites) return;
      const changed = []; for (const d of s.docs) { const h = d.data(), o = heads.get(d.id); if (h.rev !== o?.rev && !seen.has(d.id + h.rev)) { seen.add(d.id + h.rev); heads.set(d.id, h); changed.push(d.id); } }
      if (first) { first = false; col = c; await ready; const ks = idb ? await run('readonly', q => q.getAllKeys()).catch(() => []) : [...mem.keys()]; for (const k of ks) if (String(k).startsWith('page:')) { const r = await get(k); if (r?.dirty) queue.add(k.slice(5)); } setState('saved'); }
      for (const id of changed) { const r = await get('page:' + id); if (!r || r.base !== heads.get(id)?.rev) onRemote(id); }
      flush(); }, () => { col = null; setState('local'); });
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) leave(); else if (sb) poll(); }); addEventListener('pagehide', leave); addEventListener('online', () => { wait = 0; if (sb) poll(); else flush(); });
  return { get, put, save, remove, pull, connect, join, settle, wipe, forget, load: async id => { const v = (await get('page:' + id))?.items; fresh.delete(id); return v; }, known: () => [...heads.keys()], state: () => state, on: (r, s) => { onRemote = r; onState = s; } };
})();
