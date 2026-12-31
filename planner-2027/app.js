'use strict';
{
const $ = id => document.getElementById(id);
const stage = $('stage'), pageEl = $('page'), bg = $('bg'), ink = $('ink'), live = $('live');
const ictx = ink.getContext('2d'), lctx = live.getContext('2d');
const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const ICONS = {
  menu: 'M4 11 12 4l8 7M6 10v10h12V10',
  grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  undo: 'M8 5 4 9l4 4M4 9h10a6 6 0 0 1 0 12h-3', redo: 'M16 5l4 4-4 4M20 9H10a6 6 0 0 0 0 12h3',
  tune: 'M5 19l1-4L15.500 5.500l3 3L9 18zM13.500 7.500l3 3M14 19h6', more: 'M5 12h.01M12 12h.01M19 12h.01', prev: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7',
  zoom: 'M4 9V5h10v4M4 9h10M3 13h18v7H3zM7 17.500c1.500-2.500 2.500-2.500 2.500-.5s1.500 1 2.500-.5 2 .5 4 .5', left: 'M15 6l-6 6 6 6', right: 'M9 6l6 6-6 6', enter: 'M19 6v6a2 2 0 0 1-2 2H6M10 10l-4 4 4 4', minus: 'M6 12h12', plus: 'M6 12h12M12 6v12', close: 'M6 6l12 12M18 6 6 18', fit: 'M4 5h16v14H4zM12 5v14', pen: 'M4 20l1-5L16 4l4 4L9 19zM13 7l4 4', mark: 'M8 14l8-10 5 4-8 10zM8 14l5 4-2 2H5zM3 22h18',
  hand: 'M8 12V6a1.5 1.5 0 0 1 3 0v5V4.500a1.500 1.500 0 0 1 3 0V11V6a1.500 1.500 0 0 1 3 0v8c0 4-2 7-6 7-3 0-4.500-1.500-6-4l-2-3.500a1.500 1.500 0 0 1 2.500-1.500z', erase: 'M8 20 3 15 14 4l7 7-9 9zM9 9l7 7M8 20h13', text: 'M5 7V4h14v3M12 4v16M9 20h6',
  img: 'M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5M15.500 9.500h.01', stick: 'M12 3.500a8.500 8.500 0 1 0 8.500 8.500c-5 1-9.500-3.500-8.500-8.500zM12 3.500c4 .5 8 4.500 8.500 8.500M8 13h.01M13 16.500c-1 1-3 1-4.500 0',
  lasso: 'M7 16c-3-1-4-3-4-5 0-4 4-7 9-7s9 3 9 7-4 7-9 7c-2 0-3 0-5-2zm0 0c2 1 2 4-1 6'
};
for (const k of ['menu','grid','undo','redo','more','prev','next','fit']) $(k).innerHTML = icon(ICONS[k]);
for (const b of $('tools').children) b.innerHTML = icon(ICONS[b.dataset.tool]);

/* ---------- estado ---------- */
let P, W, H, order = [], cur = 0, items = [], undo = [], redo = [];
let view = { s: 1, x: 0, y: 0 }, fit = 1, rest = 1, // rest = escala de repouso: página inteira, ou meia página com o iPad em pé
  vw = 0, vh = 0, dpr = 1;
let act = null, sel = null, editing = null, penSeen = false;
const LINE = '#8a5f47';   // contornos de seleção
const OLD = ['#2b2926', '#2f5fb3', '#c0392b', '#3d7a4f', '#d9799b', '#f2b632'], COLORS = ['#2b2926', '#43607f', '#a9503d', '#66794a', '#cf8e98', '#dba53f'];
const SIZES = { pen: [1.1, 1.9, 3.2], mark: [9, 15, 24], erase: [5, 12, 24], text: [13, 18, 26], lasso: [], hand: [] };
// touch: o dedo escreve? null = decide pelo aparelho (celular sim, iPad não)
const S = { cols: COLORS.slice(), tool: 'pen', touch: null, realPen: false, flatPen: false, seenPhone: false, hand: {}, half: true, last: null,
  pen: { c: COLORS[0], w: 1, n: 'f' }, mark: { c: COLORS[5], w: 1 }, erase: { w: 1 }, text: { c: COLORS[0], w: 1, f: 'Architects Daughter' }, lasso: { c: COLORS[0] } };
const isPhone = () => Math.min(innerWidth, innerHeight) < 560;
/* Caneta comum (sem Bluetooth) chega como toque de dedo: enquanto nenhuma caneta "de verdade" aparecer, o toque escreve. */
const touchWrites = () => S.touch ?? (isPhone() || !S.realPen);
let barLate = false;   // a barra muda só no fim do traço, para nada andar debaixo da caneta
const sawPen = e => { penSeen = true; lastPen = e.timeStamp; if (!S.realPen) { S.realPen = barLate = true; saveS(); } };
const saveS = () => Store.put('settings', JSON.parse(JSON.stringify(S)));
const tpl = () => P.pages[order[cur].t];

let toastT;
function toast(m, ms = 1600) { const t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }
function ask(m) { return new Promise(ok => { const d = $('dlg'); d.querySelector('p').textContent = m; d.returnValue = 'n';
  d.querySelectorAll('button').forEach(b => b.onclick = () => d.close(b.value)); d.onclose = () => ok(d.returnValue === 'y'); d.showModal(); }); }

/* ---------- barra ---------- */
const histBtns = () => { $('undo').disabled = !undo.length; $('redo').disabled = !redo.length; };
function drawBar() {
  for (const b of $('tools').children) if (!['img', 'stick'].includes(b.dataset.tool)) b.setAttribute('aria-pressed', b.dataset.tool === 'zoom' ? Z.on : b.dataset.tool === S.tool);
  // cores e espessuras ficam sempre no lugar; quando a ferramenta não usa, só apagam
  const o = S[S.tool], oc = o.c ? o : S.pen, os = SIZES[S.tool].length ? S.tool : 'pen', ow = S[os], cs = $('colors'), ss = $('sizes'); cs.textContent = ss.textContent = '';
  {
    S.cols.forEach((c, n) => { const b = document.createElement('button'); b.innerHTML = '<i></i>'; b.firstChild.style.background = c;
      b.setAttribute('aria-label', 'Cor ' + c); b.disabled = !o.c; b.setAttribute('aria-pressed', n === colAt(oc)); b.onclick = () => { if (n === colAt(oc) && o.c) return openCols(); o.c = c; o.ci = n; drawBar(); saveS(); }; cs.append(b); });
    const b = document.createElement('button'); b.id = 'colEd'; b.innerHTML = icon(ICONS.tune); b.disabled = !o.c; b.setAttribute('aria-label', 'Editar as cores'); b.onclick = openCols; cs.append(b);
  }
  SIZES[os].forEach((w, n) => { const b = document.createElement('button'), d = [6, 11, 17][n]; b.innerHTML = `<i style="width:${d}px;height:${d}px"></i>`;
    b.setAttribute('aria-label', ['Fino', 'Médio', 'Grosso'][n]); b.setAttribute('aria-pressed', n === ow.w); b.disabled = !SIZES[S.tool].length; b.onclick = () => { o.w = n; drawBar(); saveS(); }; ss.append(b); });
  $('sty').innerHTML = `<i style="background:${oc.c};width:${[14, 20, 26][ow.w]}px;height:${[14, 20, 26][ow.w]}px"></i>`; $('sty').disabled = !o.c && !SIZES[S.tool].length;
  histBtns(); 
  const mt = order[cur].t, ms = $('months'), on = ms.children[mt >= 4 && mt < 52 ? (mt - 4 >> 2) + 2 : 0]; if (on) ms.scrollLeft = on.offsetLeft - ms.offsetLeft - ms.clientWidth / 2 + on.offsetWidth / 2;
  [...$('months').children].forEach((b, i) => b.setAttribute('aria-pressed', i > 1 ? mt >= 4 && mt < 52 && (mt - 4 >> 2) === i - 2 : mt === [2, 72][i]));
  $('prev').disabled = cur === 0; $('next').disabled = cur === order.length - 1 && !halves();
}
/* cores favoritas: cada bolinha pode virar o tom que a pessoa quiser */
const colAt = o => S.cols[o.ci] === o.c ? o.ci : S.cols.indexOf(o.c);
const hsl = (h, s, l) => { s /= 100; l /= 100; const f = n => { const k = (n + h / 30) % 12, v = l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); return Math.round(v * 255).toString(16).padStart(2, 0); }; return '#' + f(0) + f(8) + f(4); };
const TONES = [84, 70, 56, 42, 27].flatMap(l => [[345, 52], [12, 50], [38, 58], [78, 32], [155, 28], [208, 38], [268, 28], [32, 7]].map(([h, s]) => hsl(h, s, l)));
function setCol(n, v) { const was = S.cols[n], me = S[S.tool]; for (const k of ['pen', 'mark', 'text', 'lasso']) { const o = S[k]; if (colAt(o) === n && o.c === was) { o.c = v; o.ci = n; } } S.cols[n] = v; me.c = v; me.ci = n; saveS(); drawBar(); }
function openCols() {
  closePops(); const o = S[S.tool]; if (!o.c) return; let n = Math.max(0, colAt(o)); const box = $('opts'); box.className = 'cols'; box.hidden = false;
  const el = (t, p, txt) => { const e = document.createElement(t); if (txt) e.textContent = txt; p.append(e); return e; };
  const paint = () => { box.textContent = ''; el('h2', box, 'Suas cores'); el('p', box, 'Escolha a bolinha e depois o tom');
    const top = el('div', box); top.className = 'row'; S.cols.forEach((c, i) => { const b = el('button', top); el('i', b).style.background = c; b.setAttribute('aria-label', 'Bolinha ' + (i + 1)); b.setAttribute('aria-pressed', i === n); b.onclick = () => { n = i; o.c = c; o.ci = i; saveS(); drawBar(); paint(); }; });
    const g = el('div', box); g.className = 'tones'; for (const c of TONES) { const b = el('button', g); b.style.background = c; b.setAttribute('aria-label', 'Tom ' + c); b.setAttribute('aria-pressed', c === S.cols[n]); b.onclick = () => { setCol(n, c); paint(); }; }
    const end = el('div', box); end.className = 'row end'; const l = el('label', end, 'Qualquer tom'), i = el('input', l); i.type = 'color'; i.value = S.cols[n]; i.oninput = () => { setCol(n, i.value); top.children[n].firstChild.style.background = i.value; }; i.onchange = () => paint();
    el('button', end, 'Originais').onclick = () => { COLORS.forEach((c, i) => { if (S.cols[i] !== c) { const t = S[S.tool], keep = [t.c, t.ci], mine = colAt(t) === i; setCol(i, c); if (!mine) [t.c, t.ci] = keep; } }); saveS(); drawBar(); paint(); };
    el('button', end, 'Pronto').onclick = closePops; end.lastChild.className = 'go'; };
  paint();
}
const closePops = () => { $('pop').hidden = $('opts').hidden = true; $('styBox').classList.remove('open'); };
/* tipos de caneta e fontes: flutua sobre a página, sem mexer na barra */
function openOpts() {
  const pen = S.tool === 'pen', box = $('opts'); box.textContent = ''; box.hidden = false; box.className = pen ? 'pens' : editing ? 'fonts edit' : 'fonts';
  for (const [v, l] of pen ? PENS : FONTS) { const b = document.createElement('button'); b.setAttribute('aria-pressed', v === (pen ? S.pen.n : editing?.it.f ?? S.text.f));
    if (pen) { const c = document.createElement('canvas'), g = c.getContext('2d'), it = { k: 'pen', c: S.pen.c, w: 3.4, n: v, p: [] }; c.width = 220; c.height = 72; g.scale(2, 2);
      for (let i = 0; i <= 44; i++) { const t = i / 44, x = 10 + 90 * t + 9 * Math.sin(t * 19), y = 18 + 11 * Math.cos(t * 19) * (1 - .3 * t), dx = 90 + 171 * Math.cos(t * 19), dy = -209 * Math.sin(t * 19), m = Math.hypot(dx, dy); it.p.push(x, y, v === 'c' ? .08 + .84 * Math.abs(dx * .64 + dy * .77) / m : v === 'b' ? .5 : (v === 'p' ? .42 : .55) + .22 * dy / m); }
      draw(g, taper(it)); b.append(c, l); } else { b.textContent = l; b.style.fontFamily = v ? `"${v}"` : ''; }
    b.onclick = () => { if (pen) S.pen.n = v; else { S.text.f = v; if (editing) { editing.src ||= editing.it; editing.f0 ??= editing.it.f || ''; editing.it = { ...editing.it, f: v }; editing.a.style.fontFamily = v ? `"${v}"` : ''; editing.fit(); } } saveS(); if (pen) closePops(); else openOpts(); }; box.append(b); }
}
$('opts').addEventListener('pointerdown', e => { if (editing) e.preventDefault(); }); $('opts').addEventListener('mousedown', e => { if (editing) e.preventDefault(); });
$('sty').onclick = () => { $('pop').hidden = $('opts').hidden = true; $('styBox').classList.toggle('open'); };
$('tools').onclick = e => { const b = e.target.closest('button'); if (!b) return; const again = b.dataset.tool === S.tool, was = !$('opts').hidden; closePops(); if (b.dataset.tool === 'img') return pickImage(false); if (b.dataset.tool === 'stick') return openStickers(); if (b.dataset.tool === 'zoom') return zToggle(); if (!['pen', 'mark', 'erase'].includes(b.dataset.tool)) zToggle(false); commitText(); clearSel(); S.tool = b.dataset.tool; drawBar(); saveS(); if (!(was && again) && (S.tool === 'text' || S.tool === 'pen' && again)) openOpts(); };

/* ---------- desenho ---------- */
const setT = c => c.setTransform(view.s * dpr, 0, 0, view.s * dpr, view.x * dpr, view.y * dpr);
const wipe = c => { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, ink.width, ink.height); setT(c); };
/* f: tinta permanente, b: esferográfica, p: pincel, c: caligrafia (ponta chata). Sem tipo: traços feitos antes de existirem canetas. */
const penW = (w, p, n) => n === 'f' ? w * (.45 + 1.1 * p) : n === 'b' ? w * (.86 + .14 * p) : n === 'p' ? w * (.3 + 3 * Math.pow(p, 1.4)) : n === 'c' ? w * (.3 + 1.7 * p) : w * (.35 + 1.15 * Math.pow(p, .7));
/* Caneta: o traço é uma forma única preenchida (sem emendas), com largura contínua. Fica em cache por traço. */
const paths = new WeakMap();
/* Catmull-Rom centrípeta: a linha passa exatamente por onde a caneta passou e fica redonda mesmo com poucos pontos. */
const round = (a, b, c) => {                  // ajuste para que poucos pontos numa volta formem um arco de círculo; quinas ficam como estão
  const o = Math.abs(Math.atan2((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]), (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1])));
  return o < .02 || o > 1.75 ? 1 : Math.min(1.45, 4 * Math.tan(o / 4) / Math.sin(o)); };
function segment(p, i, n, out) {                 // trecho entre os pontos i e i+1
  const at = i => { i = Math.max(0, Math.min(n - 1, i)) * 3; return [p[i], p[i + 1]]; };
  const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), g = (u, v) => Math.sqrt(Math.hypot(v[0] - u[0], v[1] - u[1])), t1 = g(a, b), t2 = g(b, c), t3 = g(c, d); if (!t2) return;
  const tan = k => [t1 ? (c[k] - b[k]) + t2 * ((b[k] - a[k]) / t1 - (c[k] - a[k]) / (t1 + t2)) : 0, t3 ? (c[k] - b[k]) + t2 * ((d[k] - c[k]) / t3 - (d[k] - b[k]) / (t2 + t3)) : 0];
  let X = tan(0), Y = tan(1); if (!t1) { X[0] = (3 * (c[0] - b[0]) - X[1]) / 2; Y[0] = (3 * (c[1] - b[1]) - Y[1]) / 2; } if (!t3) { X[1] = (3 * (c[0] - b[0]) - X[0]) / 2; Y[1] = (3 * (c[1] - b[1]) - Y[0]) / 2; }
  const f1 = t1 ? round(a, b, c) : 1, f2 = t3 ? round(b, c, d) : 1; X[0] *= f1; Y[0] *= f1; X[1] *= f2; Y[1] *= f2;
  const m = Math.max(1, Math.min(16, Math.ceil(t2 * t2 / 1.2))), q0 = p[i * 3 + 2], q1 = p[i * 3 + 5];
  for (let j = 1; j <= m; j++) { const t = j / m, e = t * t, f = e * t, h0 = 2 * f - 3 * e + 1, h1 = f - 2 * e + t, h2 = 3 * e - 2 * f, h3 = f - e;
    out.push([h0 * b[0] + h1 * X[0] + h2 * c[0] + h3 * X[1], h0 * b[1] + h1 * Y[0] + h2 * c[1] + h3 * Y[1], q0 + (q1 - q0) * t]); }
}
function spline(p) { const n = p.length / 3, out = [[p[0], p[1], p[2]]]; for (let i = 0; i < n - 1; i++) segment(p, i, n, out); return out; }
function inkPath(p, w, nib) {
  const body = new Path2D(), dots = new Path2D(), n = p.length / 3, S = [];
  const dot = (x, y, r) => { dots.moveTo(x + r, y); dots.arc(x, y, r, 0, 2 * Math.PI); };
  if (n === 1) { dot(p[0], p[1], penW(w, p[2], nib) * .6); return { body, dots }; }
  for (const [x, y, q] of spline(p)) { const l = S[S.length - 1]; if (!l || Math.hypot(x - l[0], y - l[1]) > .06) S.push([x, y, penW(w, q, nib) / 2]); }
  if (S.length === 1) { dot(...S[0]); return { body, dots }; }
  const L = [], R = []; let px = 0, py = 0;
  S.forEach(([x, y, r], i) => { const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)]; let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    if (i && dx * px + dy * py < .8) dot(x, y, r); px = dx; py = dy; L.push([x + dy * r, y - dx * r]); R.push([x - dy * r, y + dx * r]); });
  dot(...S[0]); dot(...S[S.length - 1]);
  const o = L.concat(R.reverse()); body.moveTo(o[0][0], o[0][1]);
  for (let i = 1; i < o.length - 1; i++) body.quadraticCurveTo(o[i][0], o[i][1], (o[i][0] + o[i + 1][0]) / 2, (o[i][1] + o[i + 1][1]) / 2);
  body.lineTo(...o[o.length - 1]); body.closePath(); return { body, dots };
}
function markPath(p) { const c = new Path2D(); spline(p).forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); if (p.length === 3) c.lineTo(p[0] + .01, p[1]); return c; }
const FONTS = [['Architects Daughter', 'Architects Daughter'], ['Kalam', 'Kalam'], ['Indie Flower', 'Indie Flower'], ['Shadows Into Light', 'Shadows'], ['Patrick Hand', 'Patrick Hand'], ['Coming Soon', 'Coming Soon'], ['Caveat', 'Caveat'], ['Yellowtail', 'Yellowtail'], ['Caprasimo', 'Caprasimo'], ['DM Serif Display', 'DM Serif'], ['Poiret One', 'Poiret One'], ['Montserrat', 'Montserrat'], ['', 'Padrão']];
const PENS = [['f', 'Tinta'], ['b', 'Fina e firme'], ['p', 'Pincel'], ['c', 'Bico chato']];
const fontOf = it => `${it.w}px ${it.f ? `"${it.f}",` : ''}-apple-system,system-ui,sans-serif`;
function draw(c, it) {
  if (it.k === 'img') return drawPic(c, it);
  if (it.p) { let q = paths.get(it); if (!q) paths.set(it, q = it.k === 'pen' ? inkPath(it.p, it.w, it.n) : markPath(it.p));
    if (it.k === 'pen') { c.fillStyle = it.c; c.fill(q.body); c.fill(q.dots); return; }
    c.save(); c.globalAlpha = .35; c.strokeStyle = it.c; c.lineWidth = it.w; c.lineCap = c.lineJoin = 'round'; c.stroke(q); c.restore(); return; }
  c.fillStyle = it.c; c.font = fontOf(it); c.textBaseline = 'top';
  it.v.split('\n').forEach((l, n) => c.fillText(l, it.x, it.y + n * it.w * 1.3 + it.w * .15));
}
let drawn = null, cost = 0;                 // última vista desenhada e quanto tempo levou
function render(moving) {
  if (moving !== true) flipBtn();
  if (moving === true && cost > 9 && drawn) {   // iPad antigo ou página cheia: move a imagem pronta e redesenha ao soltar
    const k = view.s / drawn.s; pageEl.style.transform = `translate(${view.x}px,${view.y}px) scale(${view.s})`;
    ink.style.transform = `translate(${view.x - drawn.x * k}px,${view.y - drawn.y * k}px) scale(${k})`; wipe(lctx); zBox(); return drawSel();
  }
  const t0 = performance.now(); ink.style.transform = ''; drawn = { ...view };
  pageEl.style.transform = `translate(${view.x}px,${view.y}px) scale(${view.s})`;
  wipe(ictx); ictx.save(); ictx.beginPath(); ictx.rect(0, 0, W, H); ictx.clip();
  for (const it of items) if (it !== editing?.it) draw(ictx, it);
  ictx.restore(); cost = performance.now() - t0; wipe(lctx); drawSel(); zBox(); zRender(); if (act?.t === 'draw') { act.segs = null; paintLive(); }
}
let raf = 0; const later = () => { raf ||= requestAnimationFrame(() => { raf = 0; render(!!act && (act.t === 'pan' || act.t === 'pinch')); }); };
function clampView() {
  view.s = Math.min(fit * 6, Math.max(fit, view.s)); const w = W * view.s, h = H * view.s;
  view.x = w <= vw ? (vw - w) / 2 : Math.min(0, Math.max(vw - w, view.x));
  view.y = h <= vh ? (vh - h) / 2 : Math.min(0, Math.max(vh - h, view.y));
}
const halves = () => !Z.on && rest > fit * 1.02;
const atRest = () => Math.abs(view.s - rest) < rest * .01;
const side = x => { const r = vw - W * view.s; return x <= r + 2 ? 1 : x >= -2 ? 0 : .5; };   // 0 = metade esquerda, 1 = direita
function settle(k) { view.s = rest; view.x = (vw - W * rest) * k; view.y = 0; clampView(); }
let anim = 0;
const slide = k => glide((vw - W * view.s) * k);
function glide(x1) { const x0 = view.x, t0 = performance.now(), d = matchMedia('(prefers-reduced-motion:reduce)').matches ? 1 : 200, my = ++anim;
  const f = t => { if (my !== anim) return; const u = Math.min(1, Math.max(0, (t - t0) / d)); view.x = x0 + (x1 - x0) * (1 - (1 - u) ** 3); render(u < 1); if (u < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }
function resize() {
  document.body.classList.toggle('phone', isPhone()); document.body.classList.toggle('wide', innerWidth > innerHeight);
  if (Z.on) { Z.w ||= S.zoomW || (isPhone() ? 150 : 200); zPad(S.zoomH ? S.zoomH * innerHeight : zpad.clientHeight); }
  const was = atRest(), mid = (vw / 2 - view.x) / view.s / W; vw = stage.clientWidth; vh = stage.clientHeight; if (!vw || !vh) return;
  anim++; dpr = Math.min(3, devicePixelRatio || 1);
  for (const c of [ink, live]) { c.width = vw * dpr; c.height = vh * dpr; }
  fit = Math.min(vw / W, vh / H); const up = innerHeight > innerWidth; rest = Z.on ? Math.max(fit, vw / W) : up && S.half ? Math.max(fit, Math.min(vh / H, vw * 1.9 / W)) : fit;
  document.body.classList.toggle('up', up); document.body.classList.toggle('half', halves()); $('fit').setAttribute('aria-pressed', halves());
  if (was) settle(mid > .5 ? 1 : 0); else clampView(); zSize(); zShow(true); render();
}
$('fit').onclick = () => { commitText(); S.half = !S.half; saveS(); view.s = rest; resize(); toast(S.half ? 'Meia página: a setinha na borda mostra a outra metade' : 'Página inteira', 2200); };

/* ---------- histórico e páginas ---------- */
function commit(next) { const add = !editing && !sel && next.length === items.length + 1 && next[next.length - 1].k !== 'text' && next[next.length - 2] === items[items.length - 1] && !raf; undo.push(items); if (undo.length > 100) undo.shift(); redo = []; items = next; persist();
  if (add) { ictx.save(); ictx.beginPath(); ictx.rect(0, 0, W, H); ictx.clip(); draw(ictx, next[next.length - 1]); ictx.restore(); wipe(lctx); if (Z.on) { zClear(zl); draw(zi, next[next.length - 1]); } } else render();   // traço novo: não redesenha a página toda
  histBtns(); }
const persist = () => Store.save(order[cur].id, items);
const saveOrder = () => Store.save('order', order.slice());
$('undo').onclick = () => { commitText(); if (!undo.length) return; clearSel(); redo.push(items); items = undo.pop(); persist(); render(); drawBar(); };
$('redo').onclick = () => { commitText(); if (!redo.length) return; clearSel(); undo.push(items); items = redo.pop(); persist(); render(); drawBar(); };
let nav = 0;
const steps = new Map();
async function go(i, k = 0) {
  if (i < 0 || i >= order.length) return;
  commitText(); clearSel(); cancelStroke(); const my = ++nav; const o = order[i];
  const got = await Store.load(o.id); if (my !== nav) return;
  steps.set(order[cur].id, { items, undo, redo }); const h = steps.get(o.id), same = h && h.items === got;   // cada página lembra o que dá para desfazer
  cur = i; items = got || []; undo = same ? h.undo : []; redo = same ? h.redo : []; S.last = o.id; saveS();
  bg.src = P.pages[o.t].img; anim++; settle(i === 0 ? .5 : k); zShow(true); render(); drawBar(); toast(label(i)); refresh(o.id);
  for (const n of [i - 1, i + 1]) if (order[n]) new Image().src = P.pages[order[n].t].img;
}
// A conta tem versão mais nova: mostra sem interromper quem está escrevendo.
async function refresh(id) {
  if (wantedPics.has(id)) { wantedPics.delete(id); await Store.pull(id).catch(() => {}); return later(); }
  if (id !== 'order' && order[cur].id !== id) return;
  try { await Store.pull(id); } catch { return; }
  if (act || editing) return setTimeout(refresh, 400, id);
  const v = await Store.load(id); if (!v) return;
  if (id === 'order') { const me = order[cur].id; order = v.filter(o => P.pages[o.t]); const i = order.findIndex(o => o.id === me); if (i < 0) return go(0); cur = i; return drawBar(); }
  if (order[cur].id === id && v !== items) { clearSel(); items = v; undo = []; redo = []; render(); drawBar(); }
}
function label(i) { const o = order[i], t = P.pages[o.t].title; if (o.id === 'p' + o.t) return t;
  let n = 1; for (const q of order) { if (q.t === o.t) { if (q === o) break; n++; } } return `${t} (${n})`; }
const goT = t => go(order.findIndex(o => o.id === 'p' + t));
function step(d, from = view.x) {              // meia página por vez quando em pé
  if (halves() && atRest() && cur > 0 && side(from) !== (d > 0 ? 1 : 0)) return slide(d > 0 ? 1 : 0);
  if (order[cur + d]) return go(cur + d, d < 0 && halves() ? 1 : 0); return false;
}
$('prev').onclick = () => step(-1); $('next').onclick = () => step(1);
$('menu').onclick = () => goT(P.menu);
/* em pé: a setinha na borda mostra a outra metade; dois dedos trocam de página */
$('flip').onclick = () => { commitText(); slide(view.x < (vw - W * view.s) / 2 ? 0 : 1); };
function flipBtn() { const f = $('flip'), on = halves() && atRest() && cur > 0; f.hidden = !on; if (!on) return; const r = view.x < (vw - W * view.s) / 2; if (f.dataset.r !== String(r)) { f.dataset.r = r; f.innerHTML = icon(ICONS[r ? 'left' : 'right']); f.setAttribute('aria-label', r ? 'Ver a metade esquerda' : 'Ver a metade direita'); } }

/* ---------- geometria ---------- */
const pt = e => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left - view.x) / view.s, (e.clientY - r.top - view.y) / view.s]; };
const segD = (x, y, a, b, c, d) => { const u = c - a, v = d - b, l = u * u + v * v, t = l ? Math.max(0, Math.min(1, ((x - a) * u + (y - b) * v) / l)) : 0; return Math.hypot(x - a - t * u, y - b - t * v); };
function box(it) {
  if (it.k === 'img') { const q = corners(it), X = q.map(v => v[0]), Y = q.map(v => v[1]); return [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)]; }
  if (it.k === 'text') { ictx.save(); ictx.font = fontOf(it); const ls = it.v.split('\n'), w = Math.max(...ls.map(l => ictx.measureText(l).width)); ictx.restore(); return [it.x, it.y, it.x + w, it.y + ls.length * it.w * 1.3]; }
  let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < it.p.length; i += 3) { a = Math.min(a, it.p[i]); c = Math.max(c, it.p[i]); b = Math.min(b, it.p[i + 1]); d = Math.max(d, it.p[i + 1]); } return [a, b, c, d];
}
function hit(it, x, y, r) {
  if (it.k === 'img') { const [u, v] = local(it, x, y); return Math.abs(u) < it.w / 2 + r && Math.abs(v) < it.h / 2 + r; }
  if (it.k === 'text') { const b = box(it); return x > b[0] - r && x < b[2] + r && y > b[1] - r && y < b[3] + r; }
  const p = it.p, q = r + it.w / 2; if (p.length === 3) return Math.hypot(x - p[0], y - p[1]) < q;
  for (let i = 3; i < p.length; i += 3) if (segD(x, y, p[i - 3], p[i - 2], p[i], p[i + 1]) < q) return true; return false;
}
const inside = (poly, x, y) => { let r = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [c, d] = poly[j]; if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) r = !r; } return r; };
const shift = (it, dx, dy) => !it.p ? { ...it, x: it.x + dx, y: it.y + dy } : { ...it, p: it.p.map((v, i) => i % 3 === 0 ? v + dx : i % 3 === 1 ? v + dy : v) };
const linkAt = (x, y, slop = 0) => { let best = null, bd = slop + .01; for (const l of tpl().links) { const d = Math.hypot(Math.max(l[0] - x, 0, x - l[0] - l[2]), Math.max(l[1] - y, 0, y - l[1] - l[3])); if (d < bd) { bd = d; best = l; } } return best; };

/* ---------- imagens e stickers ----------
   item: { k:'img', a: arquivo, x,y: centro, w,h: tamanho na página, r: giro, cr: recorte [x,y,w,h] de 0 a 1, m: forma do recorte }
   O arquivo fica guardado à parte e inteiro, então dá para recortar de novo depois. */
const pics = new Map(), wantedPics = new Set();
function pic(a) {                                 // imagem pronta para desenhar, ou null enquanto carrega
  const g = pics.get(a); if (g) return g.ok || null; const o = {}; pics.set(a, o);
  (async () => { let src = a.startsWith('s:') ? STICKERS.get(a.slice(2))?.u : null;
    if (!src) { let v = await Store.load(a); if (!v) { await Store.pull(a); v = await Store.load(a); } src = v?.[0]?.d; if (!src) { if (!a.startsWith('s:')) wantedPics.add(a); throw 0; } }
    const i = new Image(); await new Promise((ok, no) => { i.onload = ok; i.onerror = no; i.src = src; });
    if (a.startsWith('s:')) { const c = document.createElement('canvas'); const z = STICKERS.get(a.slice(2)), k = 600 / Math.max(z.w, z.h); c.width = Math.round(z.w * k); c.height = Math.round(z.h * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); o.ok = c; } else o.ok = i;
    later(); })().catch(() => pics.delete(a));
  return null;
}
const picSize = g => [g.naturalWidth || g.width, g.naturalHeight || g.height];
function shape(c, m, x, y, w, h) {                // desenha a forma do recorte no caminho atual
  if (m?.p) { m.p.forEach(([u, v], i) => i ? c.lineTo(x + u * w, y + v * h) : c.moveTo(x + u * w, y + v * h)); c.closePath(); }
  else if (m === 'oval') c.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, 2 * Math.PI);
  else if (m === 'round') { const r = Math.min(w, h) * .16; c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  else if (m === 'heart') { const q = (u, v) => [x + u * w, y + v * h]; c.moveTo(...q(.5, 1)); c.bezierCurveTo(...q(-.32, .46), ...q(.06, -.24), ...q(.5, .16)); c.bezierCurveTo(...q(.94, -.24), ...q(1.32, .46), ...q(.5, 1)); c.closePath(); }
  else if (m === 'star') { for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? .235 : .525; c[i ? 'lineTo' : 'moveTo'](x + (.5 + r * Math.cos(a)) * w, y + (.525 + r * Math.sin(a)) * h); } c.closePath(); }
  else c.rect(x, y, w, h);
}
function drawPic(c, it) {
  const g = pic(it.a); c.save(); c.translate(it.x, it.y); c.rotate(it.r || 0); const x = -it.w / 2, y = -it.h / 2;
  if (!g) { c.fillStyle = '#0001'; c.fillRect(x, y, it.w, it.h); c.restore(); return; }
  const [W0, H0] = picSize(g), k = it.cr || [0, 0, 1, 1]; if (it.m && it.m !== 'rect') { c.beginPath(); shape(c, it.m, x, y, it.w, it.h); c.clip(); }
  c.imageSmoothingQuality = 'high'; c.drawImage(g, k[0] * W0, k[1] * H0, k[2] * W0, k[3] * H0, x, y, it.w, it.h); c.restore();
}
const turned = (it, dx, dy) => { const s = Math.sin(it.r || 0), c = Math.cos(it.r || 0); return [it.x + dx * c - dy * s, it.y + dx * s + dy * c]; };
const local = (it, x, y) => { const s = Math.sin(it.r || 0), c = Math.cos(it.r || 0), dx = x - it.x, dy = y - it.y; return [dx * c + dy * s, dy * c - dx * s]; };
const corners = it => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => turned(it, u * it.w / 2, v * it.h / 2));
const onePic = () => sel?.length === 1 && sel[0].k === 'img' ? sel[0] : null;
const topPic = (x, y) => { for (let i = items.length - 1; i >= 0; i--) if (items[i].k === 'img' && hit(items[i], x, y, 0)) return items[i]; return null; };
const knob = it => turned(it, 0, it.h / 2 + 30 / view.s);
function grabPic(x, y) { const it = onePic(); if (!it) return null; const R = 24 / view.s, near = q => Math.hypot(q[0] - x, q[1] - y) < R; if (near(knob(it))) return 'turn'; const i = corners(it).findIndex(near); return i < 0 ? null : i; }
function choose(it) { S.tool = 'lasso'; sel = [it]; render(); drawBar(); saveS(); }
function place(p) {                               // entra no meio do que está à vista, já selecionada
  zToggle(false); commitText(); clearSel(); $('stk').hidden = true;
  const x = Math.max(0, Math.min(W, (vw / 2 - view.x) / view.s)), y = Math.max(0, Math.min(H, (vh / 2 - view.y) / view.s)), it = { k: 'img', r: 0, ...p, x: Math.round(x), y: Math.round(y) };
  S.tool = 'lasso'; sel = [it]; commit([...items, it]); drawBar(); saveS();
}
async function readImage(f) {                     // foto do aparelho → arquivo leve
  const u = URL.createObjectURL(f), i = new Image(); try { await new Promise((ok, no) => { i.onload = ok; i.onerror = no; i.src = u; });
    const t = document.createElement('canvas'), q = t.getContext('2d'); let [w, h] = picSize(i); if (!w || !h) { w = h = 800; }
    t.width = t.height = 48; q.drawImage(i, 0, 0, 48, 48); const d = q.getImageData(0, 0, 48, 48).data; let clear = false; if (f.type !== 'image/jpeg') for (let n = 3; n < d.length; n += 4) if (d[n] < 250) { clear = true; break; }
    const k = Math.min(1, (clear ? 1000 : 1600) / Math.max(w, h)); t.width = Math.round(w * k); t.height = Math.round(h * k); q.imageSmoothingQuality = 'high'; q.drawImage(i, 0, 0, t.width, t.height);
    const a = 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); await Store.save(a, [{ k: 'a', d: clear ? t.toDataURL('image/png') : t.toDataURL('image/jpeg', .85) }]);
    const n = new Image(); n.src = (await Store.load(a))[0].d; await new Promise((ok, no) => { n.onload = ok; n.onerror = no; }); pics.set(a, { ok: n }); return { a, w: t.width, h: t.height };
  } finally { URL.revokeObjectURL(u); } }
let forSticker = false;
function pickImage(st) { closePops(); commitText(); forSticker = st; $('photo').click(); }
$('photo').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; let g; toast('Abrindo a imagem…', 9000);
  try { g = await readImage(f); } catch { return toast('Não consegui abrir essa imagem. Tente JPG ou PNG', 3500); } toast('Pronto', 400);
  if (forSticker) return openCrop({ a: g.a, r: 0, w: g.w, h: g.h }, 'Novo sticker', async p => { const v = (await Store.load('stickers')) || []; await Store.save('stickers', [{ k: 'st', a: p.a, cr: p.cr, m: p.m, q: +(p.w / p.h).toFixed(4) }, ...v]); openStickers(); });
  const k = Math.min(W * .4 / g.w, H * .5 / g.h, vw / view.s * .6 / g.w); place({ a: g.a, w: g.w * k, h: g.h * k }); };

/* gaveta de stickers */
let editSt = false;
async function openStickers() {
  closePops(); commitText(); const box = $('stkGrid'), own = (await Store.load('stickers')) || []; box.textContent = ''; $('stk').hidden = false; if (!own.length) editSt = false;
  $('stkEdit').hidden = !own.length; $('stkEdit').textContent = editSt ? 'Pronto' : 'Remover';
  const title = t => { const h = document.createElement('h2'); h.textContent = t; box.append(h); };
  if (own.length) title('Meus stickers');
  for (const s of own) { const b = document.createElement('button'), c = document.createElement('canvas'), g = c.getContext('2d'), z = 144, w = s.q > 1 ? z : z * s.q, h = s.q > 1 ? z / s.q : z; c.width = c.height = z; b.append(c); b.setAttribute('aria-label', editSt ? 'Remover sticker' : 'Meu sticker'); b.classList.toggle('rm', editSt);
    const paint = n => { if (!pic(s.a)) { if (n) setTimeout(paint, 120, n - 1); return; } drawPic(g, { a: s.a, cr: s.cr, m: s.m, x: z / 2, y: z / 2, w, h, r: 0 }); }; paint(40);
    b.onclick = async () => { if (editSt) { if (await ask('Remover este sticker da sua lista? Os que já estão nas páginas continuam lá.')) { await Store.save('stickers', own.filter(q => q !== s)); openStickers(); } return; } const k = 110 / Math.max(s.q, 1); place({ a: s.a, cr: s.cr, m: s.m, w: k * s.q, h: k }); }; box.append(b); }
  let grp = '';
  for (const [n, t] of STICKERS) { if (t.g !== grp) title(grp = t.g); const b = document.createElement('button'), i = document.createElement('img'); i.loading = 'lazy'; i.src = t.u; i.alt = n.replace('f-', ''); i.draggable = false; b.append(i);
    b.onclick = () => { const k = Math.sqrt(13000 / (t.w * t.h)); place({ a: 's:' + n, w: +(t.w * k).toFixed(1), h: +(t.h * k).toFixed(1) }); }; box.append(b); }
}
$('stkX').onclick = () => { $('stk').hidden = true; editSt = false; }; $('stkAdd').onclick = () => { editSt = false; pickImage(true); }; $('stkEdit').onclick = () => { editSt = !editSt; openStickers(); };

/* recorte: formas prontas, retângulo livre ou à mão */
let C = null; const cc = $('cropC'), cx = cc.getContext('2d');
const MODES = [['free', 'À mão livre'], ['rect', 'Personalizado'], ['square', 'Quadrado'], ['round', 'Arredondado'], ['oval', 'Círculo'], ['heart', 'Coração'], ['star', 'Estrela']];
for (const [m, l] of MODES) { const b = document.createElement('button'); b.textContent = l; b.dataset.m = m; b.onclick = () => cropMode(m); $('cropModes').append(b); }
const cropR = () => cc.getBoundingClientRect();
function openCrop(it, title, done) {
  const g = pic(it.a); if (!g) return toast('A imagem ainda está abrindo'); const [w, h] = picSize(g); $('stk').hidden = true; $('crop').hidden = false; $('cropT').textContent = title;
  const k = it.cr || [0, 0, 1, 1]; C = { it, g, w, h, done, pts: [], r: [k[0] * w, k[1] * h, k[2] * w, k[3] * h], drag: null };
  if (it.m?.p) C.pts = it.m.p.map(([u, v]) => [C.r[0] + u * C.r[2], C.r[1] + v * C.r[3]]);
  C.mode = it.m?.p ? 'free' : it.m && it.m !== 'rect' ? it.m : 'rect'; cropSize(); cropBar();
}
const locked = () => !['rect', 'free'].includes(C.mode);
function cropMode(m) { C.mode = m; if (m === 'free') C.pts = []; else if (locked()) { const [x, y, w, h] = C.r, s = Math.min(w, h); C.r = [x + (w - s) / 2, y + (h - s) / 2, s, s]; } cropBar(); cropPaint(); }
function cropBar() { for (const b of $('cropModes').children) b.setAttribute('aria-pressed', b.dataset.m === C.mode); $('cropH').textContent = C.mode === 'free' ? 'Contorne com o dedo ou a caneta a parte que quer guardar' : 'Puxe os cantos para ajustar e arraste para mover'; $('cropOk').disabled = C.mode === 'free' && C.pts.length < 8; }
function cropSize() { if (!C) return; const b = $('cropBox'), w = b.clientWidth, h = b.clientHeight, d = Math.min(2, devicePixelRatio || 1); cc.width = w * d; cc.height = h * d; C.d = d; C.k = Math.min((w - 48) / C.w, (h - 48) / C.h); C.ox = (w - C.w * C.k) / 2; C.oy = (h - C.h * C.k) / 2; cropPaint(); }
addEventListener('resize', () => cropSize());
function cropPaint() {
  const { d, k, ox, oy, w, h, r, mode, pts } = C; cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cc.width, cc.height); cx.setTransform(k * d, 0, 0, k * d, ox * d, oy * d); cx.drawImage(C.g, 0, 0, w, h);
  const path = () => { if (mode === 'free') pts.forEach(([x, y], i) => i ? cx.lineTo(x, y) : cx.moveTo(x, y)); else shape(cx, mode === 'square' ? 'rect' : mode, ...r); };
  const open = mode === 'free' && (C.drag || pts.length < 8); if (!open) { cx.beginPath(); cx.rect(-ox / k, -oy / k, w + 2 * ox / k, h + 2 * oy / k); path(); if (mode === 'free') cx.closePath(); cx.fillStyle = '#e4e1dccc'; cx.fill('evenodd'); }
  cx.beginPath(); path(); if (!open && mode === 'free') cx.closePath(); cx.lineJoin = 'round'; cx.lineWidth = 4 / k; cx.strokeStyle = '#fff'; cx.stroke(); cx.lineWidth = 2 / k; cx.strokeStyle = LINE; cx.stroke();
  if (mode !== 'free') { if (locked()) { cx.setLineDash([5 / k, 4 / k]); cx.lineWidth = 1 / k; cx.strokeRect(...r); cx.setLineDash([]); } for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { cx.beginPath(); cx.arc(r[0] + u * r[2], r[1] + v * r[3], 9 / k, 0, 7); cx.fillStyle = LINE; cx.fill(); cx.lineWidth = 2.5 / k; cx.strokeStyle = '#fff'; cx.stroke(); } }
}
const cpt = e => { const b = cropR(); return [(e.clientX - b.left - C.ox) / C.k, (e.clientY - b.top - C.oy) / C.k]; };
const lim = (v, a, b) => Math.max(a, Math.min(b, v));
for (const n of ['touchstart', 'touchmove']) cc.addEventListener(n, e => e.preventDefault(), { passive: false });
cc.addEventListener('pointerdown', e => { if (!C || C.drag) return; try { cc.setPointerCapture(e.pointerId); } catch {} const [x, y] = cpt(e), r = C.r;
  if (C.mode === 'free') { C.pts = [[lim(x, 0, C.w), lim(y, 0, C.h)]]; C.drag = { id: e.pointerId, t: 'free' }; return cropPaint(); }
  let best = -1, bd = 34 / C.k; [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([u, v], i) => { const d = Math.hypot(r[0] + u * r[2] - x, r[1] + v * r[3] - y); if (d < bd) { bd = d; best = i; } });
  C.drag = best >= 0 ? { id: e.pointerId, t: 'corner', i: best, r: r.slice(), x, y } : x > r[0] && x < r[0] + r[2] && y > r[1] && y < r[1] + r[3] ? { id: e.pointerId, t: 'move', r: r.slice(), x, y } : null; });
cc.addEventListener('pointermove', e => { const g = C?.drag; if (!g || g.id !== e.pointerId) return; const [x, y] = cpt(e);
  if (g.t === 'free') { const l = C.pts[C.pts.length - 1], X = lim(x, 0, C.w), Y = lim(y, 0, C.h); if (Math.hypot(X - l[0], Y - l[1]) * C.k > 3) C.pts.push([X, Y]); }
  else if (g.t === 'move') C.r = [lim(g.r[0] + x - g.x, 0, C.w - g.r[2]), lim(g.r[1] + y - g.y, 0, C.h - g.r[3]), g.r[2], g.r[3]];
  else { const L = g.i === 0 || g.i === 3, T = g.i < 2, fx = L ? g.r[0] + g.r[2] : g.r[0], fy = T ? g.r[1] + g.r[3] : g.r[1], min = Math.min(24 / C.k, C.w, C.h), mw = L ? fx : C.w - fx, mh = T ? fy : C.h - fy;
    let w = lim(g.r[2] + (L ? g.x - x : x - g.x), min, mw), h = lim(g.r[3] + (T ? g.y - y : y - g.y), min, mh); if (locked()) w = h = Math.min(Math.max(w, h), mw, mh); C.r = [L ? fx - w : fx, T ? fy - h : fy, w, h]; }
  cropPaint(); });
const cropUp = e => { if (!C?.drag || C.drag.id !== e.pointerId) return; C.drag = null; cropBar(); cropPaint(); }; cc.addEventListener('pointerup', cropUp); cc.addEventListener('pointercancel', cropUp);
$('cropX').onclick = () => { $('crop').hidden = true; C = null; };
$('cropAll').onclick = () => { C.mode = 'rect'; C.r = [0, 0, C.w, C.h]; cropBar(); cropPaint(); };
$('cropOk').onclick = () => { const { it, w, h, mode, done } = C; let r = C.r, m = mode === 'square' ? 'rect' : mode;
  if (mode === 'free') { const X = C.pts.map(q => q[0]), Y = C.pts.map(q => q[1]), x = Math.min(...X), y = Math.min(...Y); r = [x, y, Math.max(...X) - x, Math.max(...Y) - y]; if (r[2] < 4 || r[3] < 4) return toast('Contorne uma área maior'); const st = Math.max(1, C.pts.length / 240), q = []; for (let i = 0; i < C.pts.length; i += st) { const p = C.pts[Math.floor(i)]; q.push([+((p[0] - x) / r[2]).toFixed(4), +((p[1] - y) / r[3]).toFixed(4)]); } m = { p: q }; }
  const k = it.cr || [0, 0, 1, 1], s = it.w / (k[2] * w), cxy = it.x === undefined ? [undefined, undefined] : turned(it, (r[0] + r[2] / 2 - (k[0] + k[2] / 2) * w) * s, (r[1] + r[3] / 2 - (k[1] + k[3] / 2) * h) * s);
  $('crop').hidden = true; C = null; done({ ...it, x: cxy[0], y: cxy[1], w: r[2] * s, h: r[3] * s, cr: [r[0] / w, r[1] / h, r[2] / w, r[3] / h], m }); };

/* ---------- laço ---------- */
function clearSel() { if (!sel) return; sel = null; $('sel').hidden = true; wipe(lctx); }
function drawSel() {
  if (!sel) return; const b = [1e9, 1e9, -1e9, -1e9]; for (const it of sel) { const q = box(it); b[0] = Math.min(b[0], q[0]); b[1] = Math.min(b[1], q[1]); b[2] = Math.max(b[2], q[2]); b[3] = Math.max(b[3], q[3]); }
  sel.box = [b[0] - 8, b[1] - 8, b[2] + 8, b[3] + 8]; const [x, y, X, Y] = sel.box;
  const one = onePic(); lctx.strokeStyle = LINE; lctx.lineWidth = 1.5 / view.s;
  if (one) { const q = corners(one), k = knob(one), m = turned(one, 0, one.h / 2), u = 1 / view.s; lctx.beginPath(); q.forEach((v, i) => i ? lctx.lineTo(...v) : lctx.moveTo(...v)); lctx.closePath(); lctx.moveTo(...m); lctx.lineTo(...k); lctx.stroke();
    for (const v of [...q, k]) { lctx.beginPath(); lctx.arc(v[0], v[1], (v === k ? 11 : 8) * u, 0, 7); lctx.fillStyle = v === k ? '#fff' : LINE; lctx.fill(); lctx.lineWidth = 2 * u; lctx.strokeStyle = v === k ? LINE : '#fff'; lctx.stroke(); }
    lctx.strokeStyle = LINE; lctx.lineWidth = 1.8 * u; lctx.beginPath(); lctx.arc(k[0], k[1], 5 * u, .5, 5.2); lctx.stroke(); }
  else { lctx.setLineDash([6 / view.s, 4 / view.s]); lctx.strokeRect(x, y, X - x, Y - y); lctx.setLineDash([]); }
  $('selCrop').hidden = !one || one.a.startsWith('s:'); $('selCol').hidden = sel.every(i => i.k === 'img'); $('selBack').hidden = !one || items.length < 2; if (one) $('selBack').textContent = items[0] === one ? 'Pôr na frente' : 'Pôr atrás';
  const m = $('sel'); m.hidden = false; const top = y * view.s + view.y - 52;
  m.style.left = Math.max(4, Math.min(vw - m.offsetWidth - 4, x * view.s + view.x)) + 'px'; m.style.top = (top > 4 ? top : Math.min(vh - 50, Y * view.s + view.y + (one ? 48 : 8))) + 'px';
}
const swap = fn => { const m = new Map(sel.map(i => [i, fn(i)])), n = items.map(i => m.get(i) || i); sel = [...m.values()]; return n; };
$('selDel').onclick = () => { const s = new Set(sel); clearSel(); commit(items.filter(i => !s.has(i))); };
$('selDup').onclick = () => { sel = sel.map(i => shift(i, 14, 14)); commit([...items, ...sel]); };
$('selCrop').onclick = () => { const it = onePic(); if (it) openCrop(it, 'Recortar', n => { if (!items.includes(it)) return; sel = [n]; commit(items.map(i => i === it ? n : i)); }); };
$('selBack').onclick = () => { const it = onePic(); if (!it) return; const o = items.filter(i => i !== it); commit(items[0] === it ? [...o, it] : [it, ...o]); };
$('selCol').onclick = () => commit(swap(i => i.k === 'img' ? i : { ...i, c: S.lasso.c }));

/* ---------- texto ---------- */
function openText(it, isNew) {
  const a = document.createElement('textarea'); editing = { it, isNew, a }; a.value = it.v; a.setAttribute('aria-label', 'Texto'); a.spellcheck = false;
  const f = it.w * view.s; Object.assign(a.style, { left: it.x * view.s + view.x + 'px', top: it.y * view.s + view.y + 'px', font: fontOf({ w: f, f: it.f }).replace('px ', 'px/1.3 '), color: it.c });
  const grow = () => { a.style.width = a.style.height = '0'; a.style.width = Math.max(60, a.scrollWidth + f) + 'px'; a.style.height = a.scrollHeight + 'px'; };
  a.oninput = grow; a.onblur = () => commitText(); editing.fit = grow; stage.append(a); grow(); render(); a.focus(); openOpts();
}
function commitText() {
  if (!editing) return; const { it, isNew, a, f0 = it.f || '' } = editing, src = editing.src || it; editing = null; if ($('opts').classList.contains('edit')) closePops(); const v = a.value.replace(/\s+$/, ''); a.onblur = null; a.remove();
  if (isNew) { if (v) return commit([...items, { ...it, v }]); } else if (v !== it.v || (it.f || '') !== f0) return commit(v ? items.map(i => i === src ? { ...it, v } : i) : items.filter(i => i !== src));
  render();
}

/* ---------- janela de zoom para escrever: caixa azul na página, área ampliada embaixo ---------- */
const Z = { on: false, x: 60, y: 150, w: 0, line: 60 }, zpad = $('zpad'), zi = $('zink').getContext('2d'), zl = $('zlive').getContext('2d');
let zw = 0, zhp = 0, zt = 0, zanim = 0;
for (const [id, k] of [['zl', 'left'], ['zr', 'right'], ['ze', 'enter'], ['zm', 'minus'], ['zp', 'plus'], ['zx', 'close']]) $(id).innerHTML = icon(ICONS[k]);
const zh = () => Z.h || (zw ? Z.w * zhp / zw : 50),
  zLimits = () => { const T = $('work').clientHeight - $('ztop').offsetHeight, max = Math.min(T - 120, (T - 28) / (1 + Z.w / W)); return [Math.min(90, max), max]; },          // altura da área de escrita: a caixa inteira, com o canto de ajuste, sempre cabe na parte de cima
  zPad = h => { const [lo, hi] = zLimits(); h = Math.max(lo, Math.min(hi, h)); zpad.style.height = Math.round(h) + 'px'; return h; },
  zCorner = (x, y) => Math.hypot(x - Z.x - Z.w, y - Z.y - zh()) * view.s < Math.max(16, Math.min(24, Z.w * view.s * .35)), zs = () => zw / Z.w;
const zT = c => c.setTransform(zs() * dpr, 0, 0, zs() * dpr, -Z.x * zs() * dpr, -Z.y * zs() * dpr);
const zClear = c => { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, c.canvas.width, c.canvas.height); zT(c); };
const zpt = e => { const r = zpad.getBoundingClientRect(); return [Z.x + (e.clientX - r.left) / zs(), Z.y + (e.clientY - r.top) / zs()]; };
const zHit = (x, y) => { const m = 12 / view.s; return x > Z.x - m && x < Z.x + Z.w + m && y > Z.y - m && y < Z.y + zh() + m; };
const boxes = new WeakMap(), bounds = i => { let b = boxes.get(i); if (!b) { b = box(i); boxes.set(i, b); } return b; };
function zSize() { if (!Z.on) return; zw = zpad.clientWidth; zhp = zpad.clientHeight; Z.w ||= S.zoomW || (isPhone() ? 150 : 200); for (const c of [zi, zl]) { c.canvas.width = zw * dpr; c.canvas.height = zhp * dpr; } zMove(Z.x, Z.y); }
function zMove(x, y, line) { Z.x = Math.max(0, Math.min(W - Z.w, x)); Z.y = Math.max(0, Math.min(H - zh(), y)); if (line || act?.t === 'box') Z.line = Z.x; zBox(); zRender(); }
function zBox() { const b = $('zbox'); b.hidden = !Z.on; if (!Z.on) return; Object.assign(b.style, { transform: `translate(${Z.x * view.s + view.x}px,${Z.y * view.s + view.y}px)`, width: Z.w * view.s + 'px', height: zh() * view.s + 'px' }); }
function zRender() {
  if (!Z.on || !zw) return; zClear(zi); zClear(zl); zi.imageSmoothingEnabled = true; zi.imageSmoothingQuality = 'high'; if (bg.complete && bg.naturalWidth) zi.drawImage(bg, 0, 0, W, H);
  const X = Z.x + Z.w, Y = Z.y + zh(); for (const it of items) { const b = bounds(it), m = it.w; if (b[0] - m < X && b[2] + m > Z.x && b[1] - m < Y && b[3] + m > Z.y) draw(zi, it); }
}
bg.addEventListener('load', () => zRender());
function zShow(quiet) {                       // rola a página para a caixa ficar à vista
  if (!Z.on) return; const t = Z.y * view.s + view.y, h = zh() * view.s, l = Z.x * view.s + view.x, w = Z.w * view.s;
  if (t < 8 || t + h > vh - 8) view.y = vh / 2 - h / 2 - Z.y * view.s; if (l < 0 || l + w > vw) view.x = vw / 2 - w / 2 - Z.x * view.s; clampView(); if (!quiet) render();
}
function zGlide(x, y) { const x0 = Z.x, y0 = Z.y, t0 = performance.now(), my = ++zanim; x = Math.max(0, Math.min(W - Z.w, x)); y = Math.max(0, Math.min(H - zh(), y));
  const f = t => { if (my !== zanim) return; const u = Math.min(1, Math.max(0, (t - t0) / 180)), k = 1 - (1 - u) ** 3; zMove(x0 + (x - x0) * k, y0 + (y - y0) * k); if (u < 1) requestAnimationFrame(f); else zShow(); }; requestAnimationFrame(f); }
const zStop = () => { clearTimeout(zt); zanim++; };
const zNext = () => { zStop(); const lim = 1086 - Z.w; zGlide(Z.x >= lim ? Z.x : Math.min(lim, Z.x + Z.w * .6), Z.y); };
const zEnter = () => { zStop(); zGlide(Z.line, Z.y + zh() * .8); };
/* escreveu na faixa da direita: depois de uma pausa curta, a caixa anda sozinha */
function zAdvance(a) { const p = a.it.p, last = Math.max(p[0], p[p.length - 3]); if (a.it.k === 'pen' && last > Z.x + Z.w * .75) zt = setTimeout(zNext, 600); }
function zToggle(on = !Z.on) {
  if (on === Z.on) return; zStop(); commitText(); clearSel(); Z.on = on; $('zoom').hidden = !on; if (on) { if (!['pen', 'mark', 'erase'].includes(S.tool)) S.tool = 'pen'; Z.x = Math.max(0, (vw / 2 - view.x) / view.s - 100); Z.y = Math.max(0, (vh / 3 - view.y) / view.s); Z.line = Z.x; }
  view.s = rest; resize(); view.s = rest; clampView(); zShow(); drawBar(); if (on) toast('Puxe o canto azul para ajustar', 2600);
}
$('zl').onclick = () => { zStop(); zGlide(Z.x - Z.w * .6, Z.y); }; $('zr').onclick = zNext; $('ze').onclick = zEnter; $('zx').onclick = () => zToggle(false);
const zScale = k => { zStop(); const cx = Z.x, cy = Z.y + zh() / 2; Z.w = Math.max(70, Math.min(800, Z.w * k)); S.zoomW = Z.w; saveS(); resize(); zMove(cx, cy - zh() / 2); zShow(); };
$('zm').onclick = () => zScale(1.25); $('zp').onclick = () => zScale(.8);
/* barrinha do meio: arrastar para cima ou para baixo muda a altura da área de escrita */
{ const g = $('zgrip'); let d = null, f = 0;
  g.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
  g.addEventListener('pointerdown', e => { if (d || act) return; zStop(); d = { id: e.pointerId, y: e.clientY, h: zpad.clientHeight }; try { g.setPointerCapture(e.pointerId); } catch {} });
  g.addEventListener('pointermove', e => { if (e.pointerId !== d?.id) return; S.zoomH = zPad(d.h + d.y - e.clientY) / innerHeight; f ||= requestAnimationFrame(() => { f = 0; resize(); }); });
  const end = e => { if (e.pointerId !== d?.id) return; d = null; saveS(); resize(); zShow(); }; g.addEventListener('pointerup', end); g.addEventListener('pointercancel', end); }
zpad.addEventListener('pointerdown', e => {
  if (e.button > 0) return; closePops(); palms.delete(e.pointerId); if (second(e) || act) return; $('pop').hidden = true; if (e.pointerType === 'pen') sawPen(e);
  if (e.pointerType === 'touch') { if (!touchWrites()) { if (!penSeen && !hinted) { hinted = true; toast('Para escrever com o dedo ou caneta comum, toque em ⋯', 4500); } return; } if (fat(e)) return park(e); if (penSeen && (e.width > 70 || e.timeStamp - lastPen < 800)) return; }
  zStop(); try { zpad.setPointerCapture(e.pointerId); } catch {}
  startInk(e, true);
});

/* ---------- entrada: Pencil escreve, dedo navega, dois dedos dão zoom ---------- */
const ptr = new Map(), palms = new Map(); let lastPen = -1e9, hinted = false;
/* Mão apoiada com caneta comum: o navegador não diz o que é palma, então decide pelo tamanho do contato, pelo tempo e pela velocidade.
   O toque deixado de lado continua sendo acompanhado: se for ele que está escrevendo, assume o traço desde o primeiro ponto. */
const FAT = 80, fat = e => e.pointerType === 'touch' && !isPhone() && e.width > FAT;
const isTouchInk = a => a && !a.pen && !a.mouse && (a.t === 'draw' || a.t === 'erase');
function park(e, a) { palms.set(e.pointerId, { id: e.pointerId, t0: e.timeStamp, len: 0, a0: a ? a.len : 0, size: e.width, z: !!e.target.closest('#zpad'), lx: e.clientX, ly: e.clientY, fresh: !!a && !fat(e), ev: [{ clientX: e.clientX, clientY: e.clientY, pressure: e.pressure, timeStamp: e.timeStamp }] }); }
function judge(a, e) {
  const age = e.timeStamp - a.t0, len = a.len || 0, A = a.size, B = e.width, known = A > 1 && B > 1;
  if (known && Math.max(A, B) > 1.6 * Math.min(A, B) && Math.max(A, B) > (age < 300 ? 70 : 50)) return B > A ? 'ignore' : 'swap';
  if (age < 200 ? len < 24 : age < 300 && len < 14) return 'pinch';
  if (len / age < .04) return known && len < 14 ? 'pinch' : 'swap';
  return 'ignore';
}
/* outro toque chegou durante um traço: true = por enquanto é a mão; false = siga em frente */
function second(e) {
  const a = act; if (e.pointerType !== 'touch' || !isTouchInk(a)) return false;
  let j = a.z && !e.target.closest('#zpad') ? 'ignore' : judge(a, e); if (j === 'pinch' && a.z) j = 'swap'; if (j === 'pinch') return false;
  if (j === 'ignore') { park(e, a); return true; }
  dropAct(e); return false;
}
function dropAct(e) {                             // o traço atual era a mão: some; se já era escrita de verdade, fica
  const a = act; palms.set(a.id, { id: a.id, fresh: false, len: 0, ev: [] }); ptr.delete(a.id);
  if (a.t === 'draw' && a.len > 30 && a.len / Math.max(1, e.timeStamp - a.t0) > .12) { act = null; commit([...items, finish(a)]); } else cancelStroke();
}
/* o toque deixado de lado está se mexendo como quem escreve? */
function promote(r, e, end) {
  const age = e.timeStamp - r.t0; if (!r.fresh || age > 700 || act && !isTouchInk(act)) return false;
  const other = act ? act.len - r.a0 : 0, dot = end && age < 250 && r.len < 8 && act && act.len < 14 && e.timeStamp - act.t0 > 250;
  if (!dot && !(r.len > (end ? 6 : 14) && r.len > 2.5 * other)) return false;
  if (act) dropAct(e); palms.delete(r.id); const [f, ...rest] = r.ev; if (!r.z) ptr.set(r.id, [e.clientX, e.clientY]);
  startInk({ pointerId: r.id, pointerType: 'touch', width: r.size, ...f }, r.z); if (!act) return false;
  for (const q of rest) { act.len += Math.hypot(q.clientX - act.lx, q.clientY - act.ly); act.lx = q.clientX; act.ly = q.clientY; const [x, y] = act.pt(q); if (act.t === 'draw') feed(act, x, y, q.pressure, q.timeStamp); else eraseAt(x, y); }
  act.moved = act.len > 6; if (act.t === 'draw') paintLive(); return true;
}
function startInk(e, z, link = null) {
  const o = S[S.tool], w = SIZES[S.tool][o.w], at = z ? zpt : pt, [x, y] = at(e), pen = e.pointerType === 'pen';
  const base = { z, pt: at, s: z ? zs() : view.s, id: e.pointerId, pen, mouse: e.pointerType === 'mouse', size: e.width, len: 0, lx: e.clientX, ly: e.clientY, sx: e.clientX, sy: e.clientY, t0: e.timeStamp, x, y, link };
  if (S.tool === 'erase') { act = { ...base, t: 'erase', r: w / 2, before: items, gone: new Set() }; if (!link) eraseAt(x, y); }
  else { act = { ...base, t: 'draw', it: { k: S.tool, c: o.c, w, ...(S.tool === 'pen' ? { n: o.n } : {}), p: [+x.toFixed(2), +y.toFixed(2), +(S.tool === 'pen' && o.n === 'p' ? .22 : pen && !S.flatPen ? e.pressure || .3 : .5).toFixed(3)] }, tl: e.timeStamp, v: .5 }; paintLive(); }
}
/* nenhum dedo na tela: se o navegador esqueceu de avisar que um toque acabou, limpa */
for (const n of ['touchend', 'touchcancel']) document.addEventListener(n, e => { if (e.touches.length) return; setTimeout(() => { if (act && !act.pen && !act.mouse && act.size !== undefined && performance.now() - (act.seen || 0) > 60) up({ pointerId: act.id, type: 'pointerup', timeStamp: performance.now(), clientX: act.lx, clientY: act.ly }); ptr.clear(); palms.clear(); }, 80); }, { capture: true, passive: true });
function cancelStroke() { if (act?.t === 'erase' && act.gone.size) { items = act.before; } act = null; if (P) later(); }
const blockTouch = e => { if (!e.target.closest('button,textarea')) e.preventDefault(); };
/* Safari antigo arredonda o ponteiro para pixels inteiros; o evento de toque que vem logo depois traz a posição fina. */
const feedAt = (a, q) => { const [x, y] = a.pt(q); feed(a, x, y, q.pressure, q.timeStamp); };
function settlePending(a) { if (a?.wait) { const q = a.wait; a.wait = null; feedAt(a, q); } }
function fineTouch(e) { blockTouch(e); const a = act, q = a?.wait; if (!q) return; for (const t of e.changedTouches) if (Math.hypot(t.clientX - q.clientX, t.clientY - q.clientY) < 2) { a.wait = null; feedAt(a, { clientX: t.clientX, clientY: t.clientY, pressure: q.pressure, timeStamp: q.timeStamp }); paintLive(); return; } }
for (const el of [stage, $('zpad')]) { el.addEventListener('touchstart', blockTouch, { passive: false }); el.addEventListener('touchmove', fineTouch, { passive: false }); }
for (const n of ['gesturestart', 'gesturechange', 'contextmenu', 'dblclick']) document.addEventListener(n, e => { if (!e.target.closest?.('textarea')) e.preventDefault(); }, { passive: false });
stage.addEventListener('pointerdown', e => {
  if (e.target.closest('button,textarea') || e.button > 0 && e.pointerType === 'mouse') return;
  closePops();
  if (e.pointerType === 'pen') sawPen(e);
  if (e.pointerType === 'touch' && act?.pen) return;                    // palma apoiada
  palms.delete(e.pointerId); if (second(e)) return;
  if (fat(e) && touchWrites() && !Z.on && S.tool !== 'hand' && !act) return park(e);
  try { stage.setPointerCapture(e.pointerId); } catch {}
  if (e.pointerType === 'touch') {
    ptr.set(e.pointerId, [e.clientX, e.clientY]); const palm = e.width > 70 || e.timeStamp - lastPen < 500 || !!act?.palm;
    if (ptr.size === 2) { cancelStroke(); commitText(); const [a, b] = [...ptr.values()]; act = { t: 'pinch', d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], v: { ...view }, turn: Math.abs(view.s / rest - 1) < .12 && !palm, dx: 0 }; return; }
    if (ptr.size > 2) return;
  } else ptr.clear();
  anim++; const hadText = !!editing; commitText();
  const [x, y] = pt(e), base = { pt, s: view.s, id: e.pointerId, pen: e.pointerType === 'pen', mouse: e.pointerType === 'mouse', size: e.width, len: 0, lx: e.clientX, ly: e.clientY, sx: e.clientX, sy: e.clientY, t0: e.timeStamp, x, y, link: linkAt(x, y, (e.pointerType === 'touch' ? 18 : order[cur].t === P.menu ? 10 : 0) / view.s), palm: e.pointerType === 'touch' && (e.width > 70 || e.timeStamp - lastPen < 500) };
  if (Z.on && zCorner(x, y)) { act = { ...base, t: 'size', ow: Z.w, oh: zh() }; return; }
  if (Z.on && zHit(x, y)) { act = { ...base, t: 'box', ox: Z.x, oy: Z.y }; return; }
  if (sel && S.tool === 'lasso') { const h = grabPic(x, y), b = sel.box; if (h !== null) { act = { ...base, t: 'xf', h, before: items, orig: sel, one: sel[0], link: null }; return; }
    if (b && x > b[0] && x < b[2] && y > b[1] && y < b[3]) { act = { ...base, t: 'move', before: items, orig: sel }; return; } }
  const writes = !Z.on && S.tool !== 'hand' && (e.pointerType !== 'touch' || touchWrites());
  if (!writes) { act = { ...base, t: 'pan', v: { ...view }, noText: hadText }; return; }
  const o = S[S.tool];
  if (S.tool === 'pen' || S.tool === 'mark' || S.tool === 'erase') startInk(e, false, base.link);
  else if (S.tool === 'lasso') { const b = sel?.box; if (b && x > b[0] && x < b[2] && y > b[1] && y < b[3]) act = { ...base, t: 'move', before: items, orig: sel }; else { clearSel(); act = { ...base, t: 'lasso', poly: [[x, y]] }; } }
  else act = { ...base, t: 'text', noText: hadText };
  if (act.t === 'draw') paintLive();
});
function eraseAt(x, y) { const n = items.filter(i => { if (i.k !== 'img' && hit(i, x, y, act.r)) { act.gone.add(i); return false; } return true; }); if (n.length !== items.length) { items = n; later(); } }
let liveRaf = 0;
/* A ponta segue a caneta. Só o pedaço novo é redesenhado: em iPad antigo, redesenhar tudo faz o Safari entregar menos pontos e a letra fica quadrada. */
function piece(p, i, n) { const s = [[p[i * 3], p[i * 3 + 1], p[i * 3 + 2]]]; segment(p, i, n, s); const b = [1e9, 1e9, -1e9, -1e9]; for (const [x, y] of s) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); } return { s, b, q: (p[i * 3 + 2] + p[i * 3 + 5]) / 2 }; }
const grow = (a, b) => a ? [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])] : b;
function paintLive() { liveRaf ||= requestAnimationFrame(() => { liveRaf = 0; const a = act; if (a?.t !== 'draw') return;
  const it = a.it, p = it.p, r = a.raw, tip = r && (r[0] !== p[p.length - 3] || r[1] !== p[p.length - 2]), q = tip ? p.concat(r[0], r[1], p[p.length - 1]) : p, n = q.length / 3;
  if (!a.segs) { a.segs = []; a.tail = null; wipe(lctx); if (a.z) zClear(zl); }
  let dirty = a.tail; const pad = it.w * 2; const stable = p.length / 3 - 2;
  while (a.segs.length < stable) { const g = piece(p, a.segs.length, p.length / 3); a.segs.push(g); dirty = grow(dirty, g.b); }
  const tail = []; a.tail = null; for (let i = a.segs.length; i < n - 1; i++) { const g = piece(q, i, n); tail.push(g); a.tail = grow(a.tail, g.b); }
  if (n === 1) a.tail = [q[0], q[1], q[0], q[1]]; dirty = grow(dirty || a.tail, a.tail || dirty); if (!dirty) return;
  const all = n === 1 ? [] : a.segs.concat(tail);
  const on = (c, k, ox, oy, set) => {
    const X = Math.floor((dirty[0] - pad) * k + ox), Y = Math.floor((dirty[1] - pad) * k + oy), X2 = Math.ceil((dirty[2] + pad) * k + ox), Y2 = Math.ceil((dirty[3] + pad) * k + oy);
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.beginPath(); c.rect(X, Y, X2 - X, Y2 - Y); c.clip(); c.clearRect(X, Y, X2 - X, Y2 - Y); set(c); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = c.fillStyle = it.c;
    if (n === 1) { c.beginPath(); c.arc(q[0], q[1], it.k === 'pen' ? penW(it.w, q[2], it.n) * .6 : it.w / 2, 0, 7); if (it.k !== 'pen') c.globalAlpha = .35; c.fill(); }
    else if (it.k !== 'pen') { c.globalAlpha = .35; c.lineWidth = it.w; c.beginPath(); all.forEach((g, i) => g.s.forEach(([x, y], j) => { if (i || j) c.lineTo(x, y); else c.moveTo(x, y); })); c.stroke(); }
    else for (const g of all) { const b = g.b; if (b[0] > dirty[2] + pad || b[2] < dirty[0] - pad || b[1] > dirty[3] + pad || b[3] < dirty[1] - pad) continue;
      c.lineWidth = penW(it.w, g.q, it.n); c.beginPath(); g.s.forEach(([x, y], j) => j ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); }
    c.restore(); };
  on(lctx, view.s * dpr, view.x * dpr, view.y * dpr, setT); if (a.z) on(zl, zs() * dpr, -Z.x * zs() * dpr, -Z.y * zs() * dpr, zT); }); }
/* Estabilizador: tira o tremor quando a mão vai devagar e quase não interfere quando vai rápido. */
function feed(a, x, y, q, t) {
  const p = a.it.p, n = p.length, d = Math.hypot(x - p[n - 3], y - p[n - 2]) * a.s; a.raw = [x, y]; if (d < .9) return;
  const k = Math.min(1, .55 + d / 10), dt = Math.max(1, t - a.tl); a.tl = t; let pr; const nib = (y - p[n - 2]) * a.s / d * .04;
  if (a.pen) {                                  // caneta sem sensor manda sempre o mesmo valor: aí a pressão é simulada
    a.lo = Math.min(a.lo ?? q, q); a.hi = Math.max(a.hi ?? q, q); a.n = (a.n || 0) + 1; const f = a.hi - a.lo > .01 ? false : a.n > 11 ? true : S.flatPen;
    if (f !== S.flatPen) { S.flatPen = f; saveS(); } }
  const nt = a.it.n, dx = (x - p[n - 3]) * a.s / d, dy = (y - p[n - 2]) * a.s / d, real = a.pen && !S.flatPen; a.v += (d / dt - a.v) * .3; let to, f = .28;
  if (nt === 'c') { to = .08 + .84 * Math.abs(dx * .64 + dy * .77); f = .5; }                       // ponta chata: grossa quando desce, fina quando sobe
  else if (nt === 'b') to = real ? q || .3 : .5;
  else if (real) to = Math.max(.08, (q || .3) + nib);                                              // Pencil: pressão real, suavizada
  else to = nt === 'p' ? .62 + nib * 3 - Math.min(2, a.v) * .22 : .62 + nib * 1.6 - Math.min(2, a.v) * .13;   // sem pressão: mais fino quando corre
  pr = p[n - 1] + (Math.max(.05, Math.min(1, to)) - p[n - 1]) * f;
  p.push(+(p[n - 3] + (x - p[n - 3]) * k).toFixed(2), +(p[n - 2] + (y - p[n - 2]) * k).toFixed(2), +pr.toFixed(3));
}
function finish(a) {                                // fecha no ponto exato e afina as pontas
  const p = a.it.p, n = p.length; if (a.raw && Math.hypot(a.raw[0] - p[n - 3], a.raw[1] - p[n - 2]) > .15) p.push(+a.raw[0].toFixed(2), +a.raw[1].toFixed(2), p[n - 1]);
  if (p.length < 12) return a.it; if (a.it.k !== 'pen') { a.it.p = smooth(p, 2.4 / a.s); return a.it; }
  a.it.p = smooth(p, 2.4 / a.s); return taper(a.it);
}
/* Acabamento: tira a ondulação miúda da mão e do sensor sem encolher as voltas (Taubin) e sem arredondar as quinas de verdade. */
function smooth(p, h) {
  const S = spline(p), P = [S[0].slice()]; let last = S[0], need = h;
  for (let i = 1; i < S.length; i++) { let [x, y, q] = last; const [X, Y, Q] = S[i]; let d = Math.hypot(X - x, Y - y); while (d >= need) { const t = need / d; x += (X - x) * t; y += (Y - y) * t; q += (Q - q) * t; P.push([x, y, q]); d = Math.hypot(X - x, Y - y); need = h; } need -= d; last = S[i]; }
  const e = S[S.length - 1], z = P[P.length - 1]; if (Math.hypot(e[0] - z[0], e[1] - z[1]) < h * .5 && P.length > 1) P.pop(); P.push(e.slice());
  const n = P.length; if (n < 7) return p; const K = 3, turn = P.map((b, i) => { if (i < K || i >= n - K) return 0; const a = P[i - K], c = P[i + K], ux = b[0] - a[0], uy = b[1] - a[1], vx = c[0] - b[0], vy = c[1] - b[1]; return Math.abs(Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy)); });
  const pin = turn.map((t, i) => i === 0 || i === n - 1 || t > 1.25 && t >= turn[i - 1] && t >= turn[i + 1]);
  for (let k = 0; k < 12; k++) { const f = k % 2 ? -.53 : .5, Q = P.map(q => q.slice()); for (let i = 1; i < n - 1; i++) { if (!pin[i]) for (const d of [0, 1]) P[i][d] += f * ((Q[i - 1][d] + Q[i + 1][d]) / 2 - Q[i][d]); if (!(k % 2)) P[i][2] += .5 * ((Q[i - 1][2] + Q[i + 1][2]) / 2 - Q[i][2]); } }
  const out = []; let from = -9; P.forEach((q, i) => { if (pin[i] || i - from >= 3 && !pin[i + 1]) { out.push(+q[0].toFixed(2), +q[1].toFixed(2), +q[2].toFixed(3)); from = i; } }); return out;
}
function taper(it) {                              // pontas: a esferográfica termina redonda, o pincel afina bem
  const p = it.p; if (it.n === 'b' || it.n === 'c') return it; const L = [0]; for (let i = 3; i < p.length; i += 3) L.push(L[L.length - 1] + Math.hypot(p[i] - p[i - 3], p[i + 1] - p[i - 2]));
  const T = L[L.length - 1], br = it.n === 'p', s = Math.min(it.w * (br ? 3 : .6), T * (br ? .25 : .1)), e = Math.min(it.w * (br ? 7 : 1.3), T * (br ? .4 : .15)), s0 = br ? .15 : .75, e0 = br ? .05 : .55;
  L.forEach((l, i) => { const f = Math.min(1, s0 + (1 - s0) * l / s, e0 + (1 - e0) * (T - l) / e); p[i * 3 + 2] = +(p[i * 3 + 2] * f).toFixed(3); }); return it;
}
function move(e) {
  const r = palms.get(e.pointerId);
  if (r) { if (r.fresh && e.timeStamp - r.t0 < 700) { r.len += Math.hypot(e.clientX - r.lx, e.clientY - r.ly); r.lx = e.clientX; r.ly = e.clientY; r.ev.push({ clientX: e.clientX, clientY: e.clientY, pressure: e.pressure, timeStamp: e.timeStamp }); promote(r, e); } return; }
  if (ptr.has(e.pointerId)) ptr.set(e.pointerId, [e.clientX, e.clientY]);
  if (!act) return;
  if (act.t === 'pinch') { if (ptr.size < 2) return; const [a, b] = [...ptr.values()], r = stage.getBoundingClientRect(), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (act.turn) {                                 // dois dedos lado a lado: arrasta a página; afastando ou juntando: zoom
      const dx = m[0] - act.m[0], dy = m[1] - act.m[1], z = Math.abs(Math.hypot(a[0] - b[0], a[1] - b[1]) - act.d);
      if (!act.swipe && Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(dx) && H * view.s > vh + 1) act.turn = false;
      if (!act.swipe && z > 28 && z > Math.abs(dx)) act.turn = false;
      else { if (Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy)) act.swipe = true; if (act.swipe) { act.dx = dx; view.x = act.v.x + dx; later(); } return; }
    }
    const s = Math.min(fit * 6, Math.max(fit, act.v.s * Math.hypot(a[0] - b[0], a[1] - b[1]) / act.d)), k = s / act.v.s;
    view = { s, x: m[0] - r.left - (act.m[0] - r.left - act.v.x) * k, y: m[1] - r.top - (act.m[1] - r.top - act.v.y) * k }; clampView(); later(); return; }
  if (e.pointerId !== act.id) return;
  act.seen = performance.now(); act.len += Math.hypot(e.clientX - act.lx, e.clientY - act.ly); act.lx = e.clientX; act.ly = e.clientY;
  if (!act.moved && Math.hypot(e.clientX - act.sx, e.clientY - act.sy) > 6) act.moved = true;
  if (act.t === 'size') {                       // puxar o canto: largura e altura livres, dentro do que cabe na tela
    const [x, y] = pt(e), [lo, hi] = zLimits(); Z.w = Math.max(70, Math.min(800, W - Z.x, act.ow + x - act.x));
    Z.h = Math.max(lo * Z.w / zw, Math.min(hi * Z.w / zw, H - Z.y, act.oh + y - act.y)); zBox(); zRender(); return; }
  if (act.t === 'box') { const [x, y] = pt(e); zMove(act.ox + x - act.x, act.oy + y - act.y); return; }
  if (act.t === 'pan') { if (view.s > fit * 1.01) { view.x = act.v.x + e.clientX - act.sx; view.y = act.v.y + e.clientY - act.sy; clampView(); later(); } return; }
  if (act.t === 'draw' && e.pointerType !== 'mouse' && 'ontouchstart' in window && Number.isInteger(e.clientX) && Number.isInteger(e.clientY)) { settlePending(act); act.wait = { clientX: e.clientX, clientY: e.clientY, pressure: e.pressure, timeStamp: e.timeStamp }; return; }
  let evs = e.getCoalescedEvents?.() || []; if (!evs.length) evs = [e];
  for (const q of evs) { const [x, y] = act.pt(q);
    if (act.t === 'draw') feed(act, x, y, q.pressure, q.timeStamp || e.timeStamp);
    else if (act.t === 'erase') { if (act.moved || !act.link) { const n = Math.max(1, Math.ceil(Math.hypot(x - act.x, y - act.y) / act.r)); for (let i = 1; i <= n; i++) eraseAt(act.x + (x - act.x) * i / n, act.y + (y - act.y) * i / n); act.x = x; act.y = y; } }
    else if (act.t === 'lasso') act.poly.push([x, y]); }
  if (act.t === 'draw') paintLive();
  if (act.t === 'lasso') { wipe(lctx); lctx.strokeStyle = LINE; lctx.lineWidth = 1.5 / view.s; lctx.setLineDash([6 / view.s, 4 / view.s]); lctx.beginPath(); act.poly.forEach((p, i) => lctx[i ? 'lineTo' : 'moveTo'](...p)); lctx.stroke(); lctx.setLineDash([]); }
  if (act.t === 'xf') { const [x, y] = pt(e), o = act.one; let n;
    if (act.h === 'turn') { let r = Math.atan2(y - o.y, x - o.x) - Math.PI / 2; const q = Math.round(r / (Math.PI / 2)) * Math.PI / 2; if (Math.abs(r - q) < .07) r = q; n = { ...o, r: +r.toFixed(4) }; }
    else { const u = [-1, 1, 1, -1][act.h], v = [-1, -1, 1, 1][act.h], f = turned(o, -u * o.w / 2, -v * o.h / 2), g = turned(o, u * o.w / 2, v * o.h / 2), dx = g[0] - f[0], dy = g[1] - f[1], l = dx * dx + dy * dy;
      const k = Math.max(16 / Math.min(o.w, o.h), Math.min(3 * W / o.w, ((x - f[0] + g[0] - f[0] - (act.x - f[0])) * dx + (y - f[1] + g[1] - f[1] - (act.y - f[1])) * dy) / l)); n = { ...o, w: o.w * k, h: o.h * k, x: f[0] + dx * k / 2, y: f[1] + dy * k / 2 }; }
    items = act.before.map(i => i === o ? n : i); sel = [n]; later(); }
  if (act.t === 'move') { const [x, y] = pt(e), m = new Map(act.orig.map(i => [i, shift(i, x - act.x, y - act.y)])); items = act.before.map(i => m.get(i) || i); sel = [...m.values()]; later(); }
}
function up(e) {
  const r = palms.get(e.pointerId); if (r && !(e.type === 'pointerup' && promote(r, e, true))) { palms.delete(e.pointerId); ptr.delete(e.pointerId); return; }
  ptr.delete(e.pointerId); const a = act; if (!a) return;
  if (a.t === 'pinch' && a.turn) { act = null; ptr.clear(); if (a.swipe && Math.abs(a.dx) > 45 && e.type !== 'pointercancel') { const d = a.dx < 0 ? 1 : -1; if (order[cur + d]) return go(cur + d, halves() && cur > 0 ? Math.round(side(a.v.x)) : 0); } if (a.swipe) glide(a.v.x); else if (!atRest()) later(); return; }
  if (a.t === 'pinch') { if (!ptr.size) { act = null; if (halves() && Math.abs(view.s / rest - 1) < .1) { const k = view.x < (vw - W * view.s) / 2 ? 1 : 0; view.s = rest; clampView(); slide(k); } else later(); } return; }
  if (e.pointerId !== a.id) return; settlePending(a); act = null; if (barLate) { barLate = false; drawBar(); }
  if (a.t === 'pan' && a.moved) later();
  if (a.pen) lastPen = e.timeStamp; else if (a.t === 'pan' && a.palm) return;
  const tap = !a.moved && e.timeStamp - a.t0 < 500;
  if (e.type === 'pointercancel' && a.t === 'draw' && a.len > 20 && a.len / Math.max(1, e.timeStamp - a.t0) > .05) return commit([...items, finish(a)]);   // o sistema interrompeu: o que foi escrito fica
  if (e.type === 'pointercancel') { if (a.before) items = a.before; if (a.orig) sel = a.orig; return later(); }
  if (tap && S.tool === 'lasso' && a.t !== 'move' && a.t !== 'xf') { const it = topPic(a.x, a.y); if (it) return choose(it); }
  if (tap && a.link && a.t !== 'move' && a.t !== 'xf') { if (a.before) items = a.before; later(); return goT(a.link[4]); }
  if (a.t === 'pan') { const dx = e.clientX - a.sx, dy = e.clientY - a.sy;
    if (atRest() && Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy)) { if (step(dx < 0 ? 1 : -1, a.v.x) === false && halves()) glide(a.v.x); return; }
    if (atRest() && halves() && a.moved) slide(cur === 0 ? .5 : view.x < (vw - W * view.s) / 2 ? 1 : 0);
    if (tap && Z.on) { zMove(a.x - Z.w / 2, a.y - zh() / 2, true); return zShow(); }
    if (tap && S.tool === 'text' && !a.noText) return tapText(a);
    if (!tap && a.moved && !penSeen && !hinted && atRest()) { hinted = true; toast('Para escrever com o dedo ou caneta comum, toque em ⋯', 4500); } return; }
  if (a.t === 'draw' && a.size !== undefined && !a.pen && !a.mouse && !a.moved && e.timeStamp - a.t0 > 700) return later();      // mão parada na tela não vira pontinho
  if (a.t === 'draw') { commit([...items, finish(a)]); if (a.z) zAdvance(a); return; }
  if (a.t === 'size') { const h = zh() * zw / Z.w; Z.h = 0; S.zoomW = Z.w; S.zoomH = zPad(h) / innerHeight; saveS(); resize(); zShow(); return; }
  if (a.t === 'box') { zShow(); return; }
  if (a.t === 'erase') { if (a.gone.size) { const n = items; items = a.before; commit(n); } return; }
  if (a.t === 'xf') { const n = items; items = a.before; if (a.moved) commit(n); else { sel = a.orig; render(); } return; }
  if (a.t === 'move') { const n = items; items = a.before; if (a.moved) commit(n); else { sel = a.orig; render(); } return; }
  if (a.t === 'text') { if (!a.moved && !a.noText) tapText(a); return; }
  if (a.t === 'lasso') { const s = items.filter(i => { if (i.k === 'text') { const b = box(i); return inside(a.poly, (b[0] + b[2]) / 2, (b[1] + b[3]) / 2); } let n = 0; for (let j = 0; j < i.p.length; j += 3) if (inside(a.poly, i.p[j], i.p[j + 1])) n++; return n * 3 > i.p.length / 2; });
    sel = s.length ? s : null; render(); }
}
for (const el of [stage, $('zpad')]) { el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); }
function tapText(a) { const f = items.findLast(i => i.k === 'text' && hit(i, a.x, a.y, 4)); const o = S.text, w = SIZES.text[o.w]; openText(f || { k: 'text', c: o.c, f: o.f, w, x: a.x, y: a.y - w * .65, v: '' }, !f); }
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
  const o = order[cur]; await go(cur - 1); steps.delete(o.id); order = order.filter(q => q !== o); await saveOrder(); await Store.remove(o.id); drawBar(); };
$('clear').onclick = () => { $('pop').hidden = true; if (items.length) { clearSel(); commit([]); toast('Página limpa. Toque em desfazer para voltar'); } };
async function dump() { const pages = {}; for (const o of order) { await Store.pull(o.id); const v = await Store.load(o.id); if (v?.length) pages[o.id] = v; }
  const media = {}, stickers = (await Store.load('stickers')) || []; for (const i of [...Object.values(pages).flat(), ...stickers]) if (i.a && !i.a.startsWith('s:') && !media[i.a]) { let v = await Store.load(i.a); if (!v) { await Store.pull(i.a); v = await Store.load(i.a); } if (v) media[i.a] = v; }
  return { app: 'planner-2027', order, pages, media, stickers }; }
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
  for (const a in d.media || {}) if (a[0] === 'i') { await Store.save(a, d.media[a]); pics.delete(a); }
  if (d.stickers?.length) { const own = (await Store.load('stickers')) || [], k = new Set(own.map(s => JSON.stringify(s))); await Store.save('stickers', [...own, ...d.stickers.filter(s => !k.has(JSON.stringify(s)))]); }
  for (const id of new Set([...order.map(o => o.id), ...Store.known(), ...Object.keys(d.pages)])) { if (id === 'order' || id === 'stickers' || id[0] === 'i') continue; await Store.pull(id).catch(() => {}); if (d.pages[id] || (await Store.load(id))?.length) await Store.save(id, d.pages[id] || []); }
  await Store.pull('order').catch(() => {}); order = d.order; await saveOrder(); steps.clear(); cur = 0; items = []; await go(0); undo = []; redo = []; drawBar(); toast('Backup restaurado'); };
$('grid').onclick = () => { commitText(); $('pop').hidden = true; const t = $('thumbs'); t.textContent = ''; t.style.setProperty('--ar', W / H);
  order.forEach((o, i) => { const b = document.createElement('button'), m = document.createElement('img'); m.loading = 'lazy'; m.alt = ''; m.src = P.pages[o.t].thumb; b.append(m, label(i)); if (i === cur) b.setAttribute('aria-current', 'page'); b.onclick = () => { $('over').hidden = true; go(i); }; t.append(b); });
  $('over').hidden = false; t.children[cur].scrollIntoView({ block: 'center' }); };
$('overX').onclick = () => { $('over').hidden = true; };

/* ---------- início ---------- */
(async () => {
  P = await (await fetch('planner.json')).json(); W = P.w; H = P.h; pageEl.style.width = W + 'px'; pageEl.style.height = H + 'px';
  order = P.pages.map((_, t) => ({ id: 'p' + t, t }));
  const o = await Store.load('order'), st = await Store.get('settings'); if (o) order = o.slice(); if (st) { if (st.finger) st.touch = true; delete st.finger; Object.assign(S, st); if (!st.cols) for (const k of ['pen', 'mark', 'text', 'lasso']) { const i = OLD.indexOf(S[k].c); if (i >= 0) { S[k].c = COLORS[i]; S[k].ci = i; } } S.pen.n ||= 'f'; S.text.f ??= 'Architects Daughter'; }
  for (const [f] of FONTS) if (f) document.fonts?.load(`20px "${f}"`, 'ã').then(later, () => {});
  if (isPhone() && !S.seenPhone) { S.seenPhone = true; S.tool = 'hand'; }   // no celular começa navegando, para não riscar sem querer
  for (const [t, n] of [[2, 'Calendário'], [72, 'Metas'], ...'JAN FEV MAR ABR MAI JUN JUL AGO SET OUT NOV DEZ'.split(' ').map((m, i) => [4 + 4 * i, m])]) { const b = document.createElement('button'); b.textContent = n; b.onclick = () => goT(t); $('months').append(b); }
  if (!window.claude) {                          // hospedagem própria: o Netlify põe uma tarja sobre a página de quem é dono do site, bem onde a mão apoia
    const st = document.createElement('style'); st.textContent = 'iframe,[id*=netlify],[class*=netlify],[data-netlify-deploy-id]{display:none!important}'; document.head.append(st);
    const mine = new Set(document.body.children), hide = () => { for (const p of [document.body, document.documentElement]) for (const n of p.children) if (n !== document.head && n !== document.body && !mine.has(n) && !['SCRIPT', 'STYLE', 'LINK', 'A'].includes(n.tagName)) n.style.setProperty('display', 'none', 'important'); };
    const o = new MutationObserver(hide); o.observe(document.body, { childList: true }); o.observe(document.documentElement, { childList: true }); hide(); }
  new ResizeObserver(resize).observe(stage); resize();
  cur = Math.max(0, order.findIndex(o => o.id === S.last)); await go(cur);
  Store.on(refresh, s => { if (s === 'full') toast(STATE.full, 6000); $('state').textContent = STATE[s]; }); Store.connect().catch(() => {});
  navigator.storage?.persist?.().catch(() => {});
  if ('serviceWorker' in navigator && isSecureContext && !window.claude) navigator.serviceWorker.register('sw.js').catch(() => {});
})().catch(e => { console.error(e); toast('Não foi possível abrir o planner'); });
}
