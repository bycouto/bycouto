// Corpo paramétrico: malha base + morphs -> posições, juntas, medidas e malhas com esqueleto.
// Unidade: decímetro (1 = 10 cm). Dados CC0 do MakeHuman/MPFB2, gerados por tools/bake.py.
import * as THREE from '../vendor/three.module.min.js';

const TIPO = { float32: Float32Array, uint16: Uint16Array, int16: Int16Array, uint8: Uint8Array, uint32: Uint32Array };
export const D = {};            // buffers por nome
export let meta;                // {n, bones, targets}
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

export async function carregar(progresso) {
  const r = await fetch('data/corpo.bin');
  if (!r.ok) throw new Error('corpo.bin: ' + r.status);
  const partes = [], total = 3010000; let lido = 0;
  for (const rd = r.body.getReader(); ;) {
    const { done, value } = await rd.read(); if (done) break;
    partes.push(value); lido += value.length; progresso?.(Math.min(1, lido / total));
  }
  let b = await new Blob(partes).arrayBuffer();
  const u = new Uint8Array(b, 0, 2);
  if (u[0] === 0x1f && u[1] === 0x8b) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const hl = new Uint32Array(b, 0, 1)[0];
  meta = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, hl)));
  for (const [k, [t, off, n]] of Object.entries(meta.bufs)) D[k] = new TIPO[t](b, 4 + hl + off, n);
  let a = 0; const ti = D.t_i;
  for (let i = 0; i < ti.length; i++) { a = (a + ti[i]) & 0xffff; ti[i] = a; }
}

function soma(P, nome, w) {
  const t = meta.targets[nome]; if (!t || !w) return;
  const [o, n, s] = t, I = D.t_i, d = D.t_d, L = I.length, k = w * s;
  for (let i = o; i < o + n; i++) { const v = I[i] * 3; P[v] += d[i] * k; P[v + 1] += d[i + L] * k; P[v + 2] += d[i + 2 * L] * k; }
}
const dois = (P, nome, x) => soma(P, nome + (x < 0 ? '-decr' : '-incr'), Math.abs(x || 0));

const LACO = {
  busto: [8439,8455,8462,8446,8478,8494,8557,8510,8526,8542,10720,10601,10603,10602,10612,10611,10610,10613,10604,10605,10606,3942,3941,3940,3950,3947,3948,3949,3938,3939,3937,4065,1870,1854,1838,1885,1822,1806,1774,1790,1783,1767,1799,8471,8439],
  cintura: [4121,10760,10757,10777,10776,10779,10780,10778,10781,10771,10773,10772,10775,10774,10814,10834,10816,10817,10818,10819,10820,10821,4181,4180,4179,4178,4177,4176,4175,4196,4173,4131,4132,4129,4130,4128,4138,4135,4137,4136,4133,4134,4108,4113,4118,4121],
  quadril: [4341,10968,10969,10971,10970,10967,10928,10927,10925,10926,10923,10924,10868,10875,10861,10862,4228,4227,4226,4242,4234,4294,4293,4296,4295,4297,4298,4342,4345,4346,4344,4343,4361,4341],
};
const MORPH = { busto: 'bust', cintura: 'waist', quadril: 'hips' };
const altura = P => { let a = -1e9, b = 1e9; for (let i = 1; i < 13380 * 3; i += 3) { a = Math.max(a, P[i]); b = Math.min(b, P[i]); } return a - b; };
function volta(P, L) { let s = 0; for (let i = 1; i < L.length; i++) { const a = L[i] * 3, b = L[i - 1] * 3; s += Math.hypot(P[a] - P[b], P[a + 1] - P[b + 1], P[a + 2] - P[b + 2]); } return s; }

export const DETALHES = ['shoulder','thigh','calf','arm','butt','belly','neckw','neckh','age','headfat','headw','headh','nosew','noseh','nosed','nosehump','nosetip','noseflare','nosepoint','mouthw','lipup','liplow','liph','smile','chinw','chinh','chinp','jaw','forehead','browang','browh','eyesize','eyedist','eyeang','eyeopen','epic','cheekbone','cheekvol'];

/** traço de personagem: cabeça um pouco maior, olhos maiores e vivos (estilo jogo de vida) */
function estilizar(P, k) {
  if (!k) return; const J = juntas(P), nk = J.find(j => j.n === 'Neck').h, ol = [];
  for (const o of [14598, 14670]) { const c = [0, 0, 0]; for (let i = o; i < o + 72; i++) for (let q = 0; q < 3; q++) c[q] += P[i * 3 + q] / 72; ol.push(c); }
  for (let i = 0; i < meta.n; i++) {
    const v = i * 3; for (const c of ol) { const dx = P[v] - c[0], dy = P[v + 1] - c[1], dz = P[v + 2] - c[2], d = Math.hypot(dx, dy * 1.15, dz * .8), w = d < .2 ? 1 : Math.max(0, 1 - ((d - .2) / .36)) ** 2 * (3 - 2 * Math.max(0, 1 - (d - .2) / .36)); if (w > 0) { const f = 1 + .12 * k * w; P[v] = c[0] + dx * f; P[v + 1] = c[1] + dy * (f + .05 * k * w); P[v + 2] = c[2] + dz * f; } }
    const w = cl((P[v + 1] - nk[1]) / .9), e = 1 + .075 * k * w * w * (3 - 2 * w); if (e > 1) { P[v] *= e; P[v + 1] = nk[1] + (P[v + 1] - nk[1]) * e; P[v + 2] = nk[2] + .25 + (P[v + 2] - nk[2] - .25) * e; }
  }
}

/** params -> { P: posições (N*3), medidas em cm } */
export function modelar(a) {
  const P = new Float32Array(D.base);
  const m = cl(a.masc ?? 0), f = 1 - m, me = cl(a.musc ?? .5) * 2, pe = cl(a.peso ?? .5) * 2;
  const w3 = x => [cl(1 - x), 1 - Math.abs(x - 1), cl(x - 1)];
  const M = w3(me), W = w3(pe), nm = ['min', 'ave', 'max'];
  const r = [a.af ?? 1, a.as ?? 1, a.eu ?? 1], rs = r[0] + r[1] + r[2] || 1;
  for (const [g, k] of [['f', f], ['m', m]]) if (k > 0) {
    ['af', 'as', 'ca'].forEach((n, i) => soma(P, `${n}_${g}`, k * (r[i] || (rs === 1 && !r[0] && !r[1] && !r[2] ? 1 / 3 : 0)) / rs));
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) soma(P, `${g}_${nm[i]}_${nm[j]}`, k * M[i] * W[j]);
    const h = cl(((a.altura ?? 165) - (g === 'f' ? 165 : 176)) / 32, -1, 1);
    soma(P, `${g}_h${h < 0 ? 'min' : 'max'}`, k * Math.abs(h));
    soma(P, `${g}_ideal`, k * (a.ideal ?? .6));
  }
  const cup = (a.seios ?? .5) * 2 - 1; soma(P, cup < 0 ? 'cupmin' : 'cupmax', Math.abs(cup) * f);
  if (a.rosto) soma(P, 'head-' + a.rosto, .7);
  for (const k of DETALHES) if (a[k]) dois(P, k, a[k]);
  soma(P, 'x_grin', a.sorriso ?? .35);
  estilizar(P, a.estilo ?? 1);
  // escala final para a altura pedida; depois ajusta as medidas informadas
  const esc = (a.altura ?? 165) / 10 / altura(P); for (let i = 0; i < P.length; i++) P[i] *= esc;
  for (let it = 0; it < 3; it++) for (const k in LACO) if (a[k]) {
    const alvo = a[k] / 10; let c = 0;
    for (let q = 0; q < 3; q++) {
      const v0 = volta(P, LACO[k]), dif = alvo - v0; if (Math.abs(dif) < .03) break;
      const s = dif < 0 ? -1 : 1, Q = new Float32Array(P); dois(Q, MORPH[k], .2 * s);
      const g = (volta(Q, LACO[k]) - v0) / .2; if (g * s <= 0) break;
      const passo = cl(dif / Math.abs(g), -1 - c, 1 - c); c += passo; dois(P, MORPH[k], passo);
    }
  }
  const med = { altura: Math.round(altura(P) * 10) }; for (const k in LACO) med[k] = Math.round(volta(P, LACO[k]) * 10);
  // pés no chão, centrado
  let y = 1e9; for (let i = 1; i < 13380 * 3; i += 3) y = Math.min(y, P[i]);
  for (let i = 1; i < P.length; i += 3) P[i] -= y;
  return { P, med };
}

/** remove UM morph temporário (piscar) para usar como morphTarget: devolve deltas por vértice base */
export function deltaMorph(nome) { const Q = new Float32Array(meta.n * 3); soma(Q, nome, 1); return Q; }

export function juntas(P) {
  const med = L => { const v = [0, 0, 0]; for (const i of L) for (let k = 0; k < 3; k++) v[k] += P[i * 3 + k] / L.length; return v; };
  return meta.bones.map(b => ({ n: b.n, p: b.p, h: med(b.h), t: med(b.t) }));
}
export function criarEsqueleto(J) {
  const bones = J.map(j => { const b = new THREE.Bone(); b.name = j.n; return b; });
  J.forEach((j, i) => { const p = j.p < 0 ? [0, 0, 0] : J[j.p].h; bones[i].position.set(j.h[0] - p[0], j.h[1] - p[1], j.h[2] - p[2]); if (j.p >= 0) bones[j.p].add(bones[i]); });
  bones[0].updateMatrixWorld(true);
  return new THREE.Skeleton(bones);
}

export function normais(P, idx, map) {   // normais suaves por vértice de posição (ignora costuras de UV)
  const n = new Float32Array(P.length), g = map ? i => map[i] * 3 : i => i * 3;
  for (let i = 0; i < idx.length; i += 3) {
    const a = g(idx[i]), b = g(idx[i + 1]), c = g(idx[i + 2]);
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const k of [a, b, c]) { n[k] += x; n[k + 1] += y; n[k + 2] += z; }
  }
  for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; }
  return n;
}
export const pegar = (A, src, k = 3) => { const o = new A.constructor(src.length * k); for (let i = 0; i < src.length; i++) for (let j = 0; j < k; j++) o[i * k + j] = A[src[i] * k + j]; return o; };
export const attr = (a, k, n) => new THREE.BufferAttribute(a, k, n);

export function geoCorpo(P) {
  const g = new THREE.BufferGeometry(), s = D.body_src, n = normais(P, D.body_idx, s);
  g.setAttribute('position', attr(pegar(P, s), 3)); g.setAttribute('normal', attr(pegar(n, s), 3));
  g.setAttribute('uv', attr(D.body_uv, 2)); g.setIndex(attr(D.body_idx, 1));
  g.setAttribute('skinIndex', attr(pegar(D.v_si, s, 4), 4)); g.setAttribute('skinWeight', attr(pegar(D.v_sw, s, 4), 4, true));
  g.setAttribute('lip', attr(pegar(D.lip, s, 1), 1, true));
  g.morphAttributes.position = [attr(pegar(deltaMorph('x_blink'), s), 3)]; g.morphTargetsRelative = true;
  return g;
}
/** acessório/cabelo preso à malha: posição = combinação de 3 vértices + deslocamento */
export function posProxy(nome, P, esc = 1) {
  const R = D[nome + '_ref'], w = D[nome + '_w'], o = D[nome + '_off'], n = R.length / 3, q = new Float32Array(R.length);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++)
    q[i * 3 + k] = w[i * 3] * P[R[i * 3] * 3 + k] + w[i * 3 + 1] * P[R[i * 3 + 1] * 3 + k] + w[i * 3 + 2] * P[R[i * 3 + 2] * 3 + k] + o[i * 3 + k] * esc;
  return q;
}
export function geoProxy(nome, P, piscar) {
  const g = new THREE.BufferGeometry(), s = D[nome + '_src'], q = posProxy(nome, P), n = normais(q, D[nome + '_idx'], s);
  g.setAttribute('position', attr(pegar(q, s), 3)); g.setAttribute('normal', attr(pegar(n, s), 3));
  g.setAttribute('uv', attr(D[nome + '_uv'], 2)); g.setIndex(attr(D[nome + '_idx'], 1));
  g.setAttribute('skinIndex', attr(pegar(D[nome + '_si'], s, 4), 4)); g.setAttribute('skinWeight', attr(pegar(D[nome + '_sw'], s, 4), 4, true));
  if (piscar) { g.morphAttributes.position = [attr(pegar(posProxy(nome, deltaMorph('x_blink'), 0), s), 3)]; g.morphTargetsRelative = true; }
  return g;
}
