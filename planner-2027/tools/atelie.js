/* Ateliê dos stickers: imita material de verdade em canvas (nanquim, aquarela, guache, hachura, impressão gasta).
   Roda no navegador; tools/stickers-arte.js chama e grava as imagens. */
let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, R = (a, b) => a + (b - a) * rnd();
const hash = (x, y, s) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967295; };
const noise = (x, y, s = 0) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, f = t => t * t * (3 - 2 * t), a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s); return (a + (b - a) * f(u)) * (1 - f(v)) + (c + (d - c) * f(u)) * f(v); };
const fbm = (x, y, s) => noise(x, y, s) * .55 + noise(x * 2.1, y * 2.1, s + 7) * .3 + noise(x * 4.3, y * 4.3, s + 13) * .15;
const NS = 'http://www.w3.org/2000/svg', K = 3;
let g, c, sd = 1;                                   // tela atual
const mk = (w, h) => { const e = document.createElement('canvas'); e.width = w; e.height = h; return e; };
function lines(d, step = 1.6) {                     // caminho SVG → listas de pontos
  const out = []; for (const m of d.match(/[Mm][^Mm]*/g)) { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', m); const L = p.getTotalLength(), n = Math.max(2, Math.ceil(L / step)), q = []; for (let i = 0; i <= n; i++) { const v = p.getPointAtLength(L * i / n); q.push([v.x, v.y]); } q.closed = /z\s*$/i.test(m); out.push(q); } return out;
}
const wob = (P, a, f = .035, s = sd) => { const o = P.map(([x, y]) => [x + (noise(x * f, y * f, s) - .5) * 2 * a, y + (noise(x * f, y * f, s + 50) - .5) * 2 * a]); o.closed = P.closed; return o; };
const poly = P => { g.beginPath(); P.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); };
const shapeOf = (d, a = 0, dx = 0, dy = 0) => { const p = new Path2D(); for (const l of lines(d)) { wob(l, a).forEach(([x, y], i) => i ? p.lineTo(x + dx, y + dy) : p.moveTo(x + dx, y + dy)); p.closePath(); } return p; };
const rgba = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; };
const mix = (a, b, t) => { const p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16), f = s => Math.round((p >> s & 255) * (1 - t) + (q >> s & 255) * t); return '#' + (f(16) << 16 | f(8) << 8 | f(0)).toString(16).padStart(6, '0'); };
/* nanquim: linha que engrossa, afina e às vezes passa do ponto */
function ink(d, w = 3, col = '#2a2220', o = {}) {
  sd++; g.fillStyle = col; for (let P of lines(d, 1.1)) { const cl = P.closed; P = wob(P, o.wob ?? 1.1, .04); if (cl) P = P.concat(P.slice(1, 7 + (R(0, 8) | 0))); const n = P.length, L = [], Q = [], s = R(0, 99), tp = o.taper ?? (cl ? .03 : .16);
    for (let i = 0; i < n; i++) { const a = P[Math.max(0, i - 2)], b = P[Math.min(n - 1, i + 2)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, t = i / (n - 1), e = Math.min(1, .25 + Math.min(t, 1 - t) / tp * .75), r = w / 2 * e * (.62 + .72 * noise(i * .022, s, 3)) + (noise(i * .5, s, 9) - .5) * w * .13; L.push([P[i][0] + nx * r, P[i][1] + ny * r]); Q.push([P[i][0] - nx * r, P[i][1] - ny * r]); }
    poly(L.concat(Q.reverse())); g.closePath(); g.fill(); for (const e of [P[0], P[n - 1]]) { g.beginPath(); g.arc(e[0], e[1], w * .16, 0, 7); g.fill(); } }
}
const clip = (d, f, a = 1.2) => { sd++; g.save(); g.clip(shapeOf(d, a)); f(); g.restore(); };
const bounds = d => { let a = 1e9, b = 1e9, x = -1e9, y = -1e9; for (const l of lines(d, 5)) for (const p of l) { a = Math.min(a, p[0]); b = Math.min(b, p[1]); x = Math.max(x, p[0]); y = Math.max(y, p[1]); } return [a, b, x, y]; };
/* aquarela: camadas transparentes de contorno irregular, pigmento acumulado na borda e manchas */
function wash(d, col, o = {}) {
  sd += 3; const dk = o.dark || mix(col, '#3a1020', .35), lt = o.light || mix(col, '#ffffff', .55), [a, b, x, y] = bounds(d), dx = o.dx ?? 1.5, dy = o.dy ?? 1.2; g.save(); g.fillStyle = lt; g.fill(shapeOf(d, 1.6, dx, dy));
  g.clip(shapeOf(d, 1.6, dx, dy)); for (let i = 0; i < 9; i++) { sd++; g.fillStyle = rgba(col, .13); g.fill(shapeOf(d, 7 + i * 1.6, R(-4, 4), R(-4, 4))); }
  for (let i = 0; i < (o.blot ?? 7); i++) { const X = R(a, x), Y = R(b, y), r = R(.15, .42) * Math.max(x - a, y - b), q = g.createRadialGradient(X, Y, 0, X, Y, r), k = rnd() < .62 ? dk : '#ffffff'; q.addColorStop(0, rgba(k, .2)); q.addColorStop(.75, rgba(k, .1)); q.addColorStop(1, rgba(k, 0)); g.fillStyle = q; g.fillRect(a - 9, b - 9, x - a + 18, y - b + 18); }
  g.lineJoin = 'round'; for (const [w, al] of [[1.4, .5], [4, .17], [9, .09]]) { g.lineWidth = w * 1.4; g.strokeStyle = rgba(dk, al); g.stroke(shapeOf(d, 1.6, dx, dy)); } g.restore();
}
/* guache: cor chapada com marcas de pincel */
function paint(d, col, o = {}) {
  sd++; const [a, b, x, y] = bounds(d), an = o.ang ?? -.5, L = Math.hypot(x - a, y - b); g.save(); const p = shapeOf(d, o.wob ?? 1.3, o.dx ?? 0, o.dy ?? 0); g.fillStyle = col; g.fill(p); g.clip(p); g.translate((a + x) / 2, (b + y) / 2); g.rotate(an);
  for (let i = -L / 2; i < L / 2; i += 2.2) { g.fillStyle = rgba(rnd() < .5 ? '#ffffff' : mix(col, '#2a1010', .5), R(.02, o.tex ?? .13)); g.beginPath(); const s = R(-L / 2, 0); g.ellipse(s + R(0, L / 2), i, R(L * .1, L * .5), R(.6, 1.9), 0, 0, 7); g.fill(); } g.restore();
}
/* hachura presa a uma forma */
function hatch(d, an, gap, col, w = 1.2, k = 1) { clip(d, () => { const [a, b, x, y] = bounds(d), L = Math.hypot(x - a, y - b) / 2 + 4, cx = (a + x) / 2, cy = (b + y) / 2, cs = Math.cos(an), sn = Math.sin(an); for (let i = -L; i < L; i += gap * R(.8, 1.2)) { const s = -L * R(.6, 1) * k, e = L * R(.6, 1); ink(`M${cx + s * cs - i * sn} ${cy + s * sn + i * cs}L${cx + e * cs - i * sn} ${cy + e * sn + i * cs}`, w, col, { wob: 1.4 }); } }, 0); }
const dot = (x, y, r, col) => paint(`M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`, col, { wob: r * .09, tex: .08 });
const el = (x, y, a, b = a, r = 0) => { const c1 = Math.cos(r), s1 = Math.sin(r); return `M${x - a * c1} ${y - a * s1}A${a} ${b} ${r * 57.2958} 1 1 ${x + a * c1} ${y + a * s1}A${a} ${b} ${r * 57.2958} 1 1 ${x - a * c1} ${y - a * s1}z`; };
const rc = (x, y, w, h, r = 0) => r ? `M${x + r} ${y}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - 2 * r}q0 ${r} ${-r} ${r}h${-(w - 2 * r)}q${-r} 0 ${-r} ${-r}v${-(h - 2 * r)}q0 ${-r} ${r} ${-r}z` : `M${x} ${y}h${w}v${h}h${-w}z`;
const heart = (x, y, s) => `M${x} ${y + 30 * s}C${x - 50 * s} ${y} ${x - 32 * s} ${y - 34 * s} ${x} ${y - 13 * s}C${x + 32 * s} ${y - 34 * s} ${x + 50 * s} ${y} ${x} ${y + 30 * s}z`;
const star = (x, y, r, k = .16) => { let s = ''; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 - Math.PI / 2, b = a + Math.PI / 4, n = a + Math.PI / 2; s += (i ? '' : `M${x + r * Math.cos(a)} ${y + r * Math.sin(a)}`) + `Q${x + r * k * Math.cos(b)} ${y + r * k * Math.sin(b)} ${x + r * Math.cos(n)} ${y + r * Math.sin(n)}`; } return s + 'z'; };
const at = (x, y, r, s, f) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(s, s); f(); g.restore(); };
const flip = (x, f) => { g.save(); g.translate(2 * x, 0); g.scale(-1, 1); f(); g.restore(); };
/* letras: cada uma um pouquinho fora do lugar */
const wid = (f, t, s, sp = 0) => { g.save(); g.font = `${s}px ${f}`; const w = [...t].reduce((a, ch) => a + g.measureText(ch).width + sp, -sp); g.restore(); return w; };
function word(f, t, x, y, s, col, o = {}) {
  g.save(); g.font = `${s}px ${f}`; g.fillStyle = col; g.textBaseline = 'alphabetic'; const sp = o.sp || 0, j = o.j ?? .02, W = wid(f, t, s, sp); let u = -W * (o.anchor ?? .5);
  if (o.whole) { g.translate(x, y); g.rotate(o.rot || 0); g.textAlign = 'center'; if (o.line) { g.strokeStyle = o.line; g.lineWidth = o.lw || 4; g.lineJoin = 'round'; g.strokeText(t, 0, 0); } g.fillText(t, 0, 0); return g.restore(); }
  for (const ch of t) { const w = g.measureText(ch).width; g.save(); if (o.arc) { const m = (u + w / 2) / Math.abs(o.arc); if (o.arc > 0) { g.translate(x + o.arc * Math.sin(m), y - o.arc * Math.cos(m)); g.rotate(m); } else { g.translate(x - o.arc * Math.sin(m), y - o.arc * Math.cos(m)); g.rotate(-m); } } else { const r = o.rot || 0; g.translate(x + (u + w / 2) * Math.cos(r), y + (u + w / 2) * Math.sin(r)); g.rotate(r); }
    g.translate(R(-j, j) * s * .4, R(-j, j) * s); g.rotate(R(-j, j) * 1.6); if (o.line) { g.strokeStyle = o.line; g.lineWidth = o.lw || 4; g.lineJoin = 'round'; g.strokeText(ch, -w / 2, 0); } g.fillText(ch, -w / 2, 0); g.restore(); u += w + sp; } g.restore();
}
/* entorta o que for desenhado em f: cada coluna sobe, desce e estica */
function warp(w, h, top, bot, f) {
  const G = g, t = mk(w * K, h * K); g = t.getContext('2d'); g.scale(K, K); f(); g = G; for (let x = 0; x < w; x += 1 / K) { const u = x / w, a = top(u), b = bot(u); g.drawImage(t, x * K, 0, 1, h * K, x, a, 1.6 / K, b - a); }
}
/* papel e tinta gasta */
function grain(cv, amt = 9, wear = 0) { const q = cv.getContext('2d'), d = q.getImageData(0, 0, cv.width, cv.height), v = d.data, w = cv.width; for (let i = 0; i < v.length; i += 4) { if (!v[i + 3]) continue; const x = i / 4 % w, y = i / 4 / w | 0, n = (hash(x, y, 5) - .5) * amt + (fbm(x * .02, y * .02, 3) - .5) * amt * 1.6; v[i] += n; v[i + 1] += n; v[i + 2] += n; if (wear) { const k = fbm(x * .09, y * .09, 21) * .7 + hash(x >> 1, y >> 1, 2) * .3; if (k < wear) v[i + 3] *= .25 + .5 * hash(x, y, 8); } } q.putImageData(d, 0, 0); }
/* contorno áspero: desloca os pixels por ruído, como tinta entrando no papel */
function bleed(cv, a = 2.2, f = .11) { const q = cv.getContext('2d'), s = q.getImageData(0, 0, cv.width, cv.height), o = q.createImageData(cv.width, cv.height), S = new Uint32Array(s.data.buffer), O = new Uint32Array(o.data.buffer), w = cv.width, h = cv.height; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = x + ((noise(x * f, y * f, 31) - .5) * 2 * a | 0), Y = y + ((noise(x * f, y * f, 32) - .5) * 2 * a | 0); if (X >= 0 && Y >= 0 && X < w && Y < h) O[y * w + x] = S[Y * w + X]; } q.putImageData(o, 0, 0); }
function bake([name, w, h, f, o = {}]) {
  seed = [...name].reduce((a, ch) => a * 31 + ch.charCodeAt(0) | 0, 7) >>> 1 || 1; sd = seed % 900; const M = 16, a = mk((w + 2 * M) * K, (h + 2 * M) * K); g = a.getContext('2d'); g.scale(K, K); g.translate(M, M); f(); if (o.bleed !== 0) bleed(a, o.bleed ?? 1.6); grain(a, o.grain ?? 10, o.wear || 0);
  const out = mk(a.width, a.height), q = out.getContext('2d'), e = (o.edge ?? 5) * K;
  if (e) { const s = mk(a.width, a.height), z = s.getContext('2d'); for (let r = e; r > 0; r -= 3) for (let i = 0; i < 40; i++) { const t = i / 40 * 2 * Math.PI, k = r === e ? 1 + (noise(i * .4, 1, 77) - .5) * .12 : 1; z.drawImage(a, r * k * Math.cos(t), r * k * Math.sin(t)); } z.drawImage(a, 0, 0); z.globalCompositeOperation = 'source-in'; z.fillStyle = o.paper || '#fffdf9'; z.fillRect(0, 0, s.width, s.height); const v = z.getImageData(0, 0, s.width, s.height); for (let i = 3; i < v.data.length; i += 4) v.data[i] = v.data[i] > 40 ? 255 : v.data[i]; z.putImageData(v, 0, 0); q.shadowColor = 'rgba(60,40,30,.28)'; q.shadowBlur = 5; q.shadowOffsetY = 2; q.drawImage(s, 0, 0); q.shadowColor = 'transparent'; }
  q.drawImage(a, 0, 0); const v = q.getImageData(0, 0, out.width, out.height).data; let x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0; for (let y = 0; y < out.height; y++) for (let x = 0; x < out.width; x++) if (v[(y * out.width + x) * 4 + 3] > 6) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const W = x1 - x0 + 1, H = y1 - y0 + 1, s = Math.min(1, 620 / Math.max(W, H)), t = mk(Math.round(W * s), Math.round(H * s)), k = t.getContext('2d'); k.imageSmoothingQuality = 'high'; k.drawImage(out, x0, y0, W, H, 0, 0, t.width, t.height); return { name, g: o.g, w: t.width, h: t.height, d: t.toDataURL('image/webp', .86) };
}
