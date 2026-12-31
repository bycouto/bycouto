// Cabelo gerado em código: mechas que nascem na linha do cabelo, deslizam pela cabeça e caem com volume.
import * as THREE from '../vendor/three.module.min.js';
// n mechas, c comprimento, r raio do cacho, v voltas por dm, g espessura, vol volume, ach achatamento
const TIPOS = {
  cachocurto: { n: 420, c: 1.9, r: .1, v: 2.1, g: .068, vol: .5, ach: .8 },
  cachomedio: { n: 430, c: 3.2, r: .11, v: 1.6, g: .072, vol: .46, ach: .75 },
  cacholongo: { n: 430, c: 5.0, r: .12, v: 1.2, g: .078, vol: .42, ach: .7 },
  ondalonga: { n: 460, c: 5.4, r: .085, v: .4, g: .1, vol: .2, ach: .38 },
  ondamedia: { n: 460, c: 3.3, r: .08, v: .45, g: .1, vol: .24, ach: .38 },
};
export const ehGerado = t => t in TIPOS;
export function cabeca(P) {
  let topo = -1e9, x1 = 0, z0 = 1e9, z1 = -1e9;
  for (let i = 0; i < 13380; i++) topo = Math.max(topo, P[i * 3 + 1]);
  for (let i = 0; i < 13380; i++) { const y = P[i * 3 + 1]; if (y > topo - .95 && y < topo - .55) { x1 = Math.max(x1, Math.abs(P[i * 3])); z0 = Math.min(z0, P[i * 3 + 2]); z1 = Math.max(z1, P[i * 3 + 2]); } }
  return { topo, cy: topo - x1 * 1.3, cz: (z0 + z1) / 2, rx: x1, ry: x1 * 1.3, rz: (z1 - z0) / 2 };
}
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** >0 dentro da área com cabelo; direção unitária a partir do centro da cabeça */
export function linhaDoCabelo(x, y, z) { const f = Math.abs(Math.atan2(x, z)); const lim = f < .75 ? .66 - .1 * (f / .75) ** 2 : f < 1.35 ? .56 - (f - .75) / .6 * .5 : f < 1.75 ? .06 - (f - 1.35) * .5 : -.14 - (f - 1.75) * .42; return y - lim; }

export function cachos(tipo, P, J) {
  const o = TIPOS[tipo] || TIPOS.cachomedio, h = cabeca(P); let s = 97; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const pe = J.find(j => j.n === 'Neck').h, br = J.find(j => j.n === 'LeftArm').h, pos = [], nor = [], idx = [], tom = [], S = 5, passo = .1;
  for (let i = 0, feitos = 0; feitos < o.n && i < 4000; i++) {
    const u = ((i * .41421356 + .1) % 1), th = i * 2.399963 + R() * .4, dy = 1 - u * 1.75, k = Math.sqrt(Math.max(0, 1 - dy * dy)), dx = Math.cos(th) * k, dz = Math.sin(th) * k;
    if (linhaDoCabelo(dx, dy, dz) < .015) continue; feitos++;
    const lado = dx > -.12 ? 1 : -1, casca = 1.02 + o.vol * (R() * .85 + .12) * (.55 + .45 * ss(1, .2, dy));
    const comp = o.c * (.86 + R() * .24) + Math.max(0, dy) * .5, N = Math.ceil(comp / passo), f0 = R() * 6.28, sent = R() < .5 ? 1 : -1, r0 = o.r * (.8 + R() * .5), esp = o.g * (.75 + R() * .55), tj = .72 + R() * .5, larg = R() * .75;
    // desliza do topo para baixo; perto do rosto a mecha é levada para o lado, abrindo a moldura
    let e = 1.07, th0 = Math.acos(dy), p = [dx * h.rx * e, h.cy + dy * h.ry * e, h.cz + dz * h.rz * e]; const az0 = Math.abs(Math.atan2(dx + .12, dz)), min = 1.02 + R() * .55, azF = min + az0 / Math.PI * (Math.PI - min), base = pos.length / 3; let ant = null, caiu = 0, d = [dx, dy, dz];
    for (let j = 0; j <= N; j++) {
      const t = j / N; e += (casca + .1 - e) * .16;
      if (d[1] > -.3 && !caiu) {
        const cy = Math.cos(th0), az = (az0 + (azF - az0) * ss(.86, .3, cy)) * lado, sn = Math.sin(th0); d = [Math.sin(az) * sn - .06 * (1 - Math.abs(Math.sin(az))) * ss(.3, .9, cy), cy, Math.cos(az) * sn]; th0 += passo / (h.ry * e);
        p = [d[0] * h.rx * e, h.cy + d[1] * h.ry * e, h.cz + d[2] * h.rz * e];
      } else {
        caiu++; p[1] -= passo; p[0] += p[0] * .012 * (o.vol * 1.4) * ss(12, 0, caiu); 
        // apoia nos ombros: frente ou costas
        const ombro = pe[1] + .3 - Math.max(0, Math.abs(p[0]) - .55) * .42; if (p[1] < ombro + .35 && Math.abs(p[0]) < br[0] * 1.15) { const fr = p[2] > pe[2] + .28, alvo = fr ? pe[2] + 1.2 + larg * .1 + Math.min(.55, Math.max(0, ombro - p[1]) * .42) : pe[2] - .98 - .12 * Math.sin(Math.min(1.5, Math.max(0, ombro - p[1]))); const falta = fr ? alvo - p[2] : p[2] - alvo; if (falta > 0) p[2] += (alvo - p[2]) * .2; if (fr && Math.abs(p[0]) < .5 + larg) p[0] += ((.5 + larg) * lado - p[0]) * .08; }
      }
      const amp = r0 * Math.min(1, t * 4) * (.7 + .5 * t), w = f0 + sent * (j * passo * o.v * tj) * 6.28, c = [p[0] + Math.cos(w) * amp, p[1], p[2] + Math.sin(w) * amp];
      const T = ant ? [c[0] - ant[0], c[1] - ant[1], c[2] - ant[2]] : [d[0] * .2, -.2, d[2] * .2]; ant = c; const tl = Math.hypot(...T) || 1, tx = T[0] / tl, ty = T[1] / tl, tz = T[2] / tl;
      // eixo largo tangente à cabeça
      const nx = p[0] / h.rx, nz = (p[2] - h.cz) / h.rz, nl = Math.hypot(nx, nz, .15), fx = nx / nl, fy = .15 / nl, fz = nz / nl; let ax = [ty * fz - tz * fy, tz * fx - tx * fz, tx * fy - ty * fx]; const al = Math.hypot(...ax) || 1; ax = ax.map(q => q / al); const bx = [ty * ax[2] - tz * ax[1], tz * ax[0] - tx * ax[2], tx * ax[1] - ty * ax[0]];
      const g = esp * Math.min(1, .55 + t * 3) * (t > .7 ? Math.max(.06, 1 - ((t - .7) / .3) ** 2 * .94) : 1), m = R0(i);
      for (let q = 0; q < S; q++) { const a = q / S * 6.2832, ca = Math.cos(a), sa = Math.sin(a), n = [0, 1, 2].map(z => ax[z] * ca * o.ach + bx[z] * sa), nl2 = Math.hypot(...n) || 1; pos.push(...[0, 1, 2].map(z => c[z] + (ax[z] * ca + bx[z] * sa * o.ach) * g)); nor.push(n[0] / nl2, n[1] / nl2, n[2] / nl2); tom.push(m); }
      if (j) for (let q = 0; q < S; q++) { const a = base + (j - 1) * S + q, b = base + (j - 1) * S + (q + 1) % S; idx.push(a, a + S, b, b, a + S, b + S); }
    }
  }
  const n = pos.length / 3, g = new THREE.BufferGeometry(), si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4), I = k => J.findIndex(j => j.n === k), hb = I('Head'), s2 = I('Spine2');
  for (let i = 0; i < n; i++) { const w = ss(pe[1] + .55, pe[1] - .9, pos[i * 3 + 1]); si[i * 4] = hb; si[i * 4 + 1] = s2; sw[i * 4 + 1] = Math.round(w * 255); sw[i * 4] = 255 - sw[i * 4 + 1]; }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('tom', new THREE.Float32BufferAttribute(tom, 1)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true)); g.setIndex(idx); return g;
}
const R0 = i => { const x = Math.sin(i * 91.7) * 43758.5; return x - Math.floor(x); };
