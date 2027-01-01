// Guarda-roupa paramétrico: cada peça é um recorte (campo de distância) da malha de vestir + caimento.
// Unidade: decímetro. Os recortes usam o corpo de referência, então servem em qualquer avatar.
import * as THREE from '../vendor/three.module.min.js';
import * as C from './corpo.js';
import { RUIDO } from './avatar.js';
const { D } = C;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------- catálogo
export const TIPOS = {
  camiseta: { n: 'Camiseta', g: 'cima' }, regata: { n: 'Regata', g: 'cima' }, alcinha: { n: 'Blusa de alcinha', g: 'cima' }, tomara: { n: 'Tomara que caia', g: 'cima' },
  ciganinha: { n: 'Ombro a ombro', g: 'cima' }, camisa: { n: 'Camisa', g: 'cima' }, blusa: { n: 'Blusa manga longa', g: 'cima' }, gola: { n: 'Gola alta', g: 'cima' }, trico: { n: 'Suéter', g: 'cima' }, moletom: { n: 'Moletom', g: 'cima' },
  skinny: { n: 'Calça justa', g: 'baixo' }, reta: { n: 'Calça reta', g: 'baixo' }, larga: { n: 'Calça pantalona', g: 'baixo' }, flare: { n: 'Calça flare', g: 'baixo' }, legging: { n: 'Legging', g: 'baixo' }, shorts: { n: 'Shorts', g: 'baixo' }, bermuda: { n: 'Bermuda', g: 'baixo' },
  saialapis: { n: 'Saia lápis', g: 'baixo' }, saiaevase: { n: 'Saia evasê', g: 'baixo' }, saiarodada: { n: 'Saia rodada', g: 'baixo' },
  vestidojusto: { n: 'Vestido justo', g: 'inteiro' }, vestidoevase: { n: 'Vestido evasê', g: 'inteiro' }, vestidorodado: { n: 'Vestido rodado', g: 'inteiro' }, macacao: { n: 'Macacão', g: 'inteiro' },
  jaqueta: { n: 'Jaqueta', g: 'sobre' }, blazer: { n: 'Blazer', g: 'sobre' }, cardigan: { n: 'Cardigã', g: 'sobre' }, casaco: { n: 'Casaco longo', g: 'sobre' }, colete: { n: 'Colete', g: 'sobre' },
  tenis: { n: 'Tênis casual', g: 'pes' }, canoalto: { n: 'Tênis cano alto', g: 'pes' }, corrida: { n: 'Tênis de corrida', g: 'pes' }, social: { n: 'Sapato social', g: 'pes' }, sapatilha: { n: 'Sapatilha', g: 'pes' }, scarpin: { n: 'Scarpin', g: 'pes' }, sandalia: { n: 'Sandália', g: 'pes' }, sandaliasalto: { n: 'Sandália de salto', g: 'pes' }, bota: { n: 'Bota curta', g: 'pes' }, botalonga: { n: 'Bota longa', g: 'pes' },
  oculos: { n: 'Óculos', g: 'extra' }, bone: { n: 'Boné', g: 'extra' }, chapeu: { n: 'Chapéu', g: 'extra' }, bolsa: { n: 'Bolsa', g: 'extra' }, colar: { n: 'Colar', g: 'extra' }, brincos: { n: 'Brincos', g: 'extra' }, cinto: { n: 'Cinto', g: 'extra' }, cachecol: { n: 'Cachecol', g: 'extra' },
};
export const GRUPOS = { cima: 'Partes de cima', baixo: 'Partes de baixo', inteiro: 'Vestidos', sobre: 'Casacos', pes: 'Calçados', extra: 'Acessórios' };
export const ESTAMPAS = { liso: 'Liso', listra: 'Listras', risca: 'Risca vertical', xadrez: 'Xadrez', poa: 'Poá', floral: 'Floral', onca: 'Onça', tiedye: 'Tie-dye', degrade: 'Degradê', foto: 'Foto na frente', tecido: 'Foto do tecido' };
export const TECIDOS = { algodao: 'Algodão', jeans: 'Jeans', couro: 'Couro', trico: 'Tricô', cetim: 'Cetim', linho: 'Linho', brilho: 'Paetê' };
const nEst = Object.keys(ESTAMPAS), nTec = Object.keys(TECIDOS);
export const CAIMENTOS = { justa: 'Justo', regular: 'Normal', larga: 'Larguinho', over: 'Oversized' };
export const DECOTES = { careca: 'Redondo', v: 'Decote V', u: 'Decote U', quadrado: 'Quadrado', alta: 'Gola alta' };
export const MANGAS = { sem: 'Sem manga', curta: 'Curta', media: '3/4', longa: 'Longa' };
export const COMPRS = { curto: 'Curto', medio: 'Médio', longo: 'Longo' };
const T_MANGA = { sem: -.02, curta: .3, media: .66, longa: .985 };

const FORMA = {
  camiseta: { gola: 'careca', manga: 'curta', cai: 'regular', comp: 'medio' }, regata: { gola: 'u', manga: 'sem', cai: 'regular', comp: 'medio' }, alcinha: { gola: 'alcinha', manga: 'sem', cai: 'regular', comp: 'medio' }, tomara: { gola: 'tomara', manga: 'sem', cai: 'justa', comp: 'medio' }, ciganinha: { gola: 'ombro', manga: 'curta', cai: 'regular', comp: 'medio' },
  camisa: { gola: 'camisa', manga: 'longa', cai: 'regular', comp: 'medio', det: 1 }, blusa: { gola: 'careca', manga: 'longa', cai: 'justa', comp: 'medio' }, gola: { gola: 'alta', manga: 'longa', cai: 'justa', comp: 'medio' }, trico: { gola: 'careca', manga: 'longa', cai: 'larga', comp: 'medio', tec: 'trico', punho: 1 }, moletom: { gola: 'careca', manga: 'longa', cai: 'larga', comp: 'medio', punho: 1, capuz: 1 },
  skinny: { perna: 0, comp: 'longo', det: 2 }, reta: { perna: 1, comp: 'longo', det: 2 }, larga: { perna: 2, comp: 'longo', det: 4 }, flare: { perna: 3, comp: 'longo', det: 2 }, legging: { perna: 0, comp: 'longo' }, shorts: { perna: 1, comp: 'curto', det: 2 }, bermuda: { perna: 1, comp: 'medio', det: 2 },
  saialapis: { saia: 0, comp: 'medio' }, saiaevase: { saia: 1, comp: 'curto' }, saiarodada: { saia: 2, comp: 'medio' },
  vestidojusto: { gola: 'u', manga: 'sem', cai: 'justa', saia: 0, comp: 'medio' }, vestidoevase: { gola: 'v', manga: 'curta', cai: 'justa', saia: 1, comp: 'curto' }, vestidorodado: { gola: 'alcinha', manga: 'sem', cai: 'justa', saia: 2, comp: 'medio' }, macacao: { gola: 'v', manga: 'sem', cai: 'regular', perna: 2, comp: 'longo', uni: 1 },
  jaqueta: { gola: 'careca', manga: 'longa', cai: 'larga', comp: 'medio', aberta: .32, colar: 1, det: 3, punho: 1 }, blazer: { gola: 'v', manga: 'longa', cai: 'regular', comp: 'longo', aberta: .22, lapela: 1 }, cardigan: { gola: 'v', manga: 'longa', cai: 'larga', comp: 'longo', aberta: .45, punho: 1, tec: 'trico' }, casaco: { gola: 'v', manga: 'longa', cai: 'larga', comp: 'medio', barra: 1, aberta: .3, lapela: 1 }, colete: { gola: 'v', manga: 'sem', cai: 'regular', comp: 'medio', aberta: .1, det: 1 },
};
/** opções que fazem sentido editar em cada tipo */
export function opcoes(tipo) {
  const f = FORMA[tipo] || {}, o = {};
  if (f.gola && DECOTES[f.gola] && !f.aberta) o.gola = DECOTES; if (f.manga && !['tomara', 'alcinha'].includes(f.gola)) o.manga = MANGAS;
  if (f.cai) o.cai = CAIMENTOS; if (f.comp && f.comp !== 'max' && !(f.perna >= 0 && f.comp === 'longo')) o.comp = COMPRS;
  return o;
}
export const forma = p => ({ ...(FORMA[p.tipo] || {}), ...Object.fromEntries(['gola', 'manga', 'cai', 'comp'].filter(k => p[k]).map(k => [k, p[k]])) });

// ---------- malha de vestir
let R0;   // referência: coordenadas canônicas da malha de vestir e do corpo
function cage(P) {
  const n = D.tg_ptr.length - 1, q = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) for (let k = D.tg_ptr[i]; k < D.tg_ptr[i + 1]; k++) { const v = D.tg_src[D.tg_col[k]] * 3, w = D.tg_val[k]; q[3 * i] += P[v] * w; q[3 * i + 1] += P[v + 1] * w; q[3 * i + 2] += P[v + 2] * w; }
  return q;
}
const eixos = J => { const j = n => J.find(b => b.n === n).h; return { br: ['Left', 'Right'].map(s => [j(s + 'Arm'), j(s + 'ForeArm'), j(s + 'Hand')]), pe: ['Left', 'Right'].map(s => [j(s + 'UpLeg'), j(s + 'Leg'), j(s + 'Foot')]) }; };
/** projeta p numa polilinha de 2 segmentos: [t 0..1 (aberto nas pontas), pé da perpendicular] */
function proj([a, b, c], x, y, z) {
  const f = (p, q, u, v) => { const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = d[0] ** 2 + d[1] ** 2 + d[2] ** 2, t = ((x - p[0]) * d[0] + (y - p[1]) * d[1] + (z - p[2]) * d[2]) / l, k = Math.min(v, Math.max(u, t)), c = [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k]; return [t, (x - c[0]) ** 2 + (y - c[1]) ** 2 + (z - c[2]) ** 2, k, c]; };
  const A = f(a, b, -9, 1), B = f(b, c, 0, 9), s = A[1] <= B[1] ? [A[2] / 2, A[3]] : [.5 + B[2] / 2, B[3]]; return [s[0], ...s[1]];
}
export function preparar() {
  const B = D.base, J = C.juntas(B), E = eixos(J), nm = J.map(j => j.n), eB = nm.map(n => /Arm|Hand/.test(n) ? 1 : 0), eP = nm.map(n => /Leg|Foot|Toe/.test(n) ? 1 : 0);
  const med = L => L.reduce((s, i) => s + B[i * 3 + 1], 0) / L.length, j = n => J.find(b => b.n === n).h;
  const Y = { cint: med([4121, 10760, 4181, 4129]), quad: med([4341, 10968, 4228]), busto: med([8439, 3942, 1870]), ombro: j('LeftArm')[1], pesc: j('Neck')[1], coxa: j('LeftUpLeg')[1], joelho: j('LeftLeg')[1], torn: j('LeftFoot')[1], chao: -8.17, xo: j('LeftArm')[0] * .8 };
  const m = (q, si, sw) => {
    const n = q.length / 3, o = { x: new Float32Array(n), y: new Float32Array(n), z: new Float32Array(n), t: new Float32Array(n), a: new Float32Array(n), p: new Float32Array(n) };
    for (let i = 0; i < n; i++) { const x = q[i * 3], y = q[i * 3 + 1], z = q[i * 3 + 2]; let a = 0, p = 0, s = 0; for (let k = 0; k < 4; k++) { const w = sw[i * 4 + k]; s += w; a += w * eB[si[i * 4 + k]]; p += w * eP[si[i * 4 + k]]; }
      o.x[i] = x; o.y[i] = y; o.z[i] = z; o.a[i] = a / s; o.p[i] = p / s; o.t[i] = proj(E.br[x > 0 ? 0 : 1], x, y, z)[0]; }
    return o;
  };
  const q = cage(B); R0 = { Y, cg: m(q, D.tg_si, D.tg_sw), cq: q, cor: m(B.subarray(0, 13380 * 3), D.v_si, D.v_sw), zp: j('Neck')[2] };
}

/** campo de recorte: >0 dentro da peça, em dm no corpo de referência */
function campo(f, c, i, modo) {
  const { Y, zp } = R0, x = Math.abs(c.x[i]), y = c.y[i], z = c.z[i] - zp, a = ss(.12, .42, c.a[i]), t = c.t[i], fr = z > 0;
  if (modo === 'pes') return f.sdf(c, i);
  if (modo === 'baixo') { if (c.a[i] > .3 && y > Y.coxa - 1) return -1; const cos = f.cos ?? Y.cint - .28, h = { curto: mix(Y.coxa, Y.joelho, .42), medio: Y.joelho + .2, longo: f.perna === 0 ? Y.torn + .3 : Y.torn - .12 }[f.comp]; return Math.min(cos - y, y - h); }
  // bainha
  const h = f.uni ? Y.torn - .12 : f.saia >= 0 ? Y.cint - .3 : { curto: Y.cint + .42, medio: Y.quad + .55, longo: Y.quad - .75, max: Y.joelho - .4 }[f.comp];
  let d = mix(y - h, 9, a);
  // manga
  const T = T_MANGA[f.manga] ?? .985; d = Math.min(d, mix(9, (T - t) * 5.1, a));
  if (f.manga === 'sem') d = Math.min(d, Math.max(Y.xo - x + .1 * z, Y.ombro - 1.05 - y));
  // decote
  const base = Y.pesc - .02, anel = base + .02 - z * .5 - y; let g = 9;
  switch (f.gola) {
    case 'alta': g = base + .75 - z * .3 - y; break;
    case 'camisa': g = Math.min(anel + .02, fr ? (x - (y - (base - .95)) * .3) * .95 : 9); break;
    case 'v': g = Math.min(anel - .12, fr ? (x - (y - (Y.busto + (f.aberta ? -.5 : .35))) * .38) * .93 : 9); break;
    case 'u': g = Math.min(anel - .25, fr ? (Math.hypot(x / .82, (y - base - .1) / 1.45) - 1) * .8 : (Math.hypot(x / .85, (y - base - .3) / 1) - 1) * .8); break;
    case 'quadrado': g = Math.min(anel - .25, fr ? Math.max(x - .82, Y.busto + .72 - y) : 9); break;
    case 'alcinha': { const alto = Y.busto + mix(.3, .46 + .16 * ss(.05, .75, x), ss(-.4, .5, z)); g = alto - y; break; }
    case 'tomara': g = Y.busto + .5 - y - x * .05; break;
    case 'ombro': g = Y.ombro - .62 - y + .1 * z; break;
    default: g = anel;
  }
  if (!['ombro', 'tomara', 'alcinha'].includes(f.gola)) g += 3 * ss(.62, .9, x);
  d = Math.min(d, ['ombro', 'tomara', 'alcinha'].includes(f.gola) ? g : mix(g, Math.max(g, 9 * ss(.05, .2, t)), a));
  if (f.aberta && fr) d = Math.min(d, x - f.aberta * (1 + .25 * cl(Y.cint - y, 0, 2)));
  return d;
}

// ---------- caimento
const NT = 64, HY = .12;
/** casco convexo radial por altura (tronco e pernas juntos) */
function casco(q, n, usar, cz) {
  let y0 = 1e9, y1 = -1e9; for (let i = 0; i < n; i++) if (usar(i)) { y0 = Math.min(y0, q[i * 3 + 1]); y1 = Math.max(y1, q[i * 3 + 1]); }
  const L = Math.ceil((y1 - y0) / HY) + 1, pts = Array.from({ length: L }, () => []), r = new Float32Array(L * NT);
  for (let i = 0; i < n; i++) if (usar(i)) { const k = (q[i * 3 + 1] - y0) / HY; for (const l of new Set([Math.floor(k), Math.ceil(k), Math.max(0, Math.floor(k) - 1)])) if (pts[l]) pts[l].push([q[i * 3], q[i * 3 + 2] - cz]); }
  for (let l = 0; l < L; l++) {
    const p = pts[l].sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (p.length < 3) { if (l) r.copyWithin(l * NT, (l - 1) * NT, l * NT); continue; }
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), meio = P => { const h = []; for (const v of P) { while (h.length > 1 && cr(h.at(-2), h.at(-1), v) <= 0) h.pop(); h.push(v); } h.pop(); return h; };
    const h = [...meio(p), ...meio([...p].reverse())];
    for (let t = 0; t < NT; t++) { const a = t / NT * 2 * Math.PI, dx = Math.sin(a), dz = Math.cos(a); let m = .3; for (let k = 0; k < h.length; k++) { const A = h[k], B = h[(k + 1) % h.length], ex = B[0] - A[0], ez = B[1] - A[1], de = dx * ez - dz * ex; if (Math.abs(de) < 1e-9) continue; const s = (A[0] * ez - A[1] * ex) / de, u = (A[0] * dz - A[1] * dx) / de; if (s > 0 && u >= -.001 && u <= 1.001) m = Math.max(m, s); } r[l * NT + t] = m; }
  }
  return { y0, L, r, cz, ler(x, y, z) { const a = (Math.atan2(x, z - cz) / (2 * Math.PI) + 1) % 1 * NT, k = cl((y - y0) / HY, 0, L - 1.001), l = k | 0, fy = k - l, t = a | 0, ft = a - t, g = (l, t) => r[l * NT + t % NT]; return mix(mix(g(l, t), g(l, t + 1), ft), mix(g(l + 1, t), g(l + 1, t + 1), ft), fy); } };
}
function cair(c, yIni, k, folga) {   // de cima para baixo, o tecido só recua k por unidade
  const r = c.r.slice(), li = Math.floor((yIni - c.y0) / HY);
  for (let l = c.L - 1; l >= 0; l--) for (let t = 0; t < NT; t++) { r[l * NT + t] += folga; if (l < li && l < c.L - 1) r[l * NT + t] = Math.max(r[l * NT + t], r[(l + 1) * NT + t] - k * HY); }
  return { ...c, r, ler: null, L: c.L };
}
const leitor = (c) => (x, y, z) => { const a = (Math.atan2(x, z - c.cz) / (2 * Math.PI) + 1) % 1 * NT, k = cl((y - c.y0) / HY, 0, c.L - 1.001), l = k | 0, fy = k - l, t = a | 0, ft = a - t, g = (l, t) => c.r[l * NT + t % NT]; return mix(mix(g(l, t), g(l, t + 1), ft), mix(g(l + 1, t), g(l + 1, t + 1), ft), fy); };

/** realinha a altura canônica ao corpo atual, para barras e decotes saírem retos em qualquer medida */
function alinhar(q, P) {
  const { cg, cor } = R0; cg.y0 ??= cg.y.slice(); cor.y0 ??= cor.y.slice();
  const h = .3, s = [], c = []; for (let i = 0; i < cg.y0.length; i++) if (cg.a[i] < .25) { const k = Math.max(0, Math.round(q[i * 3 + 1] / h)); s[k] = (s[k] || 0) + cg.y0[i]; c[k] = (c[k] || 0) + 1; }
  let m = Array.from(s, (v, i) => c[i] ? v / c[i] : null); for (let i = 0; i < m.length; i++) if (m[i] === null) m[i] = i ? m[i - 1] + h : -8.2; for (let i = 1; i < m.length; i++) m[i] = Math.max(m[i], m[i - 1] + .02); m = m.map((v, i) => i && i < m.length - 1 ? (m[i - 1] + 2 * v + m[i + 1]) / 4 : v);
  const f = y => { const k = cl(y / h, 0, m.length - 1.001), i = k | 0; return mix(m[i], m[i + 1], k - i); };
  for (const [o, p] of [[cg, q], [cor, P]]) for (let i = 0; i < o.y0.length; i++) { const w = ss(.8, 1, o.a[i]) || ss(R0.Y.torn + .4, R0.Y.torn, o.y0[i]) || ss(R0.Y.pesc + .3, R0.Y.pesc + 1, o.y0[i]); o.y[i] = mix(f(p[i * 3 + 1]), o.y0[i], w); }
}

const QUEDA = { justa: [9, .0], regular: [.42, .05], larga: [.12, .16], over: [.0, .34] };
export function vestir(av, lista) {
  if (!R0) preparar();
  const P = av.P, J = av.J, E = eixos(J), { Y, cg } = R0, q0 = cage(P), n = (alinhar(q0, P), q0.length / 3), N = C.normais(q0, D.tg_idx), jy = nome => J.find(b => b.n === nome).h[1];
  for (const m of av.pecas) { m.parent?.remove(m); m.geometry.dispose(); m.material.dispose?.(); } av.pecas = [];
  const cz = J.find(b => b.n === 'Spine').h[2], tronco = i => cg.a[i] < .3, topo = new Float32Array(n);  // topo = afastamento já ocupado
  let y4 = [0, 0]; for (let i = 0; i < n; i++) if (Math.abs(cg.y[i] - Y.cint) < .12 && cg.a[i] < .2) { y4[0] += q0[i * 3 + 1]; y4[1]++; }
  const yc = y4[0] / y4[1], base = casco(q0, n, tronco, cz), esc = new Float32Array(13380).fill(-1);
  let yB = jy('Spine2') + .4, sobreSaia = 0; { let s = 0, k = 0; for (let i = 0; i < n; i++) if (Math.abs(cg.y[i] - Y.busto) < .1 && cg.a[i] < .2) { s += q0[i * 3 + 1]; k++; } if (k) yB = s / k; }
  const grupo = g => lista.filter(p => TIPOS[p.tipo]?.g === g), inteiro = grupo('inteiro')[0];
  const ordem = [{ tipo: 'base', cor: '#4a3b4c', f: { gola: 'u', manga: 'sem', cai: 'justa', uni: 1, base: 1 }, tec: 'algodao' }], baixo = grupo('baixo')[0], cima = grupo('cima')[0], dentro = cima && baixo && cima.dentro;
  if (inteiro) ordem.push(inteiro); else { if (dentro) ordem.push(cima, baixo); else { if (baixo) ordem.push(baixo); if (cima) ordem.push(cima); } }
  ordem.push(...grupo('sobre').slice(0, 1)); if (inteiro || (cima && baixo)) ordem[0].cor = (inteiro || cima).cor;
  let camada = 0; av.saiaY = null;
  for (const p of ordem) {
    const f = p.f || forma(p); let eBaixo = !p.f && TIPOS[p.tipo].g === 'baixo'; camada++;
    if (eBaixo && dentro) f.cos = Y.cint - .1; if (eBaixo && !dentro) f.cos = Y.cint - .15;
    const modo = eBaixo ? 'baixo' : 'cima', soSaia = eBaixo && f.saia >= 0;
    const S = new Float32Array(n), sBase = (i, c = cg) => { const y = c.y[i]; return c.a[i] > .3 ? -1 : Math.max(Math.min(Y.busto + .48 - y, y - (Y.busto - .75)), Math.min(Y.quad + .75 - y, y - mix(Y.coxa, Y.joelho, .4))); };
    for (let i = 0; i < n; i++) S[i] = soSaia ? -1 : f.base ? sBase(i) : campo(f, cg, i, modo);
    if (eBaixo === false && p === cima && dentro) for (let i = 0; i < n; i++) if (cg.a[i] < .3) S[i] = Math.min(S[i], cg.y[i] - (Y.cint - .5));
    const queda = f.cai || (f.perna === 0 ? 'justa' : 'justa'), [k, fol] = f.base ? [9, 0] : QUEDA[queda], justo = queda === 'justa';
    const af = f.base ? .012 : p.tipo === 'legging' ? .03 : .045 + (TIPOS[p.tipo]?.g === 'sobre' ? .05 : 0);
    if (!soSaia) {
      const ini = yB, cc = cair(base, ini, k, af + fol), ler = leitor(cc), q = new Float32Array(q0), pe = f.perna;
      const largM = justo ? 0 : { regular: .07, larga: .15, over: .3 }[queda] || 0;
      for (let i = 0; i < n; i++) {
        const o = i * 3, x = q0[o], y = q0[o + 1], z = q0[o + 2], a = cg.a[i], pw = cg.p[i]; let d = af; let dx = N[o] * d, dy = N[o + 1] * d, dz = N[o + 2] * d;
        if (!eBaixo && !f.base) {
          const w = (1 - ss(.1, .4, a)) * ss(yB + .9, yB - .05, y) * (f.uni ? ss(Y.coxa - .3, Y.coxa + .4, cg.y[i]) : 1);
          if (w > 0) { const l = Math.hypot(x, z - cz), r = ler(x, y, z), m = Math.max(0, r - l - af); dx += x / l * m * w; dz += (z - cz) / l * m * w; }
          if (a > .1) { const [t, px, py, pz] = proj(E.br[x > 0 ? 0 : 1], x, y, z), vx = x - px, vy = y - py, vz = z - pz, l = Math.hypot(vx, vy, vz) || 1; let e = (l < .8 ? largM : 0) * ss(.05, .3, t) * ss(.1, .4, a); if (f.punho) e *= 1 + .25 * ss(.5, .85, t) - 1.1 * ss(.93, .97, t); else if (f.manga === 'curta') e *= 1.25; const alvo = Math.max(l, mix(l, .44, .3 * (largM > 0 ? 1 : 0) * ss(.45, .8, t))) + e - l; dx += vx / l * alvo * ss(.1, .4, a); dy += vy / l * alvo * ss(.1, .4, a); dz += vz / l * alvo * ss(.1, .4, a); }
        }
        if (pe > 0 && pw > .2 && (eBaixo || f.uni)) {
          const s = x > 0 ? 0 : 1, [t, px, , pz] = proj(E.pe[s], x, y, z), vx = x - px, vz = z - pz, l = Math.hypot(vx, vz) || 1, w = ss(.12, .34, t);
          const alvo = f.comp === 'curto' ? .98 : pe === 1 ? mix(.98, .74, ss(.2, 1, t)) : pe === 2 ? mix(1.0, 1.22, ss(.2, 1, t)) : mix(.8, .62, ss(.2, .5, t)) + .68 * ss(.52, 1, t);
          let m = Math.max(0, alvo * (E.pe[0][0][1] / 9.1) - l) * w; dx += vx / l * m; dz += vz / l * m; const nx = x + dx; if (nx * (s ? -1 : 1) < .035 && t > .05) dx = (s ? -.035 : .035) - x;
        }
        const pr = dx * N[o] + dy * N[o + 1] + dz * N[o + 2]; if (topo[i] && pr < topo[i] + .035) { const e = topo[i] + .035 - pr; dx += N[o] * e; dy += N[o + 1] * e; dz += N[o + 2] * e; }
        if (sobreSaia && cg.y[i] < Y.cint + .2 && a < .2) { const l = Math.hypot(x + dx, z + dz - cz), e = Math.max(0, sobreSaia(x, y, z) + .05 - l); dx += x / l * e; dz += (z - cz) / l * e; }
        if (a < .3) dy *= mix(ss(.6, .92, Math.abs(N[o + 1])), 1, a / .3);
        q[o] = x + dx; q[o + 1] = y + dy; q[o + 2] = z + dz;
        if (S[i] > -.12) topo[i] = Math.max(topo[i], dx * N[o] + dy * N[o + 1] + dz * N[o + 2]);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', C.attr(q, 3)); g.setIndex(C.attr(D.tg_idx, 1)); g.setAttribute('normal', C.attr(C.normais(q, D.tg_idx), 3));
      const T = new Float32Array(n * 3), A = new Float32Array(n * 4), aux = new Float32Array(n);
      for (let i = 0; i < n; i++) { T.set([cg.x[i], cg.y[i], cg.z[i]], i * 3); const [t, px, py, pz] = proj(R0.br ??= eixos(C.juntas(D.base)).br[0], Math.abs(cg.x[i]), cg.y0[i], cg.z[i]); A.set([Math.abs(cg.x[i]) - px + cg.y0[i] - py, t * 5.1, cg.z[i] - pz, cg.a[i]], i * 4); aux[i] = cg.p[i]; }
      g.setAttribute('sdf', C.attr(S, 1)); g.setAttribute('gT', C.attr(T, 3)); g.setAttribute('gA', C.attr(A, 4)); g.setAttribute('gP', C.attr(aux, 1));
      g.setAttribute('skinIndex', C.attr(D.tg_si, 4)); g.setAttribute('skinWeight', C.attr(D.tg_sw, 4, true));
      const m = av.malha(g, matTecido(p, f, camada)); m.userData.S = S.slice(); m.renderOrder = camada; av.pecas.push(m);
      const cor = R0.cor, fs = f.base ? i => sBase(i, cor) : i => campo(f, cor, i, modo);
      for (let i = 0; i < 13380; i++) if (!(eBaixo && cor.a[i] > .3)) esc[i] = Math.max(esc[i], fs(i) - (f.base ? .06 : .14));
      if (f.gola === 'alcinha') alcas(av, p, f, q, N, camada);
      if (f.colar || f.gola === 'camisa' || f.lapela || f.capuz || (f.gola === 'careca' && !f.aberta)) gola(av, p, f, q, S, camada);
    }
    if (f.barra) saia(av, p, { ...f, saia: 1, comp: 'medio' }, { q0, n, topo, N, yc, cz, E, camada, fora: sobreSaia });
    if (f.saia >= 0) sobreSaia = saia(av, p, f, { q0, n, topo, N, yc, cz, E, camada });
  }
  // esconde camadas internas sob as externas (evita atravessar)
  for (const m of av.pecas) { const a = m.geometry.attributes.sdf; if (a) for (let i = 0; i < a.count; i++) a.array[i] = cl(a.array[i], -.7, .7); }
  const cam = av.pecas.filter(m => m.userData.S); for (let a = 0; a < cam.length; a++) { const S = cam[a].userData.S, K = new Float32Array(n).fill(-1); for (let b = a + 1; b < cam.length; b++) for (let i = 0; i < n; i++) K[i] = Math.max(K[i], cam[b].userData.S[i] - .3); cam[a].geometry.setAttribute('cob', C.attr(K, 1)); }
  if (av.saiaY) { const [a, b] = av.saiaY; for (let i = 0; i < 13380; i++) if (R0.cor.a[i] < .3 && P[i * 3 + 1] > a && P[i * 3 + 1] < b) esc[i] = 1; const k = cam[0]?.geometry.attributes.cob; if (k) for (let i = 0; i < n; i++) if (cg.a[i] < .3 && q0[i * 3 + 1] > a && q0[i * 3 + 1] < b) k.array[i] = 1; }
  const g = av.mCorpo.geometry, e = g.attributes.esc, src = D.body_src;
  av.salto = 0; av.sola = 0; const s = grupo('pes')[0]; if (s) calcar(av, s, { q0, n, N, esc, topo });
  for (let i = 0; i < src.length; i++) e.array[i] = esc[src[i]]; e.needsUpdate = true;
  const ex = grupo('extra'); av.semCabeloTopo = 0; for (const x of ex) extra(av, x, { q0, n, N, topo, cz });
}

function anel(av, linhas, NTH, opt = {}) {   // superfície de linhas x ângulos -> malha com pesos copiados da roupa
  const L = linhas.length, q = new Float32Array(L * NTH * 3), id = []; linhas.forEach((l, a) => l.forEach((v, b) => q.set(v, (a * NTH + b) * 3)));
  for (let a = 0; a < L - 1; a++) for (let b = 0; b < NTH - (opt.aberto ? 1 : 0); b++) { const c = (b + 1) % NTH, i = a * NTH + b, j = a * NTH + c; id.push(i, i + NTH, j, j, i + NTH, j + NTH); }
  const g = new THREE.BufferGeometry(), idx = new Uint32Array(id); g.setAttribute('position', C.attr(q, 3)); g.setIndex(C.attr(idx, 1)); g.setAttribute('normal', C.attr(C.normais(q, idx), 3)); return g;
}
function completar(g, f = {}) { const n = g.attributes.position.count; for (const [k, s, v] of [['sdf', 1, 5], ['gA', 4, 0], ['gP', 1, 0], ['cob', 1, -1]]) if (!g.attributes[k]) g.setAttribute(k, C.attr(new Float32Array(n * s).fill(v), s)); if (!g.attributes.gT) g.setAttribute('gT', g.attributes.position.clone()); return g; }
function pesar(g, J, fn) { const n = g.attributes.position.count, si = new Uint8Array(n * 4), sw = new Float32Array(n * 4), ix = Object.fromEntries(J.map((j, i) => [j.n, i])), p = g.attributes.position; for (let i = 0; i < n; i++) { const w = Object.entries(fn(p.getX(i), p.getY(i), p.getZ(i))).slice(0, 4), s = w.reduce((a, b) => a + b[1], 0) || 1; w.forEach(([k, v], j) => { si[i * 4 + j] = ix[k]; sw[i * 4 + j] = v / s; }); } g.setAttribute('skinIndex', C.attr(si, 4)); g.setAttribute('skinWeight', C.attr(sw, 4)); return g; }

function saia(av, p, f, { q0, n, topo, N, yc, cz, E, camada, fora }) {
  const casaco = f.barra;
  const { cg, Y } = R0, q = new Float32Array(q0); for (let i = 0; i < q.length; i++) q[i] += N[i] * topo[(i / 3) | 0];
  const c = casco(q, n, i => cg.a[i] < .3, cz), jo = E.pe[0][1][1], cx = E.pe[0][0][1], to = E.pe[0][2][1], h = { curto: mix(cx, jo, .52), medio: jo - .55, longo: to + .1 }[f.comp], y1 = yc - (TIPOS[p.tipo].g === 'baixo' ? .02 : -.02), ler = leitor(c);
  const NTH = 180, L = Math.max(14, Math.ceil((y1 - h) / .13)), lin = [], tipo = f.saia, r = new Float32Array(NTH), yq = cx + .15;
  for (let l = 0; l <= L; l++) { const y = mix(y1, h, l / L), s = l / L, ab = y1 - y, linha = [];
    for (let t = 0; t < NTH; t++) { const a = t / NTH * 2 * Math.PI, sx = Math.sin(a), sz = Math.cos(a), b = ler(sx, y, cz + sz) + (casaco ? .012 : TIPOS[p.tipo].g === 'inteiro' ? .008 : .055), bf = fora ? fora(sx, y, cz + sz) + .07 : 0; const dy = (y1 - h) / L;
      if (!l) r[t] = b; else r[t] = tipo === 0 ? Math.max(b, y < yq ? r[t] - dy * .1 : b) : Math.max(b, bf, r[t] + dy * (casaco ? .1 : tipo === 1 ? .2 : .42 * Math.exp(-ab * .28)));
      const pre = tipo === 2 ? .055 * ss(.02, .75, s) * r[t] * (Math.sin(a * 15 + Math.sin(a * 4) * .9) + .4 * Math.sin(a * 8 + 1)) : tipo === 1 ? .03 * ss(.2, 1, s) * r[t] * Math.sin(a * 9 + .6) : 0; const R = r[t] + pre + (tipo === 2 ? .06 * ss(.0, .6, s) * r[t] : 0); linha.push([sx * R, y, cz + sz * R]); } lin.push(linha); }
  const g = anel(av, lin, NTH), m = g.attributes.position.count, S = new Float32Array(m), T = new Float32Array(m * 3); for (let i = 0; i < m; i++) { const l = (i / NTH) | 0, t = i % NTH, a = t / NTH * 2 * Math.PI, y = mix(Y.cint, Y.cint - (y1 - h), l / L); S[i] = Math.min(l / L * (y1 - h) + .02, (1 - l / L) * (y1 - h) + .012); if (casaco && Math.cos(a) > 0) S[i] = Math.min(S[i], Math.abs(g.attributes.position.getX(i)) - f.aberta * (1.05 + .22 * Math.min(4, l / L * (y1 - h)))); T.set([Math.sin(a) * 1.6, y, Math.cos(a) * 1.6 + R0.zp], i * 3); }
  g.setAttribute('sdf', C.attr(S, 1)); g.setAttribute('gT', C.attr(T, 3));
  pesar(g, av.J, (x, y) => { const k = ss(cx + .3, cx - 1.6, y) * .72, e = ss(-.75, .75, x), j = ss(jo + 1, jo - 1.5, y) * .35; return { Hips: 1 - k, LeftUpLeg: k * e * (1 - j), RightUpLeg: k * (1 - e) * (1 - j), [e > .5 ? 'LeftLeg' : 'RightLeg']: k * j * Math.abs(e - .5) * 2 }; });
  const M = av.malha(completar(g), matTecido(p, f, camada)); av.pecas.push(M);
  if (casaco) return;
  const topoY = y1 - .15, pisoY = h + .3; av.saiaY = [pisoY, topoY];
  return leitorCurto(lin, y1, h, cz);
}
const leitorCurto = (lin, y1, h, cz) => (x, y, z) => { if (y > y1 || y < h) return 0; const l = Math.round((y1 - y) / (y1 - h) * (lin.length - 1)), v = lin[l][Math.round((Math.atan2(x, z - cz) / 6.28318 + 1) % 1 * 180) % 180]; return Math.hypot(v[0], v[2] - cz); };

/** alças: fitas do decote, por cima do ombro, até as costas */
function alcas(av, p, f, q, N, camada) {
  const { cg, Y, zp } = R0, n = cg.x.length; for (const s of [1, -1]) { const pts = [], nn = []; for (let k = 0; k <= 26; k++) { const a = k / 26 * Math.PI, alvo = [.98, (Y.busto + .4) + Math.sin(a) * (Y.ombro + .5 - Y.busto - .4), zp + Math.cos(a) * 1.5 + .1]; const v = new THREE.Vector3(), m = new THREE.Vector3(); let w = 0; for (let i = 0; i < n; i++) { if (cg.x[i] * s < .3 || cg.a[i] > .45) continue; const d = (cg.x[i] * s - alvo[0]) ** 2 * 2.2 + (cg.y[i] - alvo[1]) ** 2 + (cg.z[i] - alvo[2]) ** 2 * .7; const u = Math.exp(-d * 9); if (u < 1e-6) continue; w += u; v.x += q[i * 3] * u; v.y += q[i * 3 + 1] * u; v.z += q[i * 3 + 2] * u; m.x += N[i * 3] * u; m.y += N[i * 3 + 1] * u; m.z += N[i * 3 + 2] * u; } if (!w) continue; m.normalize(); pts.push(v.divideScalar(w).addScaledVector(m, .035)); nn.push(m); }
    const c = new THREE.CatmullRomCurve3(pts), L = 60, id = [], P3 = []; for (let i = 0; i <= L; i++) { const o = c.getPoint(i / L), t = c.getTangent(i / L), m = nn[Math.min(nn.length - 1, Math.round(i / L * (nn.length - 1)))], b = new THREE.Vector3().crossVectors(t, m).normalize().multiplyScalar(.075); for (const [u, h] of [[-1, 0], [0, .015], [1, 0]]) P3.push(o.x + b.x * u + m.x * h, o.y + b.y * u + m.y * h, o.z + b.z * u + m.z * h); if (i) for (let k = 0; k < 2; k++) { const a = (i - 1) * 3 + k; id.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P3, 3)); g.setIndex(id); g.computeVertexNormals(); pesar(g, av.J, x => ({ Spine2: .7, [x > 0 ? 'LeftShoulder' : 'RightShoulder']: .3 })); av.pecas.push(av.malha(completar(g), matTecido({ ...p, estampa: 'liso' }, {}, camada))); }
}

/** gola de camisa, lapela e capuz: tiras em volta do pescoço, coladas no recorte do decote */
function gola(av, p, f, q, S, camada) {
  const { cg, Y, zp } = R0, n = S.length, jn = av.J.find(b => b.n === 'Neck').h, NTH = 72, raio = [], alt = [];
  // contorno: pontos da roupa junto ao anel do pescoço, por ângulo
  for (let t = 0; t < NTH; t++) { raio.push(0); alt.push(0); } const pes = new Float32Array(NTH);
  for (let i = 0; i < n; i++) { if (cg.a[i] > .3) continue; const an = Y.pesc - (cg.z[i] - zp) * .5 - cg.y[i]; if (Math.abs(an) > .22) continue; const x = q[i * 3], z = q[i * 3 + 2] - jn[2], a = (Math.atan2(x, z) / 6.28318 + 1) % 1 * NTH; for (let d = -4; d <= 4; d++) { const t = (Math.round(a) + d + NTH) % NTH, w = Math.exp(-((a - Math.round(a) - d) ** 2) / 4) * Math.exp(-((an / .1) ** 2)); raio[t] += Math.hypot(x, z) * w; alt[t] += q[i * 3 + 1] * w; pes[t] += w; } }
  for (let t = 0; t < NTH; t++) if (pes[t] > 1e-6) { raio[t] /= pes[t]; alt[t] /= pes[t]; }
  const ini = NTH / 2, lin = [], ab = f.capuz || (f.gola === 'careca' && !f.colar) ? 0 : f.lapela ? .0 : .14;
  const fino = f.gola === 'careca' && !f.capuz && !f.colar, perfil = fino ? [[-.1, .0], [-.06, .035], [.02, .035], [.07, .005], [.05, -.05], [-.03, -.06]] : f.capuz ? [[.02, -.05], [.22, .05], [.3, .22], [.2, .42], [-.05, .52], [-.32, .46], [-.5, .26], [-.46, .1]] : f.lapela ? [[-.02, .0], [.1, .02], [.15, .06], [.1, .15], [-.06, .27], [-.14, .32]] : [[-.02, .0], [.08, .012], [.17, .03], [.2, .07], [.14, .15], [-.02, .27], [-.1, .33]];
  for (const [dy, dr] of perfil) { const l = []; for (let k = 0; k <= NTH; k++) { const t = (k / NTH * (1 - 2 * ab / 6.28) + ab / 6.28), a = t * 6.28318, i = Math.floor(t * NTH) % NTH, fr = t * NTH % 1, j = (i + 1) % NTH, r = mix(raio[i], raio[j], fr), y = mix(alt[i], alt[j], fr), tras = .5 - .5 * Math.cos(a), frente = Math.max(0, Math.cos(a)); 
      let R = r + dr * (f.capuz ? .35 + 1.0 * tras : 1), yy = y + dy * (f.capuz ? .35 + 1.15 * tras : 1); if (f.gola === 'camisa' || f.colar) yy -= frente ** 6 * dr * 1.1; if (f.lapela) { const w = ss(.55, .95, Math.cos(a)); R = r + dr * (1 - w); yy = y + dy * (1 - w) - .02 * w; }
      l.push([Math.sin(a) * R, yy, jn[2] + Math.cos(a) * R]); } lin.push(l); }
  let g = anel(av, lin.reverse(), NTH + 1, { aberto: 1 }); const m = g.attributes.position.count, T = new Float32Array(m * 3); for (let i = 0; i < m; i++) T.set([Math.sin((i % (NTH + 1)) / NTH * 6.28) * 1.2, 5.2 + ((i / (NTH + 1)) | 0) * .06, 1], i * 3); g.setAttribute('gT', C.attr(T, 3));
  if (f.lapela) { const Sx = new Float32Array(m); for (let i = 0; i < m; i++) { const a = (i % (NTH + 1)) / NTH * 6.28318; Sx[i] = (.86 - Math.cos(a)) * .7; } g.setAttribute('sdf', C.attr(Sx, 1)); }
  pesar(g, av.J, (x, y) => { const k = ss(jn[1] - .25, jn[1] + .5, y) * .55; return { Neck: k, Spine2: 1 - k }; }); const M = av.malha(completar(g), matTecido({ ...p, estampa: ['foto', 'tecido'].includes(p.estampa) ? 'liso' : p.estampa }, { det: 0 }, camada)); av.pecas.push(M);
  if (f.capuz) return;
}

// ---------- calçados
function calcar(av, p, { q0, n, N, esc, topo }) {
  const { cg, Y, cor } = R0, t = p.tipo;
  if (t === 'corrida' || t === 'social') {
    const nome = t === 'corrida' ? 's_shoes06' : 's_shoes01', g = completar(C.geoProxy(nome, av.P)), m = new THREE.MeshPhysicalMaterial({ map: new THREE.TextureLoader().load(`data/${nome}.webp`, x => { x.colorSpace = THREE.SRGBColorSpace; }), color: new THREE.Color(p.cor).multiplyScalar(2.2), roughness: t === 'social' ? .35 : .7, clearcoat: t === 'social' ? .5 : 0, side: 2 }); m.map.colorSpace = THREE.SRGBColorSpace; const M = av.malha(g, m); av.pecas.push(M); av.sola = .12;
    for (let i = 0; i < 13380; i++) if (cor.y[i] < Y.torn + .1) esc[i] = 1; return;
  }
  const salto = { scarpin: 1, sandaliasalto: 1, bota: .55, botalonga: .55 }[t] || 0, tiras = t.startsWith('sandalia'), grosso = { tenis: .2, canoalto: .2 }[t] || .05;
  let zf = -9, zt = 9; for (let i = 0; i < n; i++) if (cg.y[i] < Y.torn - .4) { zf = Math.max(zf, cg.z[i]); zt = Math.min(zt, cg.z[i]); } const Lp = zf - zt, ch = Y.chao;
  const sdf = (c, i) => { const y = c.y[i], u = (c.z[i] - zt) / Lp; if (c.a[i] > .3 || y > Y.joelho + 1) return -1;
    if (t === 'botalonga') return Y.joelho - .75 - y; if (t === 'bota') return Y.torn + .75 - y; if (t === 'canoalto') return Y.torn + .42 - y;
    if (t === 'tenis') return Math.min(ch + .98 - y - .1 * u, 2);
    const sola = ch + .13 - y; if (tiras) return Math.max(sola, .13 - Math.abs(u - .7 - (y - ch) * .12), t === 'sandaliasalto' ? .055 - Math.abs(y - Y.torn - .02) : -1, u < .28 ? Math.min(.26 - u, ch + .5 - y) : -1);
    const xi = y - ch; return mix(ch + .62 - y, ch + .34 - y, ss(.2, .5, u)) + ss(.62, .82, u) * 1.2; };
  const q = new Float32Array(q0), S = new Float32Array(n); for (let i = 0; i < n; i++) S[i] = sdf(cg, i);
  const yb = Math.min(...Array.from({ length: n }, (_, i) => q0[i * 3 + 1]));
  for (let i = 0; i < n; i++) { const o = i * 3, y = cg.y[i], b = 1 - ss(ch + .15, ch + .34, y), pn = topo[i] && y > Y.torn - .2 && (t.startsWith('bota') || t === 'canoalto') ? topo[i] + .05 : 0, d = Math.max(tiras ? .03 : t === 'scarpin' || t === 'sapatilha' ? .045 : .085, pn) + (grosso > .1 ? .06 * b : 0); q[o] += N[o] * d; q[o + 1] += N[o + 1] * d * (1 - b); q[o + 2] += N[o + 2] * d; if (y < ch + .14) q[o + 1] = yb - grosso * .95; else if (b > 0) q[o + 1] = Math.max(q[o + 1], yb); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', C.attr(q, 3)); g.setIndex(C.attr(D.tg_idx, 1)); g.setAttribute('normal', C.attr(C.normais(q, D.tg_idx), 3)); g.setAttribute('sdf', C.attr(S, 1)); const T = new Float32Array(n * 3); for (let i = 0; i < n; i++) T.set([Math.abs(cg.x[i]) - 1.2, cg.y[i], cg.z[i]], i * 3); g.setAttribute('gT', C.attr(T, 3));
  g.setAttribute('skinIndex', C.attr(D.tg_si, 4)); g.setAttribute('skinWeight', C.attr(D.tg_sw, 4, true)); const cob = new Float32Array(n).fill(-1);
  for (let i = 0; i < n; i++) if (topo[i] > .1 && !t.startsWith('botal') && cg.y[i] > Y.torn + .1) cob[i] = 1; g.setAttribute('cob', C.attr(cob, 1));
  av.pecas.push(av.malha(completar(g), matTecido({ tec: 'couro', ...p }, { sola: t === 'tenis' || t === 'canoalto' ? 1 : 2, ch, cad: t === 'tenis' || t === 'canoalto' ? 1 : 0, zt, Lp }, 1)));
  av.sola = grosso; av.salto = salto;
  if (!tiras) for (let i = 0; i < 13380; i++) if (cor.y[i] < Y.torn + 1) esc[i] = Math.max(esc[i], sdf(cor, i) - (t === 'scarpin' || t === 'sapatilha' ? .02 : .1));
  // dedos não cabem no molde fechado: some com a pele da ponta quando o sapato é fechado
  if (salto) for (const s of ['Left', 'Right']) { const jf = av.J.find(b => b.n === s + 'Foot').h, ang = 34 * Math.PI / 180 * salto, alt = 1.02 * salto + .12, fino = t.startsWith('bota') ? .24 : .075, c = new THREE.CylinderGeometry(t.startsWith('bota') ? .27 : .2, fino, alt, 20); c.translate(0, -alt / 2, 0); c.rotateX(-ang); c.translate(jf[0], yb + .06, jf[2] - .32); pesar(c, av.J, () => ({ [s + 'Foot']: 1 })); av.pecas.push(av.malha(completar(c), matTecido({ tec: 'couro', ...p }, {}, 1))); }
}

// ---------- acessórios
function extra(av, p, { q0, n, N, topo, cz }) {
  const J = av.J, osso = k => J.find(b => b.n === k).h, cab = osso('Head'), P = av.P, t = p.tipo, cor = new THREE.Color(p.cor);
  const M = (g, o = {}, w = () => ({ Head: 1 })) => { pesar(g, J, w); const m = av.malha(completar(g), new THREE.MeshPhysicalMaterial({ color: cor, roughness: .5, side: 2, ...o })); av.pecas.push(m); return m; };
  let topoY = -1e9, x1 = 0, z0 = 1e9, z1 = -1e9, olho = [0, 0, 0]; for (let i = 0; i < 13380; i++) topoY = Math.max(topoY, P[i * 3 + 1]); for (let i = 0; i < 13380; i++) { const y = P[i * 3 + 1]; if (y > topoY - .9 && y < topoY - .5) { x1 = Math.max(x1, Math.abs(P[i * 3])); z0 = Math.min(z0, P[i * 3 + 2]); z1 = Math.max(z1, P[i * 3 + 2]); } } for (let i = 14598; i < 14670; i++) for (let k = 0; k < 3; k++) olho[k] += P[i * 3 + k] / 72; const zc = (z0 + z1) / 2, rz = (z1 - z0) / 2;
  const ouro = { metalness: 1, roughness: .22, envMapIntensity: 1.6 };
  if (t === 'oculos') { const zf = olho[2] + .3, w = Math.abs(olho[0]);
    for (const s of [1, -1]) { const sh = new THREE.Shape(); sh.moveTo(-.27, .13); sh.bezierCurveTo(-.1, .2, .16, .2, .33, .2); sh.bezierCurveTo(.34, -.02, .22, -.24, .02, -.24); sh.bezierCurveTo(-.2, -.24, -.29, -.08, -.27, .13); const L = new THREE.ShapeGeometry(sh, 16), A = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sh.getPoints(12).slice(0, -1).map(v => new THREE.Vector3(v.x, v.y, 0)), true), 60, .026, 8, true);
      for (const [g, o] of [[L, { color: p.cor2 || '#2a1a20', transparent: true, opacity: .82, roughness: .05, clearcoat: 1 }], [A, { roughness: .25, clearcoat: 1 }]]) { g.scale(s, 1, 1); g.rotateY(s * .14); g.translate(s * w, olho[1] - .01, zf); M(g, o); }
      const h = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(s * (w + .3), olho[1] + .16, zf - .04), new THREE.Vector3(s * (x1 + .03), olho[1] + .15, zf - .5), new THREE.Vector3(s * (x1 + .02), olho[1] + .12, zc - .05), new THREE.Vector3(s * x1, olho[1] - .12, zc - .3)]), 24, .024, 6); M(h, { roughness: .25 }); }
    M(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-w + .26, olho[1] + .1, zf + .03), new THREE.Vector3(0, olho[1] + .13, zf + .07), new THREE.Vector3(w - .26, olho[1] + .1, zf + .03)]), 12, .024, 6)); }
  if (t === 'bone' || t === 'chapeu') { const rx = x1 * 1.2, rzz = rz * 1.17, y0 = topoY - .62, alt = t === 'bone' ? .86 : 1.05, pf = t === 'bone' ? [[1, 0], [1.02, .18], [.98, .42], [.85, .68], [.6, .88], [.3, .98], [0, 1]] : [[1, 0], [1, .12], [.97, .4], [.93, .72], [.84, .93], [.6, 1], [.3, .94], [0, .9]];
    const g = new THREE.LatheGeometry(pf.reverse().map(([r, y]) => new THREE.Vector2(r, y * alt)), 48); g.scale(rx, 1, rzz); g.rotateX(-.1); g.translate(0, y0, zc); g.computeVertexNormals(); M(g, { roughness: .85, sheen: .4 });
    if (t === 'bone') { const l = [], K = 24; for (let a = 0; a < 6; a++) { const r = []; for (let b = 0; b <= K; b++) { const u = (b / K - .5) * 2.3, e = a / 5 * .85 * Math.cos(u * .95) ** .7; r.push([Math.sin(u) * rx * 1.01 * (1 + e * .1), y0 + .03 - Math.abs(u) ** 2 * .1 - e * .1 + .08, zc + Math.cos(u) * rzz * 1.01 + e]); } l.push(r); } M(anel(av, l, K + 1, { aberto: 1 }), { roughness: .8 }); }
    else { const b = new THREE.LatheGeometry([[1, .02], [1.25, 0], [1.6, .02], [1.72, .07]].map(v => new THREE.Vector2(...v)), 64); b.scale(rx, 1, rzz); b.rotateX(-.1); b.translate(0, y0, zc); M(b, { roughness: .85 }); const c = new THREE.CylinderGeometry(1.012, 1.012, .16, 48, 1, true); c.scale(rx, 1, rzz); c.rotateX(-.1); c.translate(0, y0 + .1, zc); M(c, { color: p.cor2 || '#2a1a20' }); } }
  if (t === 'brincos') for (const s of [1, -1]) { let m = [0, 1e9, 0]; for (let i = 0; i < 13380; i++) { const x = P[i * 3] * s, y = P[i * 3 + 1]; if (x > x1 * .93 && y > olho[1] - .75 && y < olho[1] && y < m[1]) m = [x, y, P[i * 3 + 2]]; } const g = new THREE.TorusGeometry(.17, .022, 10, 40); g.rotateY(1.2 * s); g.translate(s * (m[0] + .02), m[1] - .13, m[2]); M(g, ouro); }
  if (t === 'colar') { const pts = []; const jn = osso('Neck'), cg = R0.cg, Y = R0.Y; for (let a = 0; a < 40; a++) { const u = a / 40 * 6.28318, alvo = Y.pesc - .1 - .95 * Math.max(0, Math.cos(u)) ** 1.5; let m = 0, y = 0, z = 0, s = 0; for (let i = 0; i < n; i++) { if (cg.a[i] > .3) continue; const da = Math.atan2(cg.x[i], cg.z[i] - R0.zp) - u, d2 = (1 - Math.cos(da)) * 3 + ((cg.y[i] - alvo + (Math.cos(u) < 0 ? 0 : 0)) / .3) ** 2; if (d2 > .6) continue; const w = Math.exp(-d2 * 14), o = i * 3, e = topo[i] + .035; m += (q0[o] + N[o] * e) * w; y += (q0[o + 1] + N[o + 1] * e) * w; z += (q0[o + 2] + N[o + 2] * e) * w; s += w; } if (s) pts.push(new THREE.Vector3(m / s, y / s, z / s)); }
    const w = (x, y) => ({ Spine2: 1, Neck: .15 }); M(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 160, .02, 8, true), ouro, w); const c = new THREE.SphereGeometry(.075, 20, 16); c.translate(pts[0].x, pts[0].y - .08, pts[0].z + .03); M(c, ouro, w); }
  if (t === 'cinto') { const cg = R0.cg, Y = R0.Y, S = new Float32Array(n), q = new Float32Array(q0); for (let i = 0; i < n; i++) { S[i] = cg.a[i] > .3 ? -1 : .13 - Math.abs(cg.y[i] - (Y.cint - .3)); const e = topo[i] + .04; for (let k = 0; k < 3; k++) q[i * 3 + k] += N[i * 3 + k] * e; } const g = new THREE.BufferGeometry(); g.setAttribute('position', C.attr(q, 3)); g.setIndex(C.attr(D.tg_idx, 1)); g.setAttribute('normal', C.attr(C.normais(q, D.tg_idx), 3)); g.setAttribute('sdf', C.attr(S, 1)); g.setAttribute('skinIndex', C.attr(D.tg_si, 4)); g.setAttribute('skinWeight', C.attr(D.tg_sw, 4, true)); av.pecas.push(av.malha(completar(g), matTecido({ ...p, tec: 'couro' }, {}, 5)));
    let zf = -9, yf = 0; for (let i = 0; i < n; i++) if (S[i] > 0 && Math.abs(cg.x[i]) < .2 && q[i * 3 + 2] > zf) { zf = q[i * 3 + 2]; yf = q[i * 3 + 1]; } const sh = new THREE.Shape(); sh.moveTo(-.2, -.17); sh.lineTo(.2, -.17); sh.lineTo(.2, .17); sh.lineTo(-.2, .17); sh.lineTo(-.2, -.17); const h = new THREE.Path(); h.moveTo(-.13, -.1); h.lineTo(-.13, .1); h.lineTo(.13, .1); h.lineTo(.13, -.1); sh.holes.push(h); const b = new THREE.ExtrudeGeometry(sh, { depth: .03, bevelSize: .015, bevelThickness: .015, bevelSegments: 3 }); b.translate(0, yf, zf + .02); M(b, { color: '#d9a94a', ...ouro }, () => ({ Hips: .6, Spine: .4 })); }
  if (t === 'cachecol') { const jn = osso('Neck'), pts = []; for (let a = 0; a <= 80; a++) { const u = a / 80 * 6.28318 * 2, k = a / 80; pts.push(new THREE.Vector3(Math.sin(u) * (.78 + .06 * Math.sin(u * 3)), jn[1] + .12 + .2 * k - .2 * Math.max(0, Math.cos(u)) + .05 * Math.sin(u * 2.3), jn[2] + .12 + Math.cos(u) * (.78))); } const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, .27, 12); g.setAttribute('gT', g.attributes.position.clone()); pesar(g, J, () => ({ Spine2: .7, Neck: .3 })); av.pecas.push(av.malha(completar(g), matTecido({ ...p, tec: 'trico' }, {}, 6))); }
  if (t === 'bolsa') { const o = osso('LeftArm'), h = osso('Hips'), lx = o[0] + .1; const sh = new THREE.Shape(), w = 1.05, a = .78, r = .22; sh.moveTo(-w + r, -a); sh.lineTo(w - r, -a); sh.quadraticCurveTo(w, -a, w * .98, -a + r); sh.lineTo(w * .8, a - .1); sh.quadraticCurveTo(w * .78, a, w * .6, a); sh.lineTo(-w * .6, a); sh.quadraticCurveTo(-w * .78, a, -w * .8, a - .1); sh.lineTo(-w * .98, -a + r); sh.quadraticCurveTo(-w, -a, -w + r, -a); const g = new THREE.ExtrudeGeometry(sh, { depth: .3, bevelSize: .1, bevelThickness: .12, bevelSegments: 5, curveSegments: 10 }); let qx = 0; for (let i = 0; i < n; i++) if (R0.cg.a[i] < .2 && Math.abs(q0[i * 3 + 1] - h[1] + .1) < .7) qx = Math.max(qx, q0[i * 3] + topo[i]); const X = qx + .42, y = h[1] - .45, z = h[2] + .25; g.translate(0, 0, -.15); g.rotateY(Math.PI / 2 - .12); g.translate(X, y, z); const wt = () => ({ Hips: 1 }), co = { roughness: .38, clearcoat: .35 }; M(g, co, wt);
    M(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(X, y + .75, z + .62), new THREE.Vector3(X - .1, y + 2.6, z + .62), new THREE.Vector3(o[0] - .45, o[1] - .3, o[2] + .72), new THREE.Vector3(o[0] - .5, o[1] + .62, o[2] + .05), new THREE.Vector3(o[0] - .45, o[1] - .3, o[2] - .75), new THREE.Vector3(X - .1, y + 2.6, z - .7), new THREE.Vector3(X, y + .75, z - .62)]), 90, .045, 8), co, (x, yy) => { const k = ss(y + 1, o[1] - .4, yy); return { Spine2: k, Hips: 1 - k }; }); const b = new THREE.SphereGeometry(.09, 16, 12); b.translate(X + .29, y + .42, z); M(b, { color: '#d9a94a', ...ouro }, wt); }
}

// ---------- tecido
const TEC = { algodao: [.88, .35, 0], jeans: [.82, .15, 0], couro: [.36, .0, .45], trico: [.95, .6, 0], cetim: [.3, .7, .15], linho: [.92, .2, 0], brilho: [.28, .3, .4] };
const texFoto = {};
export function matTecido(p, f = {}, camada = 1) {
  const tec = p.tec || f.tec || 'algodao', [ro, sh, cc] = TEC[tec], m = new THREE.MeshPhysicalMaterial({ roughness: ro, sheen: sh, sheenRoughness: .5, clearcoat: cc, clearcoatRoughness: .35, side: THREE.DoubleSide, metalness: tec === 'brilho' ? .35 : 0, polygonOffset: true, polygonOffsetFactor: -camada * .5 });
  m.sheenColor.set(p.cor).lerp(new THREE.Color('#fff'), .4); m.alphaToCoverage = true;
  let foto = null; if (['foto', 'tecido'].includes(p.estampa) && p.foto) { foto = texFoto[p.foto] ??= new THREE.TextureLoader().load(p.foto); foto.colorSpace = THREE.SRGBColorSpace; foto.wrapS = foto.wrapT = p.estampa === 'tecido' ? THREE.MirroredRepeatWrapping : THREE.ClampToEdgeWrapping; foto.needsUpdate = !!foto.image; }
  const Y = R0.Y, u = { c1: { value: new THREE.Color(p.cor) }, c2: { value: new THREE.Color(p.cor2 || '#ffffff') }, c3: { value: new THREE.Color(p.cor3 || '#e8566f') }, est: { value: (!foto && ['foto', 'tecido'].includes(p.estampa)) ? 0 : Math.max(0, nEst.indexOf(p.estampa)) }, tc: { value: nTec.indexOf(tec) }, esca: { value: p.escala || 1 }, foto: { value: foto }, det: { value: f.det || 0 }, sola: { value: f.sola || 0 }, lap: { value: f.lapela ? 1 : 0 }, pun: { value: f.punho ? 1 : 0 }, marc: { value: new THREE.Vector4(Y.cint, Y.coxa, Y.busto, f.ch ?? -99) }, pe2: { value: new THREE.Vector2(f.zt || 0, f.Lp || 1) }, cad: { value: f.cad || 0 }, liso: { value: f.base ? 1 : 0 }, justo: { value: f.cai === 'justa' || f.perna === 0 ? .45 : 1 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float sdf,cob,gP;attribute vec3 gT;attribute vec4 gA;centroid varying float vS,vK;varying float vP;varying vec3 vT;varying vec4 vA;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=sdf;vK=cob;vT=gT;vA=gA;vP=gP;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform vec3 c1,c2,c3;uniform int est,tc,det,sola;uniform float esca,lap,pun,cad,liso,justo;uniform vec4 marc;uniform vec2 pe2;uniform sampler2D foto;centroid varying float vS,vK;varying float vP;varying vec3 vT;varying vec4 vA;${RUIDO}
      float lin(float d,float w){return 1.-smoothstep(w,w+fwidth(d)*1.2,abs(d));}
      float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      vec3 estampar(vec2 q,vec3 P3,out float br){br=0.;vec2 g=q/esca;vec3 c=c1;float a=max(fwidth(g.x),fwidth(g.y));
        if(est==1){float y=fract(g.y/.62);c=mix(c1,c2,smoothstep(.5-a,.5+a,y)*(1.-smoothstep(1.-2.*a,1.,y)));}
        else if(est==2){float x=abs(fract(g.x/.3)-.5)*.3;c=mix(c2,c1,smoothstep(.022,.022+a,x));}
        else if(est==3){vec2 k=fract(g/.95);float hx=step(.5,k.x),hy=step(.5,k.y),tw=step(.5,fract((q.x+q.y)*9.));c=mix(c1,c2,(hx+hy)*.5);float aa=a*1.3/.95;vec2 kx=1.-smoothstep(vec2(.035,.02),vec2(.035,.02)+aa,abs(k.x-vec2(.25,.75))),ky=1.-smoothstep(vec2(.035,.02),vec2(.035,.02)+aa,abs(k.y-vec2(.25,.75)));float lx=kx.x+kx.y,ly=ky.x+ky.y;c=mix(c,c3,clamp(max(lx,ly)*.75,0.,.75));c*=.97+.05*tw;}
        else if(est==4){vec2 k=g/.46;k.x+=step(1.,mod(k.y,2.))*.5;vec2 z=fract(k)-.5;c=mix(c2,c1,smoothstep(.25-a*2.,.25+a*2.,length(z)));}
        else if(est==5){for(int L=0;L<2;L++){float e=L==0?.85:.52;vec2 k=g/e+float(L)*7.3,id=floor(k),z=fract(k)-.5;vec2 o=vec2(h2(id),h2(id+3.7))-.5;z-=o*.42;float an=atan(z.y,z.x)+h2(id+9.)*6.28,r=length(z),pt=.19+.13*sqrt(abs(cos(an*2.5))),f=1.-smoothstep(pt-a*2.,pt+a*2.,r);vec3 fc=mix(c2,c3,step(.55,h2(id+1.3)));vec2 lz=z-vec2(.27,.2)*(h2(id+5.)>.5?1.:-1.);lz=mat2(.8,-.6,.6,.8)*lz;float fo=1.-smoothstep(.09,.09+a*2.,length(lz*vec2(1.,2.2)));c=mix(c,mix(vec3(.12,.36,.22),c1,.25),fo*.9);c=mix(c,fc*(.82+.35*smoothstep(0.,.25,r)),f);c=mix(c,vec3(1.,.78,.3),1.-smoothstep(.06,.06+a*2.,r));}}
        else if(est==6){float n=ruido(vec3(g*3.1,1.)),r=ruido(vec3(g*3.1+9.,4.));vec2 k=g/.42,id=floor(k),z=fract(k)-.5+(vec2(n,r)-.5)*.5;float r1=length(z*vec2(1.,1.15)),an=ruido(vec3(id*3.1+z*3.,2.));float an2=smoothstep(.2,.24,r1)*(1.-smoothstep(.34,.39,r1))*step(.36,an);c=mix(c1,c1*.72,1.-smoothstep(.2,.26,r1));c=mix(c,c2,an2);}
        else if(est==7){vec2 k=q-vec2(0.,marc.z-.2);float n=ruido(vec3(k*1.6,3.)),r=length(k)+n*.7,an=atan(k.y,k.x)+r*1.5;float w=.5+.5*sin(an*3.+r*3./esca+n*3.);c=mix(c1,c2,smoothstep(.25,.75,w));c=mix(c,c3,smoothstep(.55,.95,.5+.5*sin(r*4./esca+n*4.)));}
        else if(est==8){c=mix(c2,c1,smoothstep(marc.x-2.6*esca,marc.z+.4,q.y+.3*ruido(P3*1.5)));}
        else if(est==9){vec2 t=vec2(vT.x,vT.y-(marc.z-.35))/(1.75*esca)+.5;if(vT.z>.25&&vA.w<.3&&t.x>0.&&t.x<1.&&t.y>0.&&t.y<1.){vec4 f=texture2D(foto,t);vec2 b=smoothstep(vec2(0.),vec2(.03),t)*smoothstep(vec2(0.),vec2(.03),1.-t);c=mix(c1,f.rgb,f.a*b.x*b.y);}}
        else if(est==10){c=texture2D(foto,g/2.).rgb;}
        return c;}`)
      .replace('#include <map_fragment>', `
      if(vK>0.)discard;
      float al=clamp(vS/clamp(fwidth(vS),1e-4,.03)+.5,0.,1.);if(al<.02)discard;
      bool br=vA.w>.45;vec2 q=br?vec2(atan(vA.x,vA.z)*.5,vA.y):vec2(atan(vT.x,vT.z-.1)*1.55,vT.y);
      if(!br&&vP>.55&&sola==0)q=vec2(atan(abs(vT.x)-1.05,vT.z-.1)*.85+sign(vT.x)*3.,vT.y);
      if(sola>0)q=vT.xy*2.;
      vec3 P3=br?vec3(vA.x,vA.y,vA.z):vT;float bx;vec3 k=estampar(q,P3,bx);float som=1.;
      if(liso<.5){
      if(tc==1){float tw=sin((q.x*1.+q.y)*150.)*.5+.5;float ds=smoothstep(.4,.8,ruido(P3*vec3(1.1,.6,1.1)))*.06+.05*smoothstep(1.1,.2,abs(abs(vT.x)-1.1))*step(.3,vT.z);k*=.86+.2*tw*(1.-smoothstep(.002,.01,fwidth(q.x)))+.1*smoothstep(.02,.01,fwidth(q.x))*0.;k=mix(k,vec3(1.),ds+.05*ruido(vec3(q*14.,1.)));}
      if(tc==3){float v=abs(fract(q.x*7.+abs(fract(q.y*9.)-.5)*.5)-.5);som*=.82+.32*v*2.*.6+.1;}
      if(tc==5)k*=.94+.1*ruido(vec3(q.x*60.,q.y*4.,1.))+.05*ruido(vec3(q.x*4.,q.y*60.,2.));
      if(tc==6){float s=h2(floor(q*18.));k*=.6+s*1.1;}
      }
      // bainha pespontada
      if(liso<.5&&sola==0){som*=mix(.86,1.,smoothstep(.0,.03,vS));float pt=lin(vS-.105,.006)*step(.35,fract((q.x+q.y)*8.))*(br?1.:1.-step(marc.z+.8,vT.y));som*=1.-.28*pt*(tc==2||tc==3?0.:1.);
        if(pun>.5&&vS<.36){float rb=abs(fract((br?q.x:q.x)*9.)-.5)*2.;som*=.78+.22*smoothstep(.1,.5,rb);som*=1.-.3*lin(vS-.36,.012);}}
      vec3 mt=vec3(0.);bool fr=vT.z>.35;
      if((det==1||det==3)&&fr&&!br){float ax=abs(vT.x);if(det==1){som*=1.-.3*lin(vT.x-.13,.006);float yb=fract(vT.y/.62)-.5;float r=length(vec2(vT.x,yb*.62));if(r<.055){k=mix(vec3(.96,.93,.88),c2,.15);som=1.-.35*lin(r-.04,.004);if(length(vec2(ax-.014,yb*.62))<.007)som*=.4;}}}
      if(det==2&&!br){float y=vT.y-(marc.x-.15);float ax=abs(vT.x);vec3 ln=tc==1?vec3(.82,.55,.25):k*.7;float s=0.;
        s+=lin(y+.3,.007);if(vT.z>.2){s+=lin(ax-(1.02-sqrt(max(0.,.36-(y+.36)*(y+.36)*1.0))*.9),.007)*step(y,-.32)*step(-.95,y);s+=lin(vT.x-.13+max(0.,-y-1.15)*.6,.007)*step(-1.35,y)*step(y,-.3);som*=1.-.35*lin(vT.x,.008)*step(-1.7,y)*step(y,-.0);if(length(vec2(vT.x,y+.15))<.06){k=tc==1?vec3(.75,.55,.3):vec3(.3,.28,.27);som=1.1;s=0.;}}
        else{float px=abs(ax-.72);float b=max(px-.36,abs(y+1.05)-.42+px*.25);s+=lin(b,.008);s+=lin(y+.72,.006);}
        k=mix(k,ln,clamp(s,0.,1.)*.85*step(.3,fract((q.x+q.y)*8.)+.3));}
      if(det==4&&!br&&fr&&vP>.5)som*=1.;
      if(lap>.5&&fr&&!br){float yl=vT.y-(marc.z-.5);float bd=vS;float w=.42*smoothstep(-.02,.75,yl)*(1.-.0*yl);if(yl>0.&&bd<w){som*=1.06;}som*=1.-.55*lin(bd-w,.012)*step(0.02,yl);som*=1.-.4*lin(vT.y-(marc.z+.55)+.25*bd,.01)*step(bd,w)*step(0.02,yl);
        if(length(vec2(abs(vT.x)-.36,vT.y-marc.x-.02))<.06){k*=.35;}
        float bp=max(abs(abs(vT.x)-.95)-.38,abs(vT.y-marc.x+.75)-.055);som*=1.-.4*lin(bp,.01);}
      if(sola>0){float y=vT.y-marc.w,uu=(vT.z-pe2.x)/pe2.y;
        if(sola==1){if(y<.3){k=mix(vec3(.93,.91,.87),c2,.35);som=1.-.25*lin(y-.2,.01);}else{som*=1.-.35*lin(y-.33,.012);som*=1.-.2*lin(uu-.8+y*.12,.008);
          if(cad>.5&&uu>.36&&uu<.78&&abs(vT.x+.02)<.21){float l=fract(uu*15.);if(l<.42&&y>.42){k=vec3(.95);som=.8+.2*sin(l*7.5);}else som*=.8;}}}
        else if(y<.075){k=vec3(.09,.07,.07);}}
      if(!gl_FrontFacing)som*=.55;
      diffuseColor.rgb=k*som;diffuseColor.a=al;`)
      .replace('#include <normal_fragment_maps>', `
      if(liso<.5){float fol=sola>0?0.:1.;float hh=0.;vec3 w=P3;
        float nx=ruido(vec3(w.x*1.7+w.y*.9,w.y*1.3-w.x*.8,w.z*1.7));float n2=ruido(vec3(w.x*3.+w.y*2.,w.y*2.4,w.z*3.+5.));
        hh+=(abs(nx-.5)*.12+n2*.035)*fol*justo*(tc==2?1.2:tc==4?1.5:tc==3?.5:1.);
        if(tc==3){float v=abs(fract(q.x*7.+abs(fract(q.y*9.)-.5)*.5)-.5);hh+=v*.03;}
        if(tc==2)hh+=ruido(P3*22.)*.0035;if(tc==0||tc==5)hh+=ruido(P3*40.)*.0012;
        if(tc==6)hh+=h2(floor(q*18.))*.02;
        hh+=.014*smoothstep(0.,.1,vS);
        normal=relevo(normal,-vViewPosition,hh);}`);
  };
  return m;
}
