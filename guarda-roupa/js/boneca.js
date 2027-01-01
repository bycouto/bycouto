// Boneca de papel ilustrada em SVG. Centro em x=0; y de 0 (topo) a 1300 (pés).
const f1 = n => Math.round(n * 10) / 10, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
export const TINTA = '#3a1f2b';
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
/** mistura duas cores #rrggbb */
export const mescla = (a, b, t) => { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(mix(v, y[i], t)).toString(16).padStart(2, '0')).join(''); };
export const escura = (c, t = .25) => mescla(c, '#2a0f1e', t), clara = (c, t = .3) => mescla(c, '#ffffff', t);
/** interpolação suave (pchip) de uma tabela [[y, x], ...] */
export function curva(T) {
  const n = T.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((T[i + 1][1] - T[i][1]) / (T[i + 1][0] - T[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return y => { if (y <= T[0][0]) return T[0][1]; if (y >= T[n - 1][0]) return T[n - 1][1]; let i = 0; while (y > T[i + 1][0]) i++; const h = T[i + 1][0] - T[i][0], t = (y - T[i][0]) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * T[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * T[i + 1][1] + (t3 - t2) * h * m[i + 1]; };
}
/** curva de Catmull-Rom; ini 'M' ou 'L' */
export function fio(P, ini = 'M') {
  let s = `${ini}${f1(P[0][0])},${f1(P[0][1])}`;
  for (let i = 0; i < P.length - 1; i++) { const a = P[i - 1] || P[i], b = P[i], c = P[i + 1], d = P[i + 2] || c; s += `C${f1(b[0] + (c[0] - a[0]) / 6)},${f1(b[1] + (c[1] - a[1]) / 6)} ${f1(c[0] - (d[0] - b[0]) / 6)},${f1(c[1] - (d[1] - b[1]) / 6)} ${f1(c[0])},${f1(c[1])}`; }
  return s;
}
export const esp = P => P.map(([x, y]) => [-x, y]).reverse();
/** contorno simétrico a partir da metade direita (de cima para baixo) */
export const par = (...partes) => { const ida = partes.map((p, i) => fio(p, i ? 'L' : 'M')).join(''), volta = [...partes].reverse().map(p => fio(esp(p), 'L')).join(''); return ida + volta + 'Z'; };
export const faixa = (f, a, b, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const y = a + (b - a) * i / n; return [f(y), y]; });
export const sorte = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

// ---------- corpo
export const POSES = { natural: { nome: 'Natural' }, quadril: { nome: 'Mão na cintura' }, aceno: { nome: 'Tchauzinho' }, diva: { nome: 'Diva' } };
export function corpo(a, pose = 'natural') {
  const ps = ((a.peso ?? .42) - .42) * .55, rel = (k, r) => a[k] ? cl((a[k] - r) / r, -.25, .75) : ps, M = a.masc || 0;
  const b = rel('busto', 86), c = rel('cintura', 68), q = rel('quadril', 95), g = cl((c + q) / 2, -.2, .7);
  const sh = 80 + 20 * M + 18 * cl(b + .1, 0, .6), bu = (66 + 5 * ((a.seios ?? .5) - .5) * 4 * (1 - M)) * (1 + b * .62) + 4 * M, ci = 45 * (1 + c * .95) + 15 * M, hi = 82 * (1 + q * .62) - 12 * M, esq = 1 + g * .55 + .1 * M;
  const t = curva([[372, 20 + 6 * M + 10 * g], [436, sh - 14], [482, bu], [532, mix(bu, ci, .62)], [588, ci], [640, mix(ci, hi, .62)], [706, hi], [760, hi + 1]]);
  const fora = curva([[706, hi], [760, hi + 1], [850, mix(hi, 64, .5) + 2], [948, 39 + 20 * esq], [1025, 39 + 23 * esq], [1168, 33 + 10 * esq ** .5]]);
  const den = curva([[742, 2], [850, 9], [948, Math.max(3, 39 - 19 * esq)], [1015, Math.max(3, 37 - 20 * esq)], [1168, 33 - 10 * esq ** .5]]);
  const E = [sh - 13, 414], B = {
    natural: [[sh + 18, 560], [sh + 40, 688]], quadril: [[sh + 84, 548], [Math.max(hi, ci + 26) + 12, 634]], aceno: [[sh + 66, 528], [sh + 76, 396]],
  }, l = { natural: ['natural', 'natural'], quadril: ['natural', 'quadril'], aceno: ['quadril', 'aceno'], diva: ['quadril', 'quadril'] }[pose] || ['natural', 'natural'];
  const braco = (tipo, s) => {
    const [co, pu] = B[tipo], P = [], n = 24, w = curva([[0, 20 * esq + 2 * M], [.25, 18 * esq + 3 * M], [.5, 13.5 * esq + M], [.66, 14 * esq + M], [1, 8.5 * esq ** .6 + M]]);
    for (let i = 0; i <= n; i++) { const u = i / n, k = .8, v = u < .5 ? [mix(E[0], co[0], u * 2), mix(E[1], co[1], u * 2)] : [mix(co[0], pu[0], u * 2 - 1), mix(co[1], pu[1], u * 2 - 1)]; P.push(v); }
    for (let r = 0; r < 3; r++) for (let i = 1; i < n; i++) P[i] = [(P[i - 1][0] + P[i][0] * 2 + P[i + 1][0]) / 4, (P[i - 1][1] + P[i][1] * 2 + P[i + 1][1]) / 4];
    /** lado do braço: de, até (0..1), folga */
    const tira = (de, ate, fol = () => 0, fim = '') => { const A = [], C = []; for (let i = 0; i <= 16; i++) { const u = mix(de, ate, i / 16), j = Math.min(n - 1, Math.floor(u * n)), h = u * n - j, x = mix(P[j][0], P[j + 1][0], h), y = mix(P[j][1], P[j + 1][1], h), dx = P[j + 1][0] - P[j][0], dy = P[j + 1][1] - P[j][1], L = Math.hypot(dx, dy), e = w(u) + fol(u); A.push([(x + dy / L * e) * s, y - dx / L * e]); C.push([(x - dy / L * e) * s, y + dx / L * e]); } if (fim) { const e = w(0) + fol(0); return fio(C.reverse()) + `A${f1(e)},${f1(e)} 0 0 ${s > 0 ? 1 : 0} ${f1(A[0][0])},${f1(A[0][1])}` + fio(A, 'L'); } return fio(A) + fio(C.reverse(), 'L') + 'Z'; };
    const fimA = P[n - 2], ang = Math.atan2(pu[1] - fimA[1], pu[0] - fimA[0]) * 180 / Math.PI - 90; return { tira, s, pu, ang: tipo === 'quadril' ? 38 : ang, tipo, P, w };
  };
  return { t, fora, den, sh, bu, ci, hi, esq, M, g, bracos: [braco(l[0], -1), braco(l[1], 1)], altura: cl((a.altura || 165) / 165, .88, 1.1) };
}
const tr = (d, x = '') => `<path d="${d}" ${x}/>`, SV = { linha: `fill="none" stroke="${TINTA}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"` };

function mao(B, pele, unha) {
  const dedos = [[-8, -6, 58], [-3, -1, 65], [3, 4, 62], [8, 9, 53]].map(([a, b, h]) => [`M${a},24Q${a + (b - a) * 1.6},${h * .62} ${b},${h}`, b, h]), pol = 'M-8,12Q-17,22 -17,38', palma = 'M-8.5,-2L-10,10C-13,18 -12,26 -11,32L11,32C13,24 11,12 8.5,-6Z';
  return `<g transform="translate(${f1(B.pu[0] * B.s)},${f1(B.pu[1])}) scale(${B.s},1) rotate(${f1(B.ang)})"><g stroke="${TINTA}" fill="none" stroke-linecap="round" stroke-width="10.6">${tr(pol)}${dedos.map(d => tr(d[0])).join('')}</g>${tr(palma, `fill="${pele}" stroke="${TINTA}" stroke-width="4.6"`)}<g stroke="${pele}" fill="none" stroke-linecap="round" stroke-width="6.4">${tr(pol)}${dedos.map(d => tr(d[0])).join('')}</g>${tr(palma, `fill="${pele}"`)}<path d="M-5,34L-5,44M0,34L0,48M5.5,34L5.5,46" stroke="${escura(pele, .35)}" stroke-width="1.2" fill="none"/>${dedos.map(d => `<ellipse cx="${d[1]}" cy="${d[2] + 2}" rx="2.8" ry="6.5" fill="${unha}" stroke="${TINTA}" stroke-width=".9"/>`).join('')}<ellipse cx="-17" cy="40" rx="2.7" ry="6" fill="${unha}" stroke="${TINTA}" stroke-width=".9"/></g>`;
}
export const PE = s => { const X = x => f1(x * s); return `M${X(23)},1160C${X(20)},1185 ${X(10)},1210 ${X(11)},1236C${X(12)},1252 ${X(24)},1258 ${X(36)},1256C${X(50)},1253 ${X(55)},1242 ${X(52)},1228C${X(48)},1206 ${X(44)},1185 ${X(43)},1160Z`; };
export function desenhaCorpo(C, a, u, { bracoFrente, calcada, longa } = {}) {
  const p = a.pele, som = escura(mescla(p, '#d8405a', .25), .16), luz = clara(p, .32), L = `fill="url(#${u}pe)" stroke="${TINTA}" stroke-width="2.6" stroke-linejoin="round"`;
  if (bracoFrente) return C.bracos.map(B => (B.tipo === 'natural' || longa ? '' : tr(B.tira(.5, 1), `fill="${p}" stroke="${TINTA}" stroke-width="2.6"`) + tr(B.tira(.44, .99, () => -1.3), `fill="${p}"`)) + mao(B, p, a.batom) + tr(B.tira(.965, 1, () => -1.3), `fill="${p}"`)).join('');
  const ate = calcada === 'alta' ? 1040 : 1168, perna = s =>   // bota alta: a canela fica toda dentro do cano
    { const E = faixa(C.fora, 700, ate, 14), D = faixa(C.den, 742, ate, 14), m = P => P.map(([x, y]) => [x * s, y]); return fio(m(E)) + fio(m(D).reverse(), 'L') + 'Z'; };
  const bk = [[11 + C.M * 5, 330], [13 + C.M * 7, 362], [30 + C.M * 6, 386], [C.sh - 22, 398], [C.sh - 2, 412]], tor = par(bk, [[C.sh - 2, 412], [C.sh - 10, 430]], faixa(C.t, 440, 758, 16), [[30, 764], [2, 748]]);
  const braco = C.bracos.map(B => tr(B.tira(.0, 1, undefined, 1), L)).join('');
  return `${braco}${[-1, 1].map(s => (calcada ? '<g display="none">' : '<g>') + tr(PE(s), L) + [0, 1, 2, 3].map(i => `<path d="M${s * (20 + i * 8)},1246l0,7" stroke="${som}" stroke-width="1.5"/>`).join('') + [0, 1, 2, 3, 4].map(i => `<ellipse cx="${s * (17 + i * 7.6)}" cy="${1251 - i * i * .5}" rx="${i ? 2.3 : 3.4}" ry="3" fill="${a.batom}"/>`).join('') + '</g>' + tr(perna(s), L) + `${calcada === 'alta' ? '' : calcada ? `<path d="M${s * 23.3},1164L${s * 24.5},1226L${s * 42},1226L${s * 42.8},1164" fill="${p}" stroke="${TINTA}" stroke-width="2.6"/><path d="M${s * 24.8},1150L${s * 24.8},1172L${s * 41.3},1172L${s * 41.3},1150Z" fill="${p}"/>` : `<path d="M${s * 24.5},1150C${s * 21},1180 ${s * 13},1200 ${s * 12},1222L${s * 50},1222C${s * 46},1200 ${s * 42.5},1180 ${s * 41.5},1150Z" fill="${p}"/>`}<path d="M${s * (38 - 13)},944q${s * 13},9 ${s * 27},-1M${s * (38 - 9)},962q${s * 9},5 ${s * 18},0" stroke="${som}" stroke-width="2" fill="none" stroke-linecap="round"/>`).join('')}${tr(tor, L)}
  ${[-1, 1].map(s => `<ellipse cx="${s * (C.sh - 13)}" cy="424" rx="11" ry="18" fill="${p}"/>`).join('')}
  <path d="M-14,352C-10,376 10,376 14,352L15,338L-15,338Z" fill="${som}" opacity=".55"/>
  <path d="M-58,402C-38,396 -20,402 -8,410M58,402C38,396 20,402 8,410" stroke="${som}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  <path d="M0,652v9" stroke="${som}" stroke-width="3.4" stroke-linecap="round"/><path d="M-${f1(C.sh - 30)},408q12,-5 26,-4M${f1(C.sh - 30)},408q-12,-5 -26,-4" stroke="${luz}" stroke-width="5" opacity=".6" fill="none" stroke-linecap="round"/>`;
}
/** roupa de base: top e shorts, sempre presentes */
export function base(C, cor = '#f7a8c4', { cobreTop, cobreBaixo } = {}) {
  const e = `fill="${cor}" stroke="${TINTA}" stroke-width="2.4" stroke-linejoin="round"`;
  const s = par([[C.sh - 34, 404], [C.sh - 28, 436]], [[C.sh - 15, 452], ...faixa(y => C.t(y) + 1, 468, 560, 6)], [[20, 564], [0, 565]]).replace('M', 'M'), top = fio([[-(C.sh - 42), 403], [-(C.sh - 52), 440], [0, 462], [C.sh - 52, 440], [C.sh - 42, 403]]);
  const d = `${top}L${C.sh - 30},403` + fio([[C.sh - 30, 403], [C.sh - 26, 436], [C.t(462) + 1, 462]], 'L') + fio(faixa(y => C.t(y) + 1, 470, 560, 6), 'L') + `L${-C.t(560) - 1},560` + fio(esp(faixa(y => C.t(y) + 1, 470, 560, 6)), 'L') + fio([[-(C.t(462) + 1), 462], [-(C.sh - 26), 436], [-(C.sh - 30), 403]], 'L') + 'Z';
  const sh = fio(faixa(y => C.t(y) + 1, 660, 706, 4)) + fio(faixa(y => C.fora(y) + 2, 716, 794, 5), 'L') + `L${C.den(794) - 2},798L2,752L${-C.den(794) + 2},798` + fio(esp(faixa(y => C.fora(y) + 2, 716, 794, 5)), 'L') + fio(esp(faixa(y => C.t(y) + 1, 660, 706, 4)), 'L') + 'Z';
  const fx = faixa(y => C.t(y) - 11, 506, 556, 5), db = fio([[-C.t(506) + 11, 506], [0, 502], [C.t(506) - 11, 506]]) + fio(fx, 'L') + fio(esp(fx), 'L') + 'Z';
  return (cobreTop ? tr(db, `fill="${cobreTop}"`) : tr(d, e)) + tr(sh, cobreBaixo ? `fill="${cobreBaixo}"` : e) + (cobreBaixo ? '' : `<path d="M${-C.t(672)},672Q0,682 ${C.t(672)},672" stroke="${escura(cor, .3)}" stroke-width="1.6" fill="none"/>`);
}

// ---------- rosto
export function rosto(a, u) {
  const p = a.pele, M = a.masc || 0, som = escura(mescla(p, '#d8405a', .3), .2), k = v => a[v] || 0;
  const F = { round: [6, 8, 6], square: [2, 14, 12], rectangular: [-4, 10, 8], triangular: [-4, 12, 8], invertedtriangular: [3, -4, -3], diamond: [6, -5, -2], oval: [-2, 0, 0] }[a.rosto] || [0, 0, 0];
  const lg = 100 + F[0] + k('headw') * 8 + k('headfat') * 7 + k('cheekbone') * 3, mand = 78 + F[1] + k('jaw') * 10 + k('headfat') * 8 + 9 * M, qx = 24 + F[2] + k('chinw') * 9 + 9 * M, qy = 336 + k('chinh') * 7 + k('headh') * 6 + 4 * M;
  const d = par([[0, 74], [62, 88], [lg - 6, 146], [lg, 205], [mix(lg, mand, .55), 254], [mand, 276], [mix(mand, qx, .5), 307], [qx, qy - 7], [0, qy]]);
  const ol = 47 + k('eyedist') * 6, oy = 218, es = 1.12 + k('eyesize') * .14 - .1 * M, ab = 1 + k('eyeopen') * .2 - .08 * M, an = -5 - k('eyeang') * 9 + 3 * M, iris = a.olhos || '#5a3018', cil = '#24101a';
  const br = 'M-29,9C-21,-11 3,-24 34,-9C31,11 13,21 -6,19C-17,18 -24,14 -29,9Z', B = a.sobrancelha || 8, esB = { 1: 1.35, 6: .6, 8: 1, 9: 1.5, 12: 1.2 }[B] * (1 + .35 * M), sb = fio([[-27, 0], [-6, -8], [16, -11 - k('browang') * 2], [42, 4]]) + fio([[42, 4], [15, -11 - k('browang') * 2 + 5 * esB], [-6, -8 + 7 * esB], [-28, 1 + 6 * esB]], 'L') + 'Z';
  const fS = cl((a.fSombra ?? 0) * .9 + .0), olho = s => `<g transform="translate(${s * ol},${oy}) scale(${s * es},${es}) rotate(${an}) scale(1,${ab})">
   <path d="M-32,6C-27,-26 8,-43 50,-26C46,-16 40,-12 34,-9C8,-26 -18,-14 -32,6Z" fill="${a.sombra || '#b05a80'}" opacity="${f1(.18 + fS * .8)}"/>
   <path d="M-25,-8C-12,-29 14,-36 38,-22" stroke="${som}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
   <path d="${br}" fill="#fffafa"/><g clip-path="url(#${u}ol)"><circle cx="1" cy="-3" r="19" fill="${escura(iris, .55)}"/><circle cx="1" cy="-3" r="17" fill="url(#${u}ir)"/><circle cx="1" cy="-3" r="8.4" fill="#1a0a10"/><path d="M-36,-32H44V-4C12,-18 -14,-10 -30,13Z" fill="#2a0f1e" opacity=".26"/><circle cx="${s * 7 + 1}" cy="-10" r="5.2" fill="#fff"/><circle cx="${-s * 7 + 1}" cy="7" r="2.6" fill="#fff" opacity=".85"/></g>
   <path d="M-32,11C-23,-14 3,-31 ${M > .5 ? '37,-12L34,-7' : '37,-14C44,-16 50,-20 56,-27C53,-13 45,-5 34,-5'}C8,-20 -14,-10 -32,11Z" fill="${cil}"/>
   ${M > .5 ? '' : `<path d="M46,-13C52,-17 58,-24 61,-33C55,-26 46,-22 40,-19ZM39,-17C45,-22 50,-29 52,-38C45,-31 39,-26 33,-22ZM31,-20C36,-26 40,-32 41,-40C35,-33 30,-29 25,-25ZM22,-23C26,-28 29,-33 29,-39C25,-34 21,-31 17,-27ZZ" fill="${cil}"/>`}
   <path d="M35,-6C30,11 12,22 -10,18" stroke="${cil}" stroke-width="2.2" fill="none" stroke-linecap="round"/></g>
   <g transform="translate(${s * (ol + 1)},${oy - 50 - k('browh') * 6 + 8 * M}) scale(${s},1) rotate(${1 + k('browang') * 2 - 3 * M})"><path d="${sb}" fill="${mescla(a.corCabelo, '#3a2018', .35)}"/></g>`;
  const bo = a.batom || '#c8526a', forca = a.fBatom ?? .8, cor = mescla(mescla(p, '#c8526a', .42), bo, cl(forca * 1.3)), bw = 34 + k('mouthw') * 6, lu = 13 + k('lipup') * 3.5 - 3.5 * M, ll = 17 + k('liplow') * 4 - 3 * M, sr = 3.5 + (k('sorriso') * 1.1 + k('smile')) * 4.5, by = 291;
  const sup = `M${-bw},${by - sr}C${-bw * .6},${by - lu * .7} ${-bw * .32},${by - lu - 2} ${-7},${by - lu}Q0,${by - lu + 5} 7,${by - lu}C${bw * .32},${by - lu - 2} ${bw * .6},${by - lu * .7} ${bw},${by - sr}C${bw * .5},${by + 2} ${bw * .2},${by} 0,${by + 3}C${-bw * .2},${by} ${-bw * .5},${by + 2} ${-bw},${by - sr}Z`, inf = `M${-bw},${by - sr}C${-bw * .5},${by + 2} ${-bw * .2},${by} 0,${by + 3}C${bw * .2},${by} ${bw * .5},${by + 2} ${bw},${by - sr}C${bw * .66},${by + ll * .95} ${bw * .3},${by + ll + 2} 0,${by + ll + 2}C${-bw * .3},${by + ll + 2} ${-bw * .66},${by + ll * .95} ${-bw},${by - sr}Z`;
  const nw = 1 + k('nosew') * .35 + .2 * M, ny = 262 + k('noseh') * 5, as = cl(1 - (a.fBlush ?? .5), 0, 1);
  return `<defs><clipPath id="${u}ol"><path d="${br}"/></clipPath><radialGradient id="${u}ir" cx=".5" cy=".72" r=".62"><stop offset="0" stop-color="${clara(mescla(iris, '#ffb060', .25), .45)}"/><stop offset=".55" stop-color="${clara(iris, .12)}"/><stop offset="1" stop-color="${escura(iris, .4)}"/></radialGradient><radialGradient id="${u}bl"><stop offset="0" stop-color="${mescla(p, '#ff3f74', .62)}"/><stop offset="1" stop-color="${mescla(p, '#ff3f74', .62)}" stop-opacity="0"/></radialGradient></defs>
  ${[-1, 1].map(s => `<path d="M${s * (lg - 6)},196C${s * (lg + 14)},186 ${s * (lg + 17)},208 ${s * (lg + 10)},226C${s * (lg + 5)},240 ${s * (lg - 6)},244 ${s * (lg - 10)},236Z" fill="${p}" stroke="${TINTA}" stroke-width="2.4"/><path d="M${s * (lg + 3)},205q${s * 6},8 ${s * 0},20" stroke="${som}" stroke-width="2" fill="none"/>`).join('')}
  <g data-alvo="pele">${tr(d, `fill="url(#${u}ro)" stroke="${TINTA}" stroke-width="2.8"`)}</g>
  ${[-1, 1].map(s => `<ellipse cx="${s * 66}" cy="258" rx="30" ry="19" fill="url(#${u}bl)" opacity="${f1(.15 + (a.fBlush ?? .5) * .75)}"/>`).join('')}
  ${olho(-1)}${olho(1)}
  <path d="M${-4 * nw},232C${-5 * nw},244 ${-7 * nw},250 ${-10 * nw},${ny - 5}" stroke="${som}" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".5"/>
  <path d="M${-10 * nw},${ny}q${4 * nw},-4 ${6.5 * nw},2M${10 * nw},${ny}q${-4 * nw},-4 ${-6.5 * nw},2" stroke="${escura(som, .3)}" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M-3,${ny + 5}q3,2.4 6,0" stroke="${som}" stroke-width="1.8" fill="none" stroke-linecap="round"/><ellipse cx="0" cy="${ny - 9}" rx="4" ry="5.5" fill="#fff" opacity=".42"/>
  <g data-alvo="batom"><path d="${sup}" fill="${escura(cor, .16)}" stroke="${escura(cor, .5)}" stroke-width="1.6" stroke-linejoin="round"/><path d="${inf}" fill="${cor}" stroke="${escura(cor, .5)}" stroke-width="1.6" stroke-linejoin="round"/><path d="M${-bw},${by - sr}C${-bw * .5},${by + 2} ${-bw * .2},${by} 0,${by + 3}C${bw * .2},${by} ${bw * .5},${by + 2} ${bw},${by - sr}" stroke="${escura(cor, .7)}" stroke-width="2.3" fill="none" stroke-linecap="round"/>${M > .5 ? '' : `<path d="M-14,${by + 8}q12,4.5 24,.5" stroke="#fff" stroke-width="4" opacity=".7" fill="none" stroke-linecap="round"/><path d="M-9,${by - lu + 5}q3,-2 6,0" stroke="#fff" stroke-width="2.2" opacity=".6" fill="none" stroke-linecap="round"/>`}</g>
  <path d="M-9,${by + ll + 9}q9,4 18,0" stroke="${som}" stroke-width="2" fill="none" stroke-linecap="round" opacity=".55"/>`;
}

// ---------- cabelo
export const CABELOS = { liso: 'Liso longo', ondalonga: 'Ondulado longo', cacholongo: 'Cacheado longo', cachomedio: 'Cacheado médio', cachocurto: 'Cacheado curto', afro: 'Black power', ondamedia: 'Ondulado médio', franja: 'Liso com franja', bob: 'Chanel', coques: 'Dois coques', rabo: 'Rabo alto', trancas: 'Duas tranças', curto: 'Curtinho', raspado: 'Raspado', careca: 'Careca' };
const ANTIGO = { long01: 'liso', bob01: 'bob', bob02: 'bob', ponytail01: 'rabo', braid01: 'trancas', afro01: 'afro', short01: 'curto', short02: 'curto', short03: 'curto', short04: 'raspado' };
export const qualCabelo = k => CABELOS[k] ? k : ANTIGO[k] || 'ondalonga';
/** mecha: preenche entre duas curvas e risca fios no meio */
function mecha(A, B, c, { n = 9, s = 7, borda = 1, tip = c.po } = {}) {
  const R = sorte(s), m = t => A.map((p, i) => [mix(p[0], B[i][0], t), mix(p[1], B[i][1], t)]), y0 = Math.min(...A.map(p => p[1])), y1 = Math.max(...A.map(p => p[1]), ...B.map(p => p[1])), id = `${c.u}m${c.k = (c.k || 0) + 1}`, d = fio(A) + fio([...B].reverse(), 'L') + 'Z'; let f = '';
  for (let i = 1; i < n; i++) { const t = (i + (R() - .5) * .7) / n, l = R() > .5; f += `<path d="${fio(m(t))}" stroke="${l ? c.lu : c.es}" stroke-width="${f1(1.2 + R() * 2.4)}" opacity="${f1(.35 + R() * .4)}"/>`; }
  return `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="${y0}" x2="0" y2="${y1}"><stop offset="0" stop-color="${c.co}"/><stop offset=".45" stop-color="${c.co}"/><stop offset="1" stop-color="${tip}"/></linearGradient><clipPath id="${id}c"><path d="${d}"/></clipPath></defs><path d="${d}" fill="url(#${id})" ${borda ? `stroke="${TINTA}" stroke-width="2.6" stroke-linejoin="round"` : ''}/><g clip-path="url(#${id}c)" fill="none" stroke-linecap="round">${f}</g>`;
}
const dupla = f => f(1) + f(-1), X = (s, P) => P.map(([x, y]) => [x * s, y]);
/** cachos: bolinhas com espiral ao longo de um contorno */
function cachos(P, c, R, r0, r1) { const pts = P.map(([x, y]) => { const r = mix(r0, r1, R()); return [x, y, r, R()]; }); return pts.map(([x, y, r]) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="none" stroke="${TINTA}" stroke-width="5"/>`).join('') + pts.map(([x, y, r, z]) => { const k = mescla(c.co, c.po, cl((y - 150) / 330)); return `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${z > .5 ? k : escura(k, .1)}"/>`; }).join('') + pts.map(([x, y, r, z]) => `<path d="M${f1(x - r * .62)},${f1(y + r * .1)}a${f1(r * .62)},${f1(r * .6)} 0 1 1 ${f1(r * 1.1)},${f1(r * .35)}a${f1(r * .36)},${f1(r * .36)} 0 1 1 ${f1(-r * .62)},${f1(-r * .3)}" fill="none" stroke="${z > .45 ? c.lu : c.es}" stroke-width="${f1(1.6 + z * 1.6)}" opacity=".5" stroke-linecap="round" transform="rotate(${f1(z * 360)} ${f1(x)} ${f1(y)})"/>`).join(''); }
export function cabelo(a, u) {
  const t = qualCabelo(a.cabelo), co = a.corCabelo || '#2e1a12', c = { u, co, po: a.pontas || co, lu: clara(mescla(co, '#e07a3a', .3), .14), es: escura(co, .5) }, R = sorte(11); let tras = '', frente = '', capa = '';
  // capa da cabeça repartida no meio, emoldurando a testa
  const repartido = (desce = 210, abre = 104, vol = 0) => dupla(s => mecha(X(s, [[1, 50 - vol], [66, 52 - vol], [112 + vol, 112], [118 + vol, 170], [abre + 12 + vol, desce]]), X(s, [[1, 104], [36, 112], [72, 138], [93, 176], [abre - 12, desce]]), c, { n: 11, s: s + 5 })) + `<path d="M0,52V104" stroke="${c.es}" stroke-width="2"/>`;
  const inteiro = (fora, dentro, n = 14) => dupla(s => mecha(X(s, [[1, 50], [66, 52], [113, 112], ...fora]), X(s, [[1, 104], [36, 112], [72, 138], ...dentro]), c, { n, s: 30 + s })) + `<path d="M0,52V104" stroke="${c.es}" stroke-width="2"/>`;
  const brilho = `<path d="M-84,106C-70,84 -46,72 -22,70M84,106C70,84 46,72 22,70" stroke="${c.lu}" stroke-width="9" opacity=".55" fill="none" stroke-linecap="round"/>`;
  if (t === 'liso' || t === 'franja') {
    const fim = 640; tras = mecha([[-60, 60], [-122, 130], [-134, 260], [-132, 420], [-120, fim - 40], [-96, fim]], [[60, 60], [122, 130], [134, 260], [132, 420], [120, fim - 40], [96, fim]], c, { n: 26 });
    if (t === 'franja') frente = dupla(s => mecha(X(s, [[104, 150], [122, 220], [128, 330], [124, 440], [104, 560]]), X(s, [[92, 168], [98, 240], [86, 340], [74, 440], [84, 540]]), c, { n: 9, s: 30 + s }));
    capa = t === 'liso' ? inteiro([[124, 200], [130, 330], [126, 450], [100, 580]], [[95, 190], [96, 300], [78, 420], [82, 560]]) + brilho : dupla(s => mecha(X(s, [[1, 48], [70, 52], [116, 116], [124, 180], [118, 240]]), X(s, [[1, 70], [50, 86], [86, 130], [96, 180], [100, 236]]), c, { n: 8, s: 3 + s })) + mecha([[-100, 176], [-92, 112], [-40, 66], [0, 60], [40, 66], [92, 112], [100, 176]], [[-98, 184], [-66, 184], [-32, 188], [0, 190], [32, 188], [66, 184], [98, 184]], c, { n: 2, borda: 1 }) + Array.from({ length: 21 }, (_, i) => { const x = -88 + i * 8.8; return `<path d="M${f1(x * .45)},74Q${f1(x * .95)},120 ${f1(x)},183" stroke="${i % 2 ? c.lu : c.es}" stroke-width="2" fill="none" opacity=".6"/>`; }).join('') + brilho;
  } else if (t === 'ondalonga' || t === 'ondamedia') {
    const fim = t === 'ondalonga' ? 610 : 440, on = (x, y, f) => x + Math.sin(y / 34 + f) * 9, L = (x0, x1, y0, y1, f, n = 11) => Array.from({ length: n + 1 }, (_, i) => { const y = mix(y0, y1, i / n), k = i / n; return [on(mix(x0, x1, k) + Math.sin(k * 3.1) * 16, y, f), y]; });
    const T = [...L(104, 96, 90, fim - 30, .5), [66, fim], [30, fim + 8]]; tras = mecha(esp(T).reverse(), T, c, { n: 24 });
    const A = L(112, 112, 170, fim - 40, .2, 8), D = L(95, 76, 178, fim - 20, 1.2, 8); capa = inteiro(A, D, 15) + brilho;
  } else if (t.startsWith('cacho') || t === 'afro') {
    const fim = { cacholongo: 560, cachomedio: 430, cachocurto: 320, afro: 290 }[t], P = [], Fr = [];
    if (t === 'afro') { for (let i = 0; i < 260; i++) { const r = Math.sqrt(R()) * 168, g = R() * 6.283; P.push([Math.cos(g) * r * .98, 150 + Math.sin(g) * r * .86]); } P.sort((a, b) => Math.hypot(b[0], b[1] - 150) - Math.hypot(a[0], a[1] - 150)); tras = `<ellipse cx="0" cy="152" rx="165" ry="142" fill="${c.co}"/>` + cachos(P, c, R, 13, 21); for (let i = 0; i <= 22; i++) { const g = Math.PI * (1.04 - i / 22 * 1.08); for (const k of [1, 1.24]) Fr.push([Math.cos(g) * 92 * k, 168 - Math.sin(g) * 84 * k]); } capa = cachos(Fr.reverse(), c, R, 11, 17); }
    else {
      const lg = y => y < 130 ? mix(70, 122, cl((y - 50) / 80)) : 124 + Math.sin(cl((y - 130) / (fim - 130)) * 3.1) * 34; for (let y = 64; y <= fim; y += 19) { const w = lg(y); for (let x = -w; x <= w + 1; x += 23) P.push([x + (R() - .5) * 9, y + (R() - .5) * 9]); } P.sort((a, b) => Math.abs(b[0]) - Math.abs(a[0])); tras = cachos(P, c, R, 15, 21);
      for (const s of [1, -1]) for (let y = 130; y < fim - 24; y += 15) { const w = lg(y); for (const x of y < 330 ? [w, w - 20] : [w, w - 22, w - 44]) if (x > 86 || y > 330) Fr.push([s * (x + (R() - .5) * 8), y + (R() - .5) * 8]); } frente = cachos(Fr, c, R, 13, 18);
      const T = []; for (let i = 0; i <= 15; i++) { const g = i / 15, an = Math.PI * (.5 - g * .47); for (const s of [1, -1]) for (const k of [1.3, 1.12, .96]) T.push([s * Math.cos(an) * 102 * k, 176 - Math.sin(an) * 84 * k]); } T.sort((a, b) => a[1] - b[1]); capa = cachos(T, c, R, 12, 17);
    }
  } else if (t === 'bob') {
    tras = mecha([[-70, 70], [-122, 140], [-132, 230], [-124, 318]], [[70, 70], [122, 140], [132, 230], [124, 318]], c, { n: 22 });
    capa = inteiro([[126, 190], [136, 262], [118, 336]], [[95, 186], [97, 250], [66, 322]], 15) + brilho;
  } else if (t === 'coques' || t === 'rabo' || t === 'trancas') {
    const coque = (x, y, r) => `<path d="M${x - r * .5},${y + r * .6}C${x - r * 1.3},${y + r * .3} ${x - r},${y - r} ${x},${y - r}C${x + r * 1.1},${y - r} ${x + r * 1.2},${y + r * .5} ${x + r * .3},${y + r * .9}Z" fill="${c.co}" stroke="${TINTA}" stroke-width="2.6"/>${Array.from({ length: 6 }, (_, i) => `<path d="M${f1(x - r * .7 + i * r * .22)},${f1(y + r * (.5 - i * .1))}Q${f1(x - r * .2 + i * 4)},${f1(y - r * (.7 - i * .1))} ${f1(x + r * (.5 + i * .07))},${f1(y - r * .2 + i * 5)}" stroke="${i % 2 ? c.lu : c.es}" stroke-width="2.4" fill="none" opacity=".7"/>`).join('')}`;
    const pontas = (x, y, s) => [[30, -22, 22], [38, 2, 26], [34, 30, 30], [14, 40, 30], [44, 18, 34]].map(([dx, dy], i) => `<path d="M${x},${y}Q${x + s * dx * .7},${y + dy * .4} ${x + s * dx * 1.25},${y + dy * 1.25}Q${x + s * dx * .5},${y + dy * .9} ${x - s * 6},${y + 8}Z" fill="${c.co}" stroke="${TINTA}" stroke-width="1.8"/>`).join('');
    if (t === 'coques') tras = dupla(s => pontas(s * 112, 124, s) + coque(s * 112, 112, 34));
    if (t === 'rabo') tras = mecha([[-16, 44], [60, 2], [150, 60], [176, 190], [158, 330], [168, 470]], [[10, 60], [50, 50], [104, 100], [122, 210], [108, 330], [128, 440]], c, { n: 12 }) + `<path d="M-30,62Q0,20 34,58L28,74H-26Z" fill="${c.co}" stroke="${TINTA}" stroke-width="2.6"/>`;
    if (t === 'trancas') frente = dupla(s => { let g = ''; for (let i = 9; i >= 0; i--) { const y = 286 + i * 27, x = s * (108 - i * 1.5), w = 19 - i * .8; g += `<path d="M${f1(x)},${y + 26}C${f1(x - w * 1.5)},${y + 14} ${f1(x - w * 1.1)},${y - 10} ${f1(x)},${y - 4}C${f1(x + w * 1.1)},${y - 10} ${f1(x + w * 1.5)},${y + 14} ${f1(x)},${y + 26}Z" fill="${mescla(c.co, c.po, i / 9)}" stroke="${TINTA}" stroke-width="2.2"/><path d="M${f1(x)},${y}L${f1(x)},${y + 22}M${f1(x - w * .6)},${y + 2}Q${f1(x - w * .7)},${y + 12} ${f1(x - 3)},${y + 20}M${f1(x + w * .6)},${y + 2}Q${f1(x + w * .7)},${y + 12} ${f1(x + 3)},${y + 20}" stroke="${i % 2 ? c.lu : c.es}" stroke-width="1.8" fill="none" opacity=".7"/>`; } return `<path d="M${s * 104},572q${s * -12},26 ${s * -4},44q${s * 16},-14 ${s * 12},-44Z" fill="${c.po}" stroke="${TINTA}" stroke-width="2.2"/>` + g + `<rect x="${f1(s * 95 - 9)}" y="556" width="18" height="12" rx="5" fill="#f0609a" stroke="${TINTA}" stroke-width="2"/>`; });
    capa = dupla(s => mecha(X(s, [[1, 50], [66, 54], [110, 112], [t === 'trancas' ? 114 : 110, 170], [t === 'trancas' ? 108 : 99, t === 'trancas' ? 290 : 204]]), X(s, [[1, 102], [44, 110], [82, 138], [97, 172], [t === 'trancas' ? 96 : 101, t === 'trancas' ? 282 : 204]]), c, { n: 12, s: s + 9 })) + `<path d="M0,54V102" stroke="${c.es}" stroke-width="2.4"/>` + brilho;
    if (t !== 'trancas') frente = dupla(s => mecha(X(s, [[92, 140], [106, 200], [100, 262], [84, 330]]), X(s, [[86, 142], [94, 200], [88, 262], [80, 326]]), c, { n: 3, s: 2 + s }));
  } else if (t === 'curto') {
    tras = `<path d="M-108,210C-128,120 -80,42 0,42C80,42 128,120 108,210Z" fill="${c.co}" stroke="${TINTA}" stroke-width="2.6"/>`;
    const lock = (x0, x1, x2, y2, w, i) => mecha([[x0, 44 + Math.abs(x0) * .35], [mix(x0, x1, .6), 72], [x1, 108], [x2, y2]], [[x0 + w, 42 + Math.abs(x0 + w) * .3], [mix(x0, x1, .6) + w, 74], [x1 + w * .8, 106], [x2, y2]], c, { n: 4, s: i + 3 });
    capa = dupla(s => mecha(X(s, [[60, 60], [112, 104], [121, 170], [103, 232]]), X(s, [[50, 92], [88, 132], [97, 172], [94, 224]]), c, { n: 6, s: 5 + s })) + [[60, 92, 84, 168, 34], [34, 66, 52, 158, 36], [-64, -98, -92, 176, 36], [6, 34, 14, 152, 40], [-42, -72, -70, 160, 42], [-20, -34, -36, 150, 44]].map((l, i) => lock(...l, i)).join('') + brilho;
  } else if (t === 'raspado') capa = `<path d="M-100,170C-112,90 -60,62 0,62C60,62 112,90 100,170C90,120 52,98 0,98C-52,98 -90,120 -100,170Z" fill="${c.co}" opacity=".8"/>`;
  const g = s => s && `<g data-alvo="cabelo">${s}</g>`; return { tras: g(tras), frente: g(frente), capa: g(capa) };
}
export const defs = (a, u) => `<linearGradient id="${u}pe" x1="0" x2="1"><stop offset="0" stop-color="${clara(a.pele, .1)}"/><stop offset=".6" stop-color="${a.pele}"/><stop offset="1" stop-color="${escura(mescla(a.pele, '#d8405a', .2), .1)}"/></linearGradient><radialGradient id="${u}ro" cx=".5" cy=".45" r=".62"><stop offset="0" stop-color="${clara(a.pele, .14)}"/><stop offset=".7" stop-color="${a.pele}"/><stop offset="1" stop-color="${escura(mescla(a.pele, '#d8405a', .25), .1)}"/></radialGradient>`;
