// Fundos pintados em canvas: praia ao pôr do sol, avenida neon e closet.
const sorte = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const W = 2048, H = 1152, HZ = 690;   // HZ = linha do horizonte

function ceu(c, cores) { const g = c.createLinearGradient(0, 0, 0, HZ); cores.forEach(([p, k]) => g.addColorStop(p, k)); c.fillStyle = g; c.fillRect(0, 0, W, H); }
function brilho(c, x, y, r, cor, a = 1) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, cor); g.addColorStop(1, cor.slice(0, 7) + '00'); c.globalAlpha = a; c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.globalAlpha = 1; }

export function palmeira(c, x, y, h, inc, cor, luz) {
  const tx = x + inc * h, ty = y - h, cx = x + inc * h * .25, cy = y - h * .6;
  const larg = h * .017;
  for (const [k, d] of [[cor, 0], [luz, larg * .55]]) {
    c.strokeStyle = k; c.lineCap = 'round'; c.lineWidth = d ? larg * .35 : larg * 1.5;
    c.beginPath(); c.moveTo(x + d, y); c.quadraticCurveTo(cx + d, cy, tx + d, ty); c.stroke();
  }
  const R = sorte(Math.abs(x * 7 + h) | 1);
  for (let i = 0; i < 15; i++) {
    const a = -Math.PI * 1.13 + i / 14 * Math.PI * 1.26 + (R() - .5) * .12, L = h * (.36 + R() * .1);
    const ex = tx + Math.cos(a) * L, ey = ty + Math.sin(a) * L * .62 + L * .34, mx = tx + Math.cos(a) * L * .55, my = ty + Math.sin(a) * L * .75 - L * .1;
    for (let j = 1; j < 34; j++) {
      const t = j / 34, q = 1 - t, px = q * q * tx + 2 * q * t * mx + t * t * ex, py = q * q * ty + 2 * q * t * my + t * t * ey;
      const dx = 2 * q * (mx - tx) + 2 * t * (ex - mx), dy = 2 * q * (my - ty) + 2 * t * (ey - my), l = Math.hypot(dx, dy) || 1, f = L * .26 * Math.sin(Math.PI * Math.min(1, t * .9 + .1)) + 2;
      for (const s of [-1, 1]) {
        c.strokeStyle = s < 0 && Math.sin(a) < 0 ? luz : cor; c.lineWidth = h * .0045;
        c.beginPath(); c.moveTo(px, py); c.quadraticCurveTo(px + dx / l * f * .5 - dy / l * f * .3 * s, py + dy / l * f * .5 + dx / l * f * .3 * s, px + dx / l * f * .8 - dy / l * f * .45 * s, py + dy / l * f * .8 + dx / l * f * .45 * s + f * .42); c.stroke();
      }
    }
  }
}
function predios(c, base, seed, cor, topo, janela, n, hmin, hmax, dens) {
  const R = sorte(seed); let x = -40;
  while (x < W) {
    const w = 50 + R() * 95, h = hmin + (hmax - hmin) * R() ** 1.6, y = base - h, g = c.createLinearGradient(0, y, 0, base);
    g.addColorStop(0, topo); g.addColorStop(1, cor); c.fillStyle = g; c.fillRect(x, y, w, h);
    if (R() < .5) c.fillRect(x + w * .22, y - 16, w * .56, 17);
    if (R() < .25) c.fillRect(x + w * .49, y - 46, 3, 46);
    for (let a = y + 9; a < base - 8; a += 11) for (let b = x + 7; b < x + w - 8; b += 10) if (R() < dens) { c.fillStyle = janela[R() * janela.length | 0]; c.globalAlpha = .45 + R() * .5; c.fillRect(b, a, 5, 5); c.globalAlpha = 1; }
    x += w + (R() < .3 ? R() * n : 2);
  }
}
const nuvens = (c, seed, cores, y0, y1, n) => { const R = sorte(seed); c.filter = 'blur(9px)'; for (let i = 0; i < n; i++) { const y = y0 + (y1 - y0) * R(), x = R() * W, w = 120 + R() * 460; for (let j = 0; j < 7; j++) { c.fillStyle = cores[R() * cores.length | 0]; c.globalAlpha = .1 + R() * .28; c.beginPath(); c.ellipse(x + (R() - .5) * w, y + (R() - .5) * 26, w * (.2 + R() * .35), 4 + R() * 13, -.04, 0, 7); c.fill(); } } c.filter = 'none'; c.globalAlpha = 1; };

const PINTA = {
  praia(c) {
    ceu(c, [[0, '#3b3f8f'], [.28, '#a2529f'], [.52, '#f0668a'], [.76, '#ff9a6b'], [1, '#ffd48a']]);
    brilho(c, 1330, HZ - 90, 720, '#ffe3a0', .85);
    nuvens(c, 91, ['#ff8f9e', '#ffc38f', '#d9609a'], 90, 470, 26);
    c.fillStyle = '#fff3cf'; c.beginPath(); c.arc(1330, HZ - 92, 84, 0, 7); c.fill();
    predios(c, HZ + 4, 77, '#d8647f', '#b04e8d', ['#ffe9b0', '#ffd0a0'], 60, 40, 190, .18);
    brilho(c, 1330, HZ, 620, '#ffb27a', .5);
    let g = c.createLinearGradient(0, HZ, 0, H); g.addColorStop(0, '#ffb184'); g.addColorStop(.25, '#d9648f'); g.addColorStop(1, '#4a3f8c'); c.fillStyle = g; c.fillRect(0, HZ, W, H - HZ);
    const R = sorte(5); for (let i = 0; i < 900; i++) { const t = R() ** 1.5, y = HZ + 3 + t * (H - HZ), p = Math.abs(R() + R() - 1), x = 1330 + (R() < .5 ? -1 : 1) * p * (60 + t * 1500), w = 8 + t * 130 * R(); c.globalAlpha = .75 * (1 - p) * (1 - t * .5); c.fillStyle = R() < .6 ? '#ffe0a3' : '#ff9d9a'; c.fillRect(x, y, w, 1 + t * 5); } c.globalAlpha = 1;
    for (const [x, y, h, i] of [[150, 860, 640, .1], [420, 800, 430, -.08], [1870, 870, 700, -.12], [1640, 800, 400, .1]]) palmeira(c, x, y, h, i, '#3a2358', '#ff8f7d');
  },
  neon(c) {
    ceu(c, [[0, '#0c1238'], [.45, '#2c2170'], [.8, '#8a2f8c'], [1, '#f0568f']]);
    const R = sorte(33); c.fillStyle = '#fff'; for (let i = 0; i < 160; i++) { c.globalAlpha = R() * .7; c.fillRect(R() * W, R() * 330, 2, 2); } c.globalAlpha = 1;
    predios(c, HZ + 6, 12, '#5b2a7d', '#2a2166', ['#ffd9a0', '#7fe8ff', '#ff8fc4'], 10, 170, 520, .34);
    predios(c, HZ + 60, 45, '#241a52', '#1a1644', ['#ffcf8a', '#ff7fb8', '#8df0ff'], 0, 120, 330, .3);
    // letreiros art déco
    for (const [x, y, w, h, k] of [[180, 470, 26, 220, '#ff3f9b'], [560, 560, 170, 16, '#38e4ff'], [1420, 520, 190, 16, '#ffb443'], [1780, 430, 26, 250, '#38e4ff'], [1600, 590, 120, 60, '#ff3f9b'], [330, 600, 130, 46, '#ffb443']]) {
      brilho(c, x + w / 2, y + h / 2, 190, k, .55); c.strokeStyle = k; c.lineWidth = 7; c.shadowColor = k; c.shadowBlur = 30; c.beginPath(); c.roundRect(x, y, w, h, 9); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); c.shadowBlur = 0;
    }
    let g = c.createLinearGradient(0, HZ + 55, 0, H); g.addColorStop(0, '#6b2a78'); g.addColorStop(1, '#171238'); c.fillStyle = g; c.fillRect(0, HZ + 55, W, H);
    for (let i = 0; i < 420; i++) { const x = R() * W, y = HZ + 60 + R() ** 2 * 380; c.globalAlpha = .1 + R() * .3; c.fillStyle = ['#ff3f9b', '#38e4ff', '#ffb443'][R() * 3 | 0]; c.fillRect(x, y, 3 + R() * 6, 20 + R() * 100); } c.globalAlpha = 1;
    for (const [x, y, h, i] of [[90, 900, 700, .08], [1960, 900, 740, -.1], [700, 800, 340, .06], [1290, 800, 360, -.05]]) palmeira(c, x, y, h, i, '#120d33', '#ff4fa3');
  },
  closet(c) {
    let g = c.createLinearGradient(0, 0, 0, HZ + 160); g.addColorStop(0, '#f3a48e'); g.addColorStop(1, '#ffd2ba'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const R = sorte(21), cor = ['#0d8f8a', '#f7f0e6', '#e8436f', '#2c3f73', '#f2b544', '#8b3f5e', '#3a2a3d', '#f59a7c', '#a9c9c4'];
    for (const x0 of [60, 1370]) {
      c.fillStyle = '#b8574f'; c.fillRect(x0, 60, 620, 860); c.fillStyle = '#8f3d43'; c.fillRect(x0 + 16, 78, 588, 826);
      brilho(c, x0 + 310, 100, 420, '#ffd9a0', .55);
      for (const [y, h] of [[150, 300], [530, 260]]) { c.fillStyle = '#ffd9a0'; c.fillRect(x0 + 16, y - 16, 588, 6); for (let x = x0 + 36; x < x0 + 560;) { const w = 18 + R() * 26, k = h * (.55 + R() * .4); g = c.createLinearGradient(x, 0, x + w, 0); const q = cor[R() * cor.length | 0]; g.addColorStop(0, q); g.addColorStop(.7, q); g.addColorStop(1, '#3a1a2a'); c.fillStyle = g; c.beginPath(); c.moveTo(x + w / 2, y - 6); c.lineTo(x + w, y + 16); c.lineTo(x + w + 3, y + k); c.lineTo(x - 3, y + k); c.lineTo(x, y + 16); c.fill(); x += w + 3; } }
      for (let i = 0; i < 8; i++) { const x = x0 + 40 + i * 70; c.fillStyle = cor[R() * cor.length | 0]; c.beginPath(); c.moveTo(x, 880); c.lineTo(x + 50, 880); c.quadraticCurveTo(x + 52, 862, x + 26, 860); c.lineTo(x + 10, 838); c.lineTo(x, 842); c.fill(); }
    }
    // janela redonda com o mar
    c.save(); c.beginPath(); c.arc(1025, 400, 250, 0, 7); c.clip(); g = c.createLinearGradient(0, 150, 0, 650); g.addColorStop(0, '#6fd0d6'); g.addColorStop(.6, '#ffe2b8'); g.addColorStop(.61, '#1fa7a5'); g.addColorStop(1, '#0b7d85'); c.fillStyle = g; c.fillRect(760, 140, 530, 530); palmeira(c, 860, 680, 380, .12, '#0b5a5c', '#ffb48f'); c.restore();
    c.strokeStyle = '#fff2e4'; c.lineWidth = 16; c.beginPath(); c.arc(1025, 400, 250, 0, 7); c.stroke();
    g = c.createLinearGradient(0, HZ + 230, 0, H); g.addColorStop(0, '#e58a78'); g.addColorStop(1, '#c96a66'); c.fillStyle = g; c.fillRect(0, HZ + 230, W, H);
  },
};
export const CENARIOS = {
  praia: { nome: 'Praia', desfoque: 3, piso: ['#d97f8c', '#b8607f'], sol: ['#ffc48a', 3.5], cheia: ['#ffd9cf', 1.25], contra: ['#ff5fa0', 5], contra2: ['#ffb060', 6], amb: ['#ffb0a8', '#7a4a8c', .75], env: ['#8a5fb0', '#ff9a80', '#8c4a70'] },
  neon: { nome: 'Neon', desfoque: 4, piso: ['#3a2466', '#241748'], sol: ['#ffc0b4', 2.3], cheia: ['#c9b4ff', 1.1], contra: ['#ff3f9b', 9], contra2: ['#38d8ff', 9], amb: ['#9d86ff', '#5c2a78', .7], env: ['#2a2a78', '#e0509a', '#2a1a50'] },
  closet: { nome: 'Closet', desfoque: 5, piso: ['#f0a592', '#d98578'], sol: ['#fffaf5', 3.1], cheia: ['#ffffff', 1.6], contra: ['#ffd0bf', 3], contra2: ['#b8ece8', 3], amb: ['#ffffff', '#e4c4bc', 1], env: ['#ffffff', '#fbf3ef', '#dcbcb0'] },
};
export function pintar(nome) {
  const a = document.createElement('canvas'), b = document.createElement('canvas'); a.width = b.width = W; a.height = b.height = H;
  PINTA[nome](a.getContext('2d'));
  const c = b.getContext('2d'); c.filter = `blur(${CENARIOS[nome].desfoque}px)`; c.drawImage(a, -8, -8, W + 16, H + 16); return b;
}
