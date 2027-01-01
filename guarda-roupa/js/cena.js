import { corpo, desenhaCorpo, base, rosto, cabelo, defs, mescla, clara, escura } from './boneca.js';
import { desenhar, TIPOS } from './pecas.js';
const cobre = L => { const g = k => L.find(p => TIPOS[p.tipo]?.g === k)?.cor, i = g('inteiro'); return { cobreTop: i || g('cima'), cobreBaixo: i || g('baixo') }; };
/** boneca completa, em ordem de camadas */
export function boneca(a, look, u, pose = 'natural') {
  const C = corpo(a, pose), h = cabelo(a, u), K = desenhar(C, look, u, a), chap = look.some(p => p.tipo === 'chapeu' || p.tipo === 'bone'), _ = k => K[k] || '', e = C.altura;
  return `<defs>${defs(a, u)}</defs><g transform="translate(0 ${Math.round(1290 * (1 - e))}) scale(${Math.round((1 + (e - 1) * .5) * 1000) / 1000} ${Math.round(e * 1000) / 1000})">${h.tras}${desenhaCorpo(C, a, u, { calcada: look.some(p => p.recorte && /^bota/.test(p.tipo)) ? 'alta' : look.some(p => p.recorte && TIPOS[p.tipo]?.g === 'pes' && !/^(sandalia|mule)/.test(p.tipo)) })}${base(C, undefined, cobre(look))}${K.abaixo}${K.meio}${_('cintura')}${_('mangas')}${_('sobre')}${desenhaCorpo(C, a, u, { bracoFrente: 1, longa: K.longa })}${_('mangasSobre')}${_('mao')}${_('pescoco')}${rosto(a, u)}${h.frente}${h.capa}${_('rosto')}${_('topo')}</g>`;
}
/** só a peça, para o armário */
const CAIXA = { cima: [-175, 330, 350, 420], sobre: [-180, 340, 360, 420], baixo: [-150, 600, 300, 620], inteiro: [-180, 370, 360, 720], pes: [-85, 1100, 170, 200], extra: [-120, 150, 240, 240] };
const CX = { capri: [-130, 605, 260, 430], shorts: [-130, 600, 260, 250], bermuda: [-140, 600, 280, 350], minissaia: [-125, 600, 250, 230], saiaevase: [-160, 600, 320, 280], saiarodada: [-200, 600, 400, 420], saiababado: [-180, 600, 360, 530], saialapis: [-140, 600, 280, 400], casaco: [-190, 350, 380, 650], bolsa: [-220, 690, 200, 190], oculos: [-120, 130, 240, 180], colar: [-70, 350, 140, 110], cinto: [-90, 580, 180, 100], bone: [-130, -10, 260, 200], chapeu: [-180, -20, 360, 200], brincos: [-140, 190, 280, 130], cachecol: [-80, 330, 160, 250], botalonga: [-85, 945, 170, 340], plataforma: [-85, 985, 170, 320], bota: [-85, 1070, 170, 220], presilha: [-130, 60, 260, 110] };
const NEUTRO = { pele: '#f0d0c0', altura: 165 };
export function soPeca(p, u) {
  if (p.recorte) return `<img src="${String(p.recorte).replace(/[&<>"]/g, '')}" alt="" loading="lazy" decoding="async">`;
  const C = corpo(NEUTRO, 'natural'), K = desenhar(C, [p], u), v = CX[p.tipo] || CAIXA[TIPOS[p.tipo].g], m = 12, s = K.abaixo + K.meio + ['cintura', 'mangas', 'sobre', 'mangasSobre', 'mao', 'pescoco', 'rosto', 'topo'].map(k => K[k] || '').join('') + (K.botas && !K.meio.includes(K.botas) && !K.abaixo.includes(K.botas) ? K.botas : '');
  return `<svg viewBox="${v[0] - m} ${v[1] - m} ${v[2] + 2 * m} ${v[3] + 2 * m}" aria-hidden="true">${s}</svg>`;
}
