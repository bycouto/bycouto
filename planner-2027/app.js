'use strict';
{
const $ = id => document.getElementById(id);
const stage = $('stage'), pageEl = $('page'), bg = $('bg'), ink = $('ink'), live = $('live');
const ictx = ink.getContext('2d'), lctx = live.getContext('2d');
const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const ICONS = {
  back: 'M9 7 4 12l5 5M4 12h11a5 5 0 0 1 0 10h-2', menu: 'M4 11 12 4l8 7M6 10v10h12V10',
  grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  undo: 'M8 5 4 9l4 4M4 9h10a6 6 0 0 1 0 12h-3', redo: 'M16 5l4 4-4 4M20 9H10a6 6 0 0 0 0 12h3',
  more: 'M5 12h.01M12 12h.01M19 12h.01', prev: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7',
  fit: 'M4 5h16v14H4zM12 5v14', pen: 'M4 20l1-5L16 4l4 4L9 19zM13 7l4 4', mark: 'M8 14l8-10 5 4-8 10zM8 14l5 4-2 2H5zM3 22h18',
  hand: 'M8 12V6a1.5 1.5 0 0 1 3 0v5V4.500a1.500 1.500 0 0 1 3 0V11V6a1.500 1.500 0 0 1 3 0v8c0 4-2 7-6 7-3 0-4.500-1.500-6-4l-2-3.500a1.500 1.500 0 0 1 2.500-1.500z', erase: 'M8 20 3 15 14 4l7 7-9 9zM9 9l7 7M8 20h13', text: 'M5 7V4h14v3M12 4v16M9 20h6',
  lasso: 'M7 16c-3-1-4-3-4-5 0-4 4-7 9-7s9 3 9 7-4 7-9 7c-2 0-3 0-5-2zm0 0c2 1 2 4-1 6'
};
for (const k of ['back','menu','grid','undo','redo','more','prev','next','fit']) $(k).innerHTML = icon(ICONS[k]);
for (const b of $('tools').children) b.innerHTML = icon(ICONS[b.dataset.tool]);

/* ---------- estado ---------- */
let P, W, H, order = [], cur = 0, items = [], hist = [], undo = [], redo = [];
let view = { s: 1, x: 0, y: 0 }, fit = 1, rest = 1, // rest = escala de repouso: página inteira, ou meia página com o iPad em pé
  vw = 0, vh = 0, dpr = 1;
let act = null, sel = null, editing = null, penSeen = false;
const COLORS = ['#2b2926', '#2f5fb3', '#c0392b', '#3d7a4f', '#d9799b', '#f2b632'];
const SIZES = { pen: [1.1, 1.9, 3.2], mark: [9, 15, 24], erase: [5, 12, 24], text: [13, 18, 26], lasso: [], hand: [] };
// touch: o dedo escreve? null = decide pelo aparelho (celular sim, iPad não)
const S = { tool: 'pen', touch: null, seenPhone: false, hand: {}, half: true, last: null,
  pen: { c: COLORS[0], w: 1 }, mark: { c: COLORS[5], w: 1 }, erase: { w: 1 }, text: { c: COLORS[0], w: 0 }, lasso: { c: COLORS[0] } };
const isPhone = () => Math.min(innerWidth, innerHeight) < 560;
const touchWrites = () => S.touch ?? isPhone();
const saveS = () => Store.put('settings', JSON.parse(JSON.stringify(S)));
const tpl = () => P.pages[order[cur].t];

let toastT;
function toast(m, ms = 1600) { const t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }
function ask(m) { return new Promise(ok => { const d = $('dlg'); d.querySelector('p').textContent = m; d.returnValue = 'n';
  d.querySelectorAll('button').forEach(b => b.onclick = () => d.close(b.value)); d.onclose = () => ok(d.returnValue === 'y'); d.showModal(); }); }

/* ---------- barra ---------- */
function drawBar() {
  for (const b of $('tools').children) b.setAttribute('aria-pressed', b.dataset.tool === S.tool);
  document.body.classList.toggle('touch', touchWrites()); if (!touchWrites() && S.tool === 'hand') S.tool = 'pen';
  const o = S[S.tool], cs = $('colors'), ss = $('sizes'); cs.textContent = ss.textContent = '';
  if (o.c) {
    for (const c of COLORS) { const b = document.createElement('button'); b.innerHTML = '<i></i>'; b.firstChild.style.background = c;
      b.setAttribute('aria-label', 'Cor ' + c); b.setAttribute('aria-pressed', c === o.c); b.onclick = () => { o.c = c; drawBar(); saveS(); }; cs.append(b); }
    const l = document.createElement('label'), i = document.createElement('input'); i.type = 'color'; i.value = o.c; i.setAttribute('aria-label', 'Outra cor');
    i.oninput = () => { o.c = i.value; }; i.onchange = () => { drawBar(); saveS(); }; l.append(i); cs.append(l);
  }
  SIZES[S.tool].forEach((w, n) => { const b = document.createElement('button'), d = [6, 11, 17][n]; b.innerHTML = `<i style="width:${d}px;height:${d}px"></i>`;
    b.setAttribute('aria-label', ['Fino', 'Médio', 'Grosso'][n]); b.setAttribute('aria-pressed', n === o.w); b.onclick = () => { o.w = n; drawBar(); saveS(); }; ss.append(b); });
  document.body.classList.toggle('nostyle', !o.c && !SIZES[S.tool].length);
  $('undo').disabled = !undo.length; $('redo').disabled = !redo.length; $('back').disabled = !hist.length;
  const mt = order[cur].t, ms = $('months'), on = ms.children[mt >= 4 && mt < 52 ? (mt - 4 >> 2) + 2 : 0]; if (on) ms.scrollLeft = on.offsetLeft - ms.offsetLeft - ms.clientWidth / 2 + on.offsetWidth / 2;
  [...$('months').children].forEach((b, i) => b.setAttribute('aria-pressed', i > 1 ? mt >= 4 && mt < 52 && (mt - 4 >> 2) === i - 2 : mt === [2, 72][i]));
  $('prev').disabled = cur === 0; $('next').disabled = cur === order.length - 1 && !halves();
}
$('tools').onclick = e => { const b = e.target.closest('button'); if (!b) return; commitText(); clearSel(); S.tool = b.dataset.tool; drawBar(); saveS(); };

/* ---------- desenho ---------- */
const setT = c => c.setTransform(view.s * dpr, 0, 0, view.s * dpr, view.x * dpr, view.y * dpr);
const wipe = c => { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, ink.width, ink.height); setT(c); };
const penW = (w, p) => w * (0.45 + 1.1 * p);
function seg(c, it, from) {               // caneta: largura segue a pressão
  const p = it.p; c.strokeStyle = c.fillStyle = it.c; c.lineCap = c.lineJoin = 'round';
  if (p.length === 3) { c.beginPath(); c.arc(p[0], p[1], penW(it.w, p[2]) / 2, 0, 7); c.fill(); return; }
  for (let i = Math.max(3, from); i < p.length; i += 3) {
    const a = i - 3, z = i - 6, x1 = z < 0 ? p[a] : (p[z] + p[a]) / 2, y1 = z < 0 ? p[a + 1] : (p[z + 1] + p[a + 1]) / 2;
    c.lineWidth = penW(it.w, (p[a + 2] + p[i + 2]) / 2);
    c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo(p[a], p[a + 1], (p[a] + p[i]) / 2, (p[a + 1] + p[i + 1]) / 2);
    if (i === p.length - 3) c.lineTo(p[i], p[i + 1]);
    c.stroke();
  }
}
function draw(c, it) {
  if (it.k === 'pen') return seg(c, it, 0);
  if (it.k === 'mark') { const p = it.p; c.save(); c.globalAlpha = .35; c.strokeStyle = it.c; c.lineWidth = it.w; c.lineCap = c.lineJoin = 'round';
    c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 3; i < p.length; i += 3) c.lineTo(p[i], p[i + 1]); if (p.length === 3) c.lineTo(p[0] + .01, p[1]); c.stroke(); c.restore(); return; }
  c.fillStyle = it.c; c.font = `${it.w}px -apple-system,system-ui,sans-serif`; c.textBaseline = 'top';
  it.v.split('\n').forEach((l, n) => c.fillText(l, it.x, it.y + n * it.w * 1.3 + it.w * .15));
}
let drawn = null, cost = 0;                 // última vista desenhada e quanto tempo levou
function render(moving) {
  if (moving === true && cost > 9 && drawn) {   // iPad antigo ou página cheia: move a imagem pronta e redesenha ao soltar
    const k = view.s / drawn.s; pageEl.style.transform = `translate(${view.x}px,${view.y}px) scale(${view.s})`;
    ink.style.transform = `translate(${view.x - drawn.x * k}px,${view.y - drawn.y * k}px) scale(${k})`; wipe(lctx); return drawSel();
  }
  const t0 = performance.now(); ink.style.transform = ''; drawn = { ...view };
  pageEl.style.transform = `translate(${view.x}px,${view.y}px) scale(${view.s})`;
  wipe(ictx); ictx.save(); ictx.beginPath(); ictx.rect(0, 0, W, H); ictx.clip();
  for (const it of items) if (it !== editing?.it) draw(ictx, it);
  ictx.restore(); cost = performance.now() - t0; wipe(lctx); drawSel();
}
let raf = 0; const later = () => { raf ||= requestAnimationFrame(() => { raf = 0; render(!!act && (act.t === 'pan' || act.t === 'pinch')); }); };
function clampView() {
  view.s = Math.min(fit * 6, Math.max(fit, view.s)); const w = W * view.s, h = H * view.s;
  view.x = w <= vw ? (vw - w) / 2 : Math.min(0, Math.max(vw - w, view.x));
  view.y = h <= vh ? (vh - h) / 2 : Math.min(0, Math.max(vh - h, view.y));
}
const halves = () => rest > fit * 1.02;
const atRest = () => Math.abs(view.s - rest) < rest * .01;
const side = x => { const r = vw - W * view.s; return x <= r + 2 ? 1 : x >= -2 ? 0 : .5; };   // 0 = metade esquerda, 1 = direita
function settle(k) { view.s = rest; view.x = (vw - W * rest) * k; view.y = 0; clampView(); }
let anim = 0;
function slide(k) { const x0 = view.x, x1 = (vw - W * view.s) * k, t0 = performance.now(), d = matchMedia('(prefers-reduced-motion:reduce)').matches ? 1 : 200, my = ++anim;
  const f = t => { if (my !== anim) return; const u = Math.min(1, Math.max(0, (t - t0) / d)); view.x = x0 + (x1 - x0) * (1 - (1 - u) ** 3); render(u < 1); if (u < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }
function resize() {
  document.body.classList.toggle('phone', isPhone()); document.body.classList.toggle('wide', innerWidth > innerHeight);
  const was = atRest(), mid = (vw / 2 - view.x) / view.s / W; vw = stage.clientWidth; vh = stage.clientHeight; if (!vw || !vh) return;
  anim++; dpr = Math.min(3, devicePixelRatio || 1);
  for (const c of [ink, live]) { c.width = vw * dpr; c.height = vh * dpr; }
  fit = Math.min(vw / W, vh / H); const up = innerHeight > innerWidth; rest = up && S.half ? Math.max(fit, Math.min(vh / H, vw * 1.9 / W)) : fit;
  document.body.classList.toggle('up', up); document.body.classList.toggle('half', halves()); $('fit').setAttribute('aria-pressed', halves());
  if (was) settle(mid > .5 ? 1 : 0); else clampView(); render();
}
$('fit').onclick = () => { commitText(); S.half = !S.half; saveS(); view.s = rest; resize(); toast(S.half ? 'Meia página: deslize para ver a outra metade' : 'Página inteira', 2200); };

/* ---------- histórico e páginas ---------- */
function commit(next) { const add = !editing && !sel && next.length === items.length + 1 && next[next.length - 1].k !== 'text' && next[next.length - 2] === items[items.length - 1] && !raf; undo.push(items); if (undo.length > 100) undo.shift(); redo = []; items = next; persist();
  if (add) { ictx.save(); ictx.beginPath(); ictx.rect(0, 0, W, H); ictx.clip(); draw(ictx, next[next.length - 1]); ictx.restore(); wipe(lctx); } else render();   // traço novo: não redesenha a página toda
  drawBar(); }
const persist = () => Store.save(order[cur].id, items);
const saveOrder = () => Store.save('order', order.slice());
$('undo').onclick = () => { commitText(); if (!undo.length) return; clearSel(); redo.push(items); items = undo.pop(); persist(); render(); drawBar(); };
$('redo').onclick = () => { commitText(); if (!redo.length) return; clearSel(); undo.push(items); items = redo.pop(); persist(); render(); drawBar(); };
let nav = 0;
async function go(i, keep = true, k = 0) {
  if (i < 0 || i >= order.length) return;
  commitText(); clearSel(); cancelStroke(); const my = ++nav; const o = order[i];
  const got = await Store.load(o.id); if (my !== nav) return;
  if (keep && order[cur].id !== o.id) { hist.push(order[cur].id); if (hist.length > 60) hist.shift(); }
  cur = i; items = got || []; undo = []; redo = []; S.last = o.id; saveS();
  bg.src = P.pages[o.t].img; anim++; settle(i === 0 ? .5 : k); render(); drawBar(); toast(label(i)); refresh(o.id);
  for (const n of [i - 1, i + 1]) if (order[n]) new Image().src = P.pages[order[n].t].img;
}
// A conta tem versão mais nova: mostra sem interromper quem está escrevendo.
async function refresh(id) {
  if (id !== 'order' && order[cur].id !== id) return;
  try { await Store.pull(id); } catch { return; }
  if (act || editing) return setTimeout(refresh, 400, id);
  const v = await Store.load(id); if (!v) return;
  if (id === 'order') { const me = order[cur].id; order = v.filter(o => P.pages[o.t]); const i = order.findIndex(o => o.id === me); if (i < 0) return go(0, false); cur = i; return drawBar(); }
  if (order[cur].id === id && v !== items) { clearSel(); items = v; undo = []; redo = []; render(); drawBar(); }
}
function label(i) { const o = order[i], t = P.pages[o.t].title; if (o.id === 'p' + o.t) return t;
  let n = 1; for (const q of order) { if (q.t === o.t) { if (q === o) break; n++; } } return `${t} (${n})`; }
const goT = t => go(order.findIndex(o => o.id === 'p' + t));
function step(d, from = view.x) {              // meia página por vez quando em pé
  if (halves() && atRest() && cur > 0 && side(from) !== (d > 0 ? 1 : 0)) return slide(d > 0 ? 1 : 0);
  if (order[cur + d]) return go(cur + d, true, d < 0 && halves() ? 1 : 0); if (halves()) slide(d > 0 ? 1 : 0);
}
$('prev').onclick = () => step(-1); $('next').onclick = () => step(1);
$('menu').onclick = () => goT(P.menu);
$('back').onclick = () => { while (hist.length) { const i = order.findIndex(o => o.id === hist[hist.length - 1]); hist.pop(); if (i >= 0) return go(i, false); } drawBar(); };

/* ---------- geometria ---------- */
const pt = e => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left - view.x) / view.s, (e.clientY - r.top - view.y) / view.s]; };
const segD = (x, y, a, b, c, d) => { const u = c - a, v = d - b, l = u * u + v * v, t = l ? Math.max(0, Math.min(1, ((x - a) * u + (y - b) * v) / l)) : 0; return Math.hypot(x - a - t * u, y - b - t * v); };
function box(it) {
  if (it.k === 'text') { ictx.save(); ictx.font = `${it.w}px -apple-system,system-ui,sans-serif`; const ls = it.v.split('\n'), w = Math.max(...ls.map(l => ictx.measureText(l).width)); ictx.restore(); return [it.x, it.y, it.x + w, it.y + ls.length * it.w * 1.3]; }
  let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < it.p.length; i += 3) { a = Math.min(a, it.p[i]); c = Math.max(c, it.p[i]); b = Math.min(b, it.p[i + 1]); d = Math.max(d, it.p[i + 1]); } return [a, b, c, d];
}
function hit(it, x, y, r) {
  if (it.k === 'text') { const b = box(it); return x > b[0] - r && x < b[2] + r && y > b[1] - r && y < b[3] + r; }
  const p = it.p, q = r + it.w / 2; if (p.length === 3) return Math.hypot(x - p[0], y - p[1]) < q;
  for (let i = 3; i < p.length; i += 3) if (segD(x, y, p[i - 3], p[i - 2], p[i], p[i + 1]) < q) return true; return false;
}
const inside = (poly, x, y) => { let r = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [c, d] = poly[j]; if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) r = !r; } return r; };
const shift = (it, dx, dy) => it.k === 'text' ? { ...it, x: it.x + dx, y: it.y + dy } : { ...it, p: it.p.map((v, i) => i % 3 === 0 ? v + dx : i % 3 === 1 ? v + dy : v) };
const linkAt = (x, y, slop = 0) => { let best = null, bd = slop + .01; for (const l of tpl().links) { const d = Math.hypot(Math.max(l[0] - x, 0, x - l[0] - l[2]), Math.max(l[1] - y, 0, y - l[1] - l[3])); if (d < bd) { bd = d; best = l; } } return best; };

/* ---------- laço ---------- */
function clearSel() { if (!sel) return; sel = null; $('sel').hidden = true; wipe(lctx); }
function drawSel() {
  if (!sel) return; const b = [1e9, 1e9, -1e9, -1e9]; for (const it of sel) { const q = box(it); b[0] = Math.min(b[0], q[0]); b[1] = Math.min(b[1], q[1]); b[2] = Math.max(b[2], q[2]); b[3] = Math.max(b[3], q[3]); }
  sel.box = [b[0] - 8, b[1] - 8, b[2] + 8, b[3] + 8]; const [x, y, X, Y] = sel.box;
  lctx.strokeStyle = '#3478f6'; lctx.lineWidth = 1.5 / view.s; lctx.setLineDash([6 / view.s, 4 / view.s]); lctx.strokeRect(x, y, X - x, Y - y); lctx.setLineDash([]);
  const m = $('sel'); m.hidden = false; const top = y * view.s + view.y - 52;
  m.style.left = Math.max(4, Math.min(vw - m.offsetWidth - 4, x * view.s + view.x)) + 'px'; m.style.top = (top > 4 ? top : Math.min(vh - 50, Y * view.s + view.y + 8)) + 'px';
}
const swap = fn => { const m = new Map(sel.map(i => [i, fn(i)])), n = items.map(i => m.get(i) || i); sel = [...m.values()]; return n; };
$('selDel').onclick = () => { const s = new Set(sel); clearSel(); commit(items.filter(i => !s.has(i))); };
$('selDup').onclick = () => { sel = sel.map(i => shift(i, 14, 14)); commit([...items, ...sel]); };
$('selCol').onclick = () => commit(swap(i => ({ ...i, c: S.lasso.c })));

/* ---------- texto ---------- */
function openText(it, isNew) {
  const a = document.createElement('textarea'); editing = { it, isNew, a }; a.value = it.v; a.setAttribute('aria-label', 'Texto'); a.spellcheck = false;
  const f = it.w * view.s; Object.assign(a.style, { left: it.x * view.s + view.x + 'px', top: it.y * view.s + view.y + 'px', font: `${f}px/1.3 -apple-system,system-ui,sans-serif`, color: it.c });
  const grow = () => { a.style.width = a.style.height = '0'; a.style.width = Math.max(60, a.scrollWidth + f) + 'px'; a.style.height = a.scrollHeight + 'px'; };
  a.oninput = grow; a.onblur = () => commitText(); stage.append(a); grow(); render(); a.focus();
}
function commitText() {
  if (!editing) return; const { it, isNew, a } = editing; editing = null; const v = a.value.replace(/\s+$/, ''); a.onblur = null; a.remove();
  if (isNew) { if (v) return commit([...items, { ...it, v }]); } else if (v !== it.v) return commit(v ? items.map(i => i === it ? { ...it, v } : i) : items.filter(i => i !== it));
  render();
}

/* ---------- entrada: Pencil escreve, dedo navega, dois dedos dão zoom ---------- */
const ptr = new Map(); let lastPen = -1e9, hinted = false;
function cancelStroke() { if (act?.t === 'erase' && act.gone.size) { items = act.before; } act = null; if (P) later(); }
const blockTouch = e => { if (!e.target.closest('button,textarea')) e.preventDefault(); };
stage.addEventListener('touchstart', blockTouch, { passive: false }); stage.addEventListener('touchmove', blockTouch, { passive: false });
for (const n of ['gesturestart', 'gesturechange', 'contextmenu', 'dblclick']) document.addEventListener(n, e => { if (!e.target.closest?.('textarea')) e.preventDefault(); }, { passive: false });
stage.addEventListener('pointerdown', e => {
  if (e.target.closest('button,textarea') || e.button > 0 && e.pointerType === 'mouse') return;
  $('pop').hidden = true;
  if (e.pointerType === 'pen') { penSeen = true; lastPen = e.timeStamp; }
  if (e.pointerType === 'touch' && act?.pen) return;                    // palma apoiada
  try { stage.setPointerCapture(e.pointerId); } catch {}
  if (e.pointerType === 'touch') {
    ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptr.size === 2) { cancelStroke(); commitText(); const [a, b] = [...ptr.values()]; act = { t: 'pinch', d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], v: { ...view } }; return; }
    if (ptr.size > 2) return;
  } else ptr.clear();
  anim++; const hadText = !!editing; commitText();
  const [x, y] = pt(e), base = { id: e.pointerId, pen: e.pointerType === 'pen', sx: e.clientX, sy: e.clientY, t0: e.timeStamp, x, y, link: linkAt(x, y, (e.pointerType === 'touch' ? 18 : order[cur].t === P.menu ? 10 : 0) / view.s), palm: e.pointerType === 'touch' && (e.width > 70 || e.timeStamp - lastPen < 500) };
  const writes = S.tool !== 'hand' && (e.pointerType !== 'touch' || touchWrites());
  if (!writes) { act = { ...base, t: 'pan', v: { ...view }, noText: hadText }; return; }
  const o = S[S.tool], w = SIZES[S.tool][o.w], pr = e.pointerType === 'pen' ? e.pressure || .3 : .5;
  if (S.tool === 'pen' || S.tool === 'mark') act = { ...base, t: 'draw', it: { k: S.tool, c: o.c, w, p: [x, y, pr] }, from: 0 };
  else if (S.tool === 'erase') { act = { ...base, t: 'erase', r: w / 2, before: items, gone: new Set() }; if (!base.link) eraseAt(x, y); }
  else if (S.tool === 'lasso') { const b = sel?.box; if (b && x > b[0] && x < b[2] && y > b[1] && y < b[3]) act = { ...base, t: 'move', before: items, orig: sel }; else { clearSel(); act = { ...base, t: 'lasso', poly: [[x, y]] }; } }
  else act = { ...base, t: 'text', noText: hadText };
  if (act.t === 'draw') paintLive();
});
function eraseAt(x, y) { const n = items.filter(i => { if (hit(i, x, y, act.r)) { act.gone.add(i); return false; } return true; }); if (n.length !== items.length) { items = n; later(); } }
function paintLive() { const a = act; if (a.it.k === 'pen') { setT(lctx); seg(lctx, a.it, a.from); a.from = a.it.p.length; } else { wipe(lctx); draw(lctx, a.it); } }
stage.addEventListener('pointermove', e => {
  if (ptr.has(e.pointerId)) ptr.set(e.pointerId, [e.clientX, e.clientY]);
  if (!act) return;
  if (act.t === 'pinch') { if (ptr.size < 2) return; const [a, b] = [...ptr.values()], r = stage.getBoundingClientRect(), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const s = Math.min(fit * 6, Math.max(fit, act.v.s * Math.hypot(a[0] - b[0], a[1] - b[1]) / act.d)), k = s / act.v.s;
    view = { s, x: m[0] - r.left - (act.m[0] - r.left - act.v.x) * k, y: m[1] - r.top - (act.m[1] - r.top - act.v.y) * k }; clampView(); later(); return; }
  if (e.pointerId !== act.id) return;
  if (!act.moved && Math.hypot(e.clientX - act.sx, e.clientY - act.sy) > 6) act.moved = true;
  if (act.t === 'pan') { if (view.s > fit * 1.01) { view.x = act.v.x + e.clientX - act.sx; view.y = act.v.y + e.clientY - act.sy; clampView(); later(); } return; }
  let evs = e.getCoalescedEvents?.() || []; if (!evs.length) evs = [e];
  for (const q of evs) { const [x, y] = pt(q);
    if (act.t === 'draw') { const p = act.it.p, n = p.length; if (Math.hypot(x - p[n - 3], y - p[n - 2]) * view.s < 1) continue;
      const pr = act.pen ? p[n - 1] * .5 + (q.pressure || .3) * .5 : .5; p.push(+x.toFixed(2), +y.toFixed(2), +pr.toFixed(3)); }
    else if (act.t === 'erase') { if (act.moved || !act.link) { const n = Math.max(1, Math.ceil(Math.hypot(x - act.x, y - act.y) / act.r)); for (let i = 1; i <= n; i++) eraseAt(act.x + (x - act.x) * i / n, act.y + (y - act.y) * i / n); act.x = x; act.y = y; } }
    else if (act.t === 'lasso') act.poly.push([x, y]); }
  if (act.t === 'draw' && act.it.p.length > act.from) paintLive();
  if (act.t === 'lasso') { wipe(lctx); lctx.strokeStyle = '#3478f6'; lctx.lineWidth = 1.5 / view.s; lctx.setLineDash([6 / view.s, 4 / view.s]); lctx.beginPath(); act.poly.forEach((p, i) => lctx[i ? 'lineTo' : 'moveTo'](...p)); lctx.stroke(); lctx.setLineDash([]); }
  if (act.t === 'move') { const [x, y] = pt(e), m = new Map(act.orig.map(i => [i, shift(i, x - act.x, y - act.y)])); items = act.before.map(i => m.get(i) || i); sel = [...m.values()]; later(); }
});
function up(e) {
  ptr.delete(e.pointerId); const a = act; if (!a) return;
  if (a.t === 'pinch') { if (!ptr.size) { act = null; if (halves() && Math.abs(view.s / rest - 1) < .1) { const k = view.x < (vw - W * view.s) / 2 ? 1 : 0; view.s = rest; clampView(); slide(k); } else later(); } return; }
  if (e.pointerId !== a.id) return; act = null;
  if (a.t === 'pan' && a.moved) later();
  if (a.pen) lastPen = e.timeStamp; else if (a.t === 'pan' && a.palm) return;
  const tap = !a.moved && e.timeStamp - a.t0 < 500;
  if (e.type === 'pointercancel') { if (a.before) items = a.before; if (a.orig) sel = a.orig; return later(); }
  if (tap && a.link && a.t !== 'move') { if (a.before) items = a.before; later(); return goT(a.link[4]); }
  if (a.t === 'pan') { const dx = e.clientX - a.sx, dy = e.clientY - a.sy;
    if (atRest() && Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy)) return step(dx < 0 ? 1 : -1, a.v.x);
    if (atRest() && halves() && a.moved) slide(cur === 0 ? .5 : view.x < (vw - W * view.s) / 2 ? 1 : 0);
    if (tap && S.tool === 'text' && !a.noText) return tapText(a);
    if (!tap && a.moved && !penSeen && !hinted && atRest()) { hinted = true; toast('Escreva com o Apple Pencil. Para usar o dedo, toque em ⋯', 4500); } return; }
  if (a.t === 'draw') return commit([...items, a.it]);
  if (a.t === 'erase') { if (a.gone.size) { const n = items; items = a.before; commit(n); } return; }
  if (a.t === 'move') { const n = items; items = a.before; if (a.moved) commit(n); else { sel = a.orig; render(); } return; }
  if (a.t === 'text') { if (!a.moved && !a.noText) tapText(a); return; }
  if (a.t === 'lasso') { const s = items.filter(i => { if (i.k === 'text') { const b = box(i); return inside(a.poly, (b[0] + b[2]) / 2, (b[1] + b[3]) / 2); } let n = 0; for (let j = 0; j < i.p.length; j += 3) if (inside(a.poly, i.p[j], i.p[j + 1])) n++; return n * 3 > i.p.length / 2; });
    sel = s.length ? s : null; render(); }
}
stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
function tapText(a) { const f = items.findLast(i => i.k === 'text' && hit(i, a.x, a.y, 4)); const o = S.text, w = SIZES.text[o.w]; openText(f || { k: 'text', c: o.c, w, x: a.x, y: a.y - w * .65, v: '' }, !f); }
stage.addEventListener('wheel', e => { e.preventDefault(); if (editing) commitText();
  if (e.ctrlKey || e.metaKey) { const r = stage.getBoundingClientRect(), s = Math.min(fit * 6, Math.max(fit, view.s * Math.exp(-e.deltaY / 200))), k = s / view.s, x = e.clientX - r.left, y = e.clientY - r.top; view = { s, x: x - (x - view.x) * k, y: y - (y - view.y) * k }; }
  else { view.x -= e.deltaX; view.y -= e.deltaY; } clampView(); later(); }, { passive: false });
stage.addEventListener('pointerover', e => { if (e.pointerType === 'mouse' && P) { const [x, y] = pt(e); stage.style.cursor = linkAt(x, y) ? 'pointer' : 'crosshair'; } });
stage.addEventListener('mousemove', e => { if (!act && P) { const [x, y] = pt(e); stage.style.cursor = linkAt(x, y) ? 'pointer' : 'crosshair'; } });
addEventListener('keydown', e => { if (editing || !$('over').hidden || $('dlg').open || e.target.matches('input')) return;
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); $(e.shiftKey ? 'redo' : 'undo').click(); }
  else if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1); });

/* ---------- mais opções ---------- */
$('more').onclick = () => { const p = $('pop'); commitText(); p.hidden = !p.hidden; $('where').textContent = `${label(cur)}, página ${cur + 1} de ${order.length}`; $('delp').hidden = order[cur].id === 'p' + order[cur].t; $('finger').checked = touchWrites(); $('state').textContent = STATE[Store.state()]; };
const STATE = { saved: 'Tudo salvo na sua conta', saving: 'Salvando na sua conta…', local: 'Salvo só neste aparelho por enquanto', full: 'Espaço da conta cheio: faça um backup' };
$('finger').onchange = e => { S.touch = e.target.checked; drawBar(); saveS(); };
$('dup').onclick = async () => { $('pop').hidden = true; let i = cur; while (order[i + 1]?.t === order[cur].t) i++;
  order.splice(i + 1, 0, { id: 'c' + Date.now().toString(36), t: order[cur].t }); await saveOrder(); go(i + 1); };
$('delp').onclick = async () => { $('pop').hidden = true; if (!await ask('Excluir esta cópia e tudo o que foi escrito nela?')) return;
  const o = order[cur]; await go(cur - 1, false); order = order.filter(q => q !== o); hist = hist.filter(h => h !== o.id); await saveOrder(); await Store.remove(o.id); drawBar(); };
$('clear').onclick = () => { $('pop').hidden = true; if (items.length) { clearSel(); commit([]); toast('Página limpa. Toque em desfazer para voltar'); } };
async function dump() { const pages = {}; for (const o of order) { await Store.pull(o.id); const v = await Store.load(o.id); if (v?.length) pages[o.id] = v; } return { app: 'planner-2027', order, pages }; }
$('save').onclick = async () => { $('pop').hidden = true; const d = new Date(), n = `planner-2027-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, 0)}-${String(d.getDate()).padStart(2, 0)}.json`;
  toast('Preparando o backup…', 9000); let text; try { text = JSON.stringify(await dump()); } catch { return toast('Sem conexão para juntar todas as páginas. Tente de novo'); }
  const dl = window.claude?.use && await claude.use('downloads');
  if (dl) { try { await dl.save({ filename: n, data: text }); toast('Backup salvo'); } catch { toast('O backup não foi salvo'); } return; }
  const f = new File([text], n, { type: 'application/json' }), ft = new File([text], n + '.txt', { type: 'text/plain' }), sh = [f, ft].find(q => navigator.canShare?.({ files: [q] }));
  if (sh) { try { await navigator.share({ files: [sh] }); return toast('Backup salvo'); } catch (e) { if (e.name === 'AbortError') return toast('O backup não foi salvo'); } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = n; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9e3); toast('Backup salvo'); };
$('load').onclick = () => $('file').click();
$('file').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; $('pop').hidden = true; if (!f) return; let d;
  try { d = JSON.parse(await f.text()); if (d.app !== 'planner-2027' || !Array.isArray(d.order) || !d.order.length || !d.order.every(o => P.pages[o.t])) throw 0; } catch { return toast('Este arquivo não é um backup do planner'); }
  if (!await ask('Substituir tudo o que está no planner pelo backup?')) return;
  for (const id of new Set([...order.map(o => o.id), ...Store.known(), ...Object.keys(d.pages)])) { if (id === 'order') continue; await Store.pull(id).catch(() => {}); if (d.pages[id] || (await Store.load(id))?.length) await Store.save(id, d.pages[id] || []); }
  await Store.pull('order').catch(() => {}); order = d.order; await saveOrder(); hist = []; cur = 0; await go(0, false); toast('Backup restaurado'); };
$('grid').onclick = () => { commitText(); $('pop').hidden = true; const t = $('thumbs'); t.textContent = ''; t.style.setProperty('--ar', W / H);
  order.forEach((o, i) => { const b = document.createElement('button'), m = document.createElement('img'); m.loading = 'lazy'; m.alt = ''; m.src = P.pages[o.t].thumb; b.append(m, label(i)); if (i === cur) b.setAttribute('aria-current', 'page'); b.onclick = () => { $('over').hidden = true; go(i); }; t.append(b); });
  $('over').hidden = false; t.children[cur].scrollIntoView({ block: 'center' }); };
$('overX').onclick = () => { $('over').hidden = true; };

/* ---------- início ---------- */
(async () => {
  P = await (await fetch('planner.json')).json(); W = P.w; H = P.h; pageEl.style.width = W + 'px'; pageEl.style.height = H + 'px';
  order = P.pages.map((_, t) => ({ id: 'p' + t, t }));
  const o = await Store.load('order'), st = await Store.get('settings'); if (o) order = o.slice(); if (st) { if (st.finger) st.touch = true; delete st.finger; Object.assign(S, st); }
  if (isPhone() && !S.seenPhone) { S.seenPhone = true; S.tool = 'hand'; }   // no celular começa navegando, para não riscar sem querer
  for (const [t, n] of [[2, 'Calendário'], [72, 'Metas'], ...'JAN FEV MAR ABR MAI JUN JUL AGO SET OUT NOV DEZ'.split(' ').map((m, i) => [4 + 4 * i, m])]) { const b = document.createElement('button'); b.textContent = n; b.onclick = () => goT(t); $('months').append(b); }
  new ResizeObserver(resize).observe(stage); resize();
  cur = Math.max(0, order.findIndex(o => o.id === S.last)); await go(cur, false);
  Store.on(refresh, s => { if (s === 'full') toast(STATE.full, 6000); $('state').textContent = STATE[s]; }); Store.connect().catch(() => {});
  navigator.storage?.persist?.().catch(() => {});
  if ('serviceWorker' in navigator && isSecureContext && !window.claude) navigator.serviceWorker.register('sw.js').catch(() => {});
})().catch(e => { console.error(e); toast('Não foi possível abrir o planner'); });
}
