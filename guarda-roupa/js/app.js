import { POSES, CABELOS, qualCabelo, clara, corpo } from './boneca.js';
import { TIPOS, GRUPOS, ESTAMPAS, TECIDOS, opcoes, forma } from './pecas.js';
import { boneca, soPeca } from './cena.js';
import { Recorte } from './recorte.js';
import { EXEMPLOS, LOOK0, ROSTOS, PADRAO, migrar, Banco } from './dados.js';

const $ = s => document.querySelector(s), esc = t => String(t ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), HEX = /^#[0-9a-f]{6}$/i;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6), lista = (o, v, d) => Object.hasOwn(o, v ?? '') ? v : d;
const banco = new Banco(); let claudeIA = null, vendoFotos = false, pecas = [], looks = [], passado = [], ed = null, rec = null, zoom = false;
const E = { aba: 'roupas', grupo: 'cima', sec: 'inicio', ferr: 'mao', cor: '#f0609a', look: [...LOOK0], avatar: { ...PADRAO }, cena: 'estrela', pose: 'natural', ocultos: [], sorte: { modo: 'combina', parte: 'tanto', sobre: 'vezes', extra: 'vezes' } };

// ---------- ferramentas
const ic = d => `<svg viewBox="0 0 28 28" fill="none" stroke="#3a1f2b" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${d}</svg>`;
const FERR = {
  mao: ['Mover', 'Arraste uma peça de foto para encaixar. Toque em qualquer peça para ver o nome.', '<path d="M6 3l15 12-7 1 4 8-3.6 1.6-3.8-8L5 22z" fill="#fff"/>'],
  balde: ['Balde de tinta', 'Escolha uma cor na paleta e toque na roupa, no cabelo ou na boca.', '<path d="M5 13L14 4l9 9-9 10z" fill="#6fc3df"/><path d="M14 4L10 1M5 13h18" /><path d="M24 16q3 5 0 7q-3-2 0-7" fill="#e0407a"/>'],
  borracha: ['Borracha', 'Toque em uma peça para tirar da boneca.', '<path d="M4 18L15 6l9 7-11 12H8z" fill="#ffd84a"/><path d="M10 12l9 8" />'],
  lapis: ['Lápis', 'Toque em uma peça para editar.', '<path d="M4 24l2-7L19 4l5 5-13 13z" fill="#f7a8c4"/><path d="M16 7l5 5M6 17l5 5"/>'],
};
const ACAO = {
  lupa: ['Ver o rosto de perto', '<circle cx="12" cy="12" r="8" fill="#d8f0f8"/><path d="M18 18l7 7" stroke-width="3.4"/>'], surpresa: ['Sortear um look aleatório', '<path d="M14 2l3.4 8 8.6.7-6.600 5.600 2.100 8.500L14 20.300 6.500 24.800l2.100-8.500L2 10.700 10.600 10z" fill="#ffd84a"/>'],
  desfazer: ['Desfazer', '<path d="M5 11h12q7 0 7 6t-7 6h-5" stroke-width="2.6"/><path d="M10 5l-6 6 6 6" stroke-width="2.600"/>'], salvar: ['Salvar look', '<path d="M4 4h17l3 3v17H4z" fill="#f0609a"/><path d="M9 4v7h10V4M8 24v-8h12v8" fill="#fff"/>'],
};
const dica = t => { $('#status').textContent = t; };
function avisar(t) { dica(t); clearTimeout(avisar.t); avisar.t = setTimeout(() => dica(FERR[E.ferr][1]), 5000); }

// ---------- estado
/** nada do banco, do Claude ou de arquivo entra no desenho sem passar por aqui */
function limpar(p) {
  if (!p || !TIPOS[p.tipo]) return null; const q = { id: String(p.id).replace(/[^\w-]/g, ''), tipo: p.tipo, nome: String(p.nome || TIPOS[p.tipo].n).slice(0, 40), cor: HEX.test(p.cor) ? p.cor : '#f0609a' }, n = (v, a, b, d) => Number.isFinite(+v) ? Math.min(b, Math.max(a, +v)) : d;
  for (const k of ['cor2', 'cor3', 'detalhe']) if (HEX.test(p[k])) q[k] = p[k]; if (ESTAMPAS[p.estampa]) q.estampa = p.estampa; if (TECIDOS[p.tec]) q.tec = p.tec; const o = opcoes(p.tipo); for (const k in o) if (Object.hasOwn(o[k], p[k] ?? '')) q[k] = p[k];
  for (const k of ['renda', 'laco', 'dentro', 'um', 'esq', 'ml', 'mc']) if (p[k]) q[k] = true; if (['laco', 'brilho'].includes(p.estilo)) q.estilo = p.estilo; if (p.escala) q.escala = n(p.escala, .4, 2.5, 1); if (p.em) q.em = n(p.em, 0, 9e15, 1);
  if (p.ab) q.ab = n(p.ab, .05, .95, .25); if (['e', 'd'].every(k => Array.isArray(p.lat?.[k]) && p.lat[k].length > 1)) q.lat = { e: p.lat.e.slice(0, 60).map(x => n(x, .1, 2, .5)), d: p.lat.d.slice(0, 60).map(x => n(x, .1, 2, .5)) };
  if (/^(\/_blob\/[\w-]+|data:image\/(webp|png|jpeg);base64,[\w+/=]+)$/.test(p.recorte || '')) { q.recorte = p.recorte; q.prop = n(p.prop, .05, 12, 1); if (p.fotoId) q.fotoId = String(p.fotoId); const e = p.enc; if (e && e.c > 0) { q.enc = { c: n(e.c, .1, 1, .8), m: n(e.m, 0, 1, .5), f: n(e.f, 400, 1290, 700) }; if (e.t) q.enc.t = n(e.t, 250, 900, 380); } } if (p.aj) q.aj = { x: n(p.aj.x, -400, 400, 0), y: n(p.aj.y, -900, 900, 0), k: n(p.aj.k, .3, 3, 1), h: n(p.aj.h, .5, 2, 1), r: n(p.aj.r, -180, 180, 0) }; return q;
}
function limparAv(a) { const n = migrar(a); for (const k of ['pele', 'corCabelo', 'pontas', 'olhos', 'batom', 'sombra']) if (!HEX.test(n[k])) n[k] = PADRAO[k]; n.cabelo = qualCabelo(n.cabelo); for (const k in n) if (!['pele', 'corCabelo', 'pontas', 'olhos', 'batom', 'sombra', 'cabelo', 'rosto', 'medido'].includes(k) && !Number.isFinite(n[k])) delete n[k]; return n; }
const peca = id => pecas.find(p => p.id === id), vestidas = () => E.look.map(peca).filter(Boolean);
function lerTudo(m) {
  const p = m.perfil; if (p) { if (Array.isArray(p.look)) E.look = p.look; E.avatar = limparAv(p.avatar); if (POSES[p.pose]) E.pose = p.pose; if (FUNDOS[p.cena]) E.cena = p.cena; if (Array.isArray(p.ocultos)) E.ocultos = p.ocultos; for (const k in SORTE) if (Object.hasOwn(SORTE[k], String(p.sorte?.[k]))) E.sorte[k] = p.sorte[k]; if (p.avatar?.v !== 2 && E.look.join() === 'ex15,ex23,ex29') E.look = [...LOOK0]; }
  const minhas = Object.entries(m).filter(([k]) => k.startsWith('p_')).map(([, v]) => limpar(v)).filter(Boolean), ids = new Set(minhas.map(q => q.id)); pecas = [...minhas.sort((a, b) => (b.em || 0) - (a.em || 0)), ...(minhas.length > 9 ? [] : EXEMPLOS.filter(q => !ids.has(q.id) && !E.ocultos.includes(q.id)))]; E.look = E.look.filter(peca);
  looks = Object.entries(m).filter(([k, v]) => k.startsWith('l_') && Array.isArray(v?.ids)).map(([, v]) => ({ id: String(v.id).replace(/[^\w-]/g, ''), nome: String(v.nome).slice(0, 30), ids: v.ids.map(String), em: +v.em || 0 })).sort((a, b) => b.em - a.em);
}
const perfil = () => banco.por('perfil', { look: E.look, avatar: E.avatar, cena: E.cena, pose: E.pose, ocultos: E.ocultos, sorte: E.sorte });
function marcar() { passado.push(JSON.stringify([E.look, E.avatar, pecas])); if (passado.length > 30) passado.shift(); }
const tirarPeca = p => { pecas = pecas.filter(q => q.id !== p.id); E.look = E.look.filter(i => i !== p.id); if (EXEMPLOS.some(x => x.id === p.id) && !E.ocultos.includes(p.id)) E.ocultos.push(p.id); if (p.em) banco.tirar('p_' + p.id); };
function gravarPeca(p) { const q = limpar({ ...p, em: p.em || Date.now() }), i = pecas.findIndex(x => x.id === q.id); if (i < 0) pecas.unshift(q); else pecas[i] = q; banco.por('p_' + q.id, q); return q; }
const CAB = ['bone', 'chapeu'];
function conflito(a, b) { const g = TIPOS[a.tipo].g, h = TIPOS[b.tipo].g; if (g === 'extra' || h === 'extra') return a.tipo === b.tipo || (CAB.includes(a.tipo) && CAB.includes(b.tipo)); return g === h || (g === 'inteiro' && ['cima', 'baixo'].includes(h)) || (h === 'inteiro' && ['cima', 'baixo'].includes(g)); }
const comPeca = (L, p) => [...L.filter(i => peca(i) && i !== p.id && !conflito(p, peca(i))), p.id];
function alternar(id) { const p = peca(id); marcar(); E.look = E.look.includes(id) ? E.look.filter(x => x !== id) : comPeca(E.look, p); mudou(); }
function mudou() { perfil(); desenhar(); pintar(); }

// ---------- cenários
const raio = (x, y, r, r2, n, c, f = 0) => `<path d="M${Array.from({ length: n * 2 }, (_, i) => { const a = i / n * Math.PI + f, q = i % 2 ? r2 : r * (1 + .28 * Math.sin(i * 2.7)); return `${Math.round(x + Math.cos(a) * q)},${Math.round(y + Math.sin(a) * q)}`; }).join('L')}Z" fill="${c}"/>`;
const FUNDOS = {
  estrela: ['Recorte rosa', raio(300, 330, 330, 185, 13, '#ffdbea') + raio(840, 830, 250, 125, 11, '#ffe6f0', .3) + raio(160, 940, 110, 55, 9, '#eef3cf', .2)], papel: ['Folha em branco', ''],
  vichy: ['Toalha vichy', '<defs><pattern id="fv" width="80" height="80" patternUnits="userSpaceOnUse"><rect width="40" height="80" fill="#f58ab4" opacity=".3"/><rect width="80" height="40" fill="#f58ab4" opacity=".3"/></pattern></defs><rect x="-1000" y="-1000" width="3000" height="3000" fill="url(#fv)"/>'],
  caderno: ['Caderno', '<defs><pattern id="fc" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M0,39H40M39,0V40" stroke="#9fd0e4" stroke-width="1.6"/></pattern></defs><rect x="-1000" y="-1000" width="3000" height="3000" fill="url(#fc)"/><path d="M150,-1000V2000" stroke="#f58ab4" stroke-width="3"/>'],
  ceu: ['Céu de bolinhas', '<defs><pattern id="fb" width="90" height="90" patternUnits="userSpaceOnUse"><circle cx="22" cy="22" r="12" fill="#fff"/><circle cx="67" cy="67" r="12" fill="#fff"/></pattern></defs><rect x="-1000" y="-1000" width="3000" height="3000" fill="#bfe6f2"/><rect x="-1000" y="-1000" width="3000" height="3000" fill="url(#fb)"/>'],
  noite: ['Balada', '<rect x="-1000" y="-1000" width="3000" height="3000" fill="#4a1a4f"/>' + raio(500, 420, 520, 230, 16, '#7a2a70') + raio(500, 420, 330, 150, 12, '#b53a86', .2) + [[90, 120], [880, 180], [760, 860], [180, 760], [930, 620], [60, 480]].map(([x, y]) => raio(x, y, 34, 9, 4, '#ffe27a', .78)).join('')],
};
const fundoSvg = k => `<svg viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${FUNDOS[k][1]}</svg>`;

// ---------- desenho
const atuais = () => { const L = vestidas(); if (!ed) return L; const q = previa(); return [...L.filter(p => p.id !== q.id && !conflito(q, p)), q]; };
function desenhar() { const s = $('#boneca'); s.innerHTML = boneca(E.avatar, atuais(), 'v', E.pose); s.setAttribute('viewBox', zoom ? '-215 -30 430 470' : '-260 -30 520 1330'); const k = $('#usando'), L = vestidas(); $('#tela').classList.toggle('cards', !!L.length && !zoom); k.hidden = zoom; k.innerHTML = zoom ? '' : L.slice(0, 8).map(p => `<button data-editar="${p.id}" aria-label="Editar ${esc(p.nome)}" title="${esc(p.nome)}">${soPeca(p, 'u' + p.id)}</button>`).join(''); enquadrar(k); }
/** ajusta cada miniatura ao tamanho real do desenho */
function enquadrar(raiz) { raiz.querySelectorAll('svg[viewBox]').forEach(s => { if (!s.querySelector('[data-peca]') || s.closest('[data-base],[data-usar]')) return; let a = 1e9, b = 1e9, c = -1e9, d = -1e9; s.querySelectorAll('path[stroke="#3a1f2b"],circle[stroke="#3a1f2b"]').forEach(e => { const r = e.getBBox(); if (!r.width && !r.height) return; a = Math.min(a, r.x); b = Math.min(b, r.y); c = Math.max(c, r.x + r.width); d = Math.max(d, r.y + r.height); }); if (c > a) { const m = Math.max(c - a, d - b) * .05 + 4; s.setAttribute('viewBox', `${a - m} ${b - m} ${c - a + 2 * m} ${d - b + 2 * m}`); } }); }
const chip = (at, o, v) => Object.entries(o).map(([k, n]) => `<button ${at}="${k}" aria-pressed="${k === String(v)}">${esc(n)}</button>`).join('');
const PALETA = ['#232026', '#ffffff', '#7a7480', '#d9d3dc', '#5a2a2e', '#8a4a2c', '#c9a27a', '#f0dfc4', '#d9246f', '#f0609a', '#f5b6cc', '#ffe0ec', '#c3283c', '#f08a5a', '#f2c94a', '#fff0a8', '#5a6a2e', '#b6c77a', '#0f8a82', '#a8dcd6', '#26304a', '#5f86b8', '#a8cbe8', '#7a4a9a', '#cdb2dc', '#a04a6a'];
const PELES = ['#fbe3d3', '#f3cdb2', '#efc6a8', '#e0ad8a', '#c68863', '#b9794f', '#8d5a3c', '#6f4430', '#5e3a28', '#452a1e'], CABS = ['#140d0b', '#2e1a12', '#4a2c1c', '#7a4a28', '#a8743c', '#d6a566', '#f0d8a0', '#8a2f1c', '#b0b0b4', '#f0609a', '#3f5fae', '#7a4a9a'], OLHOS = ['#2c1a10', '#5a3018', '#8a5a2a', '#6b7a3a', '#4f7a6a', '#3f6f9a', '#7a8a94', '#7a5aa8'], BOCAS = ['#c8526a', '#a8324a', '#e0708a', '#8f5a50', '#c3283c', '#6a2438', '#f08a8a'], SOMBRAS = ['#b05a80', '#8a4a2e', '#e07aa0', '#5a7a9a', '#7a5aa8', '#4a9a8a', '#3a2430'];
const cores = (k, L) => `<div class="cores">${L.map(c => `<button data-cor="${k}" data-v="${c}" style="background:${c}" aria-label="Cor ${c}" aria-pressed="${c === E.avatar[k]}"></button>`).join('')}<input type="color" data-corl="${k}" id="c-${k}" value="${E.avatar[k]}" aria-label="Outra cor"></div>`;
const desl = ([k, n, a = -1, b = 1]) => `<label class="desl">${n}<input type="range" id="s-${k}" data-s="${k}" min="${a}" max="${b}" step=".02" value="${E.avatar[k] ?? 0}"></label>`;
const AJ = { corpo: [['peso', 'Peso', 0, 1], ['seios', 'Busto: volume', 0, 1], ['masc', 'Traços masculinos', 0, 1]], rosto: [['headw', 'Largura'], ['headh', 'Comprimento'], ['headfat', 'Bochechas'], ['jaw', 'Mandíbula'], ['chinw', 'Queixo']], olhos: [['eyesize', 'Tamanho'], ['eyeopen', 'Abertura'], ['eyedist', 'Distância'], ['eyeang', 'Puxadinho'], ['browh', 'Altura da sobrancelha'], ['browang', 'Arco da sobrancelha']], boca: [['mouthw', 'Largura da boca'], ['lipup', 'Lábio de cima'], ['liplow', 'Lábio de baixo'], ['sorriso', 'Sorriso', 0, 1], ['nosew', 'Largura do nariz'], ['noseh', 'Comprimento do nariz']] };
const mini = (a, u, vb) => `<svg viewBox="${vb}" aria-hidden="true">${boneca(a, [], u)}</svg>`;
function pintar(topo) {
  document.querySelectorAll('#menu button').forEach(b => b.setAttribute('aria-selected', b.dataset.aba === E.aba)); $('#bg').innerHTML = fundoSvg(E.cena); $('#tela').classList.toggle('mover', E.ferr === 'mao');
  $('#caixa-ferr').innerHTML = Object.entries(FERR).map(([k, [n, , d]]) => `<button data-ferr="${k}" aria-pressed="${k === E.ferr}" aria-label="${n}" title="${n}">${ic(d)}</button>`).join('') + Object.entries(ACAO).map(([k, [n, d]]) => `<button data-acao="${k}" aria-label="${n}" title="${n}" ${k === 'lupa' ? `aria-pressed="${zoom}"` : ''} ${k === 'desfazer' && !passado.length ? 'disabled' : ''}>${ic(d)}</button>`).join('');
  $('#cor').value = E.cor; $('#cores').innerHTML = PALETA.map(c => `<button data-tinta="${c}" style="background:${c}" aria-label="Tinta ${c}" aria-pressed="${c === E.cor}"></button>`).join('');
  const P = $('#painel'), y = P.scrollTop; P.innerHTML = { roupas: telaRoupas, boneca: telaBoneca, looks: telaLooks, sorte: telaSorte, fundo: telaFundo }[E.aba](); P.scrollTop = topo ? 0 : y; enquadrar(P);
}
function telaRoupas() {
  const L = pecas.filter(p => TIPOS[p.tipo].g === E.grupo);
  return `<label class="botao forte largo">Adicionar foto de uma peça<input type="file" id="foto-nova" accept="image/*"></label><button class="claro largo" data-nova style="margin:8px 0 14px">Desenhar sem foto</button><div class="op">${chip('data-grupo', GRUPOS, E.grupo)}</div><div class="grade">${L.map(p => `<div class="peca" data-on="${+E.look.includes(p.id)}"><button data-vestir="${p.id}" aria-pressed="${E.look.includes(p.id)}">${soPeca(p, 'a' + p.id)}<span>${esc(p.nome)}</span></button><button class="ed" data-editar="${p.id}" aria-label="Editar ${esc(p.nome)}">Editar</button></div>`).join('')}</div>${L.length ? '' : '<p class="nota">Nada aqui ainda. Comece com uma foto.</p>'}${pecas.some(p => !p.em) ? '<p class="nota">As peças desenhadas são exemplos.</p><button class="claro" data-limpar>Tirar os exemplos</button>' : ''}`;
}
function telaBoneca() {
  const a = E.avatar, s = E.sec; let h = '';
  if (s === 'inicio') h = `<h2>Escolha uma base</h2><div class="bases">${ROSTOS.map((r, i) => `<button data-base="${i}" aria-label="Rosto ${i + 1}">${mini({ ...PADRAO, ...r }, 'r' + i, '-190 -10 380 440')}</button>`).join('')}</div>${claudeIA && vendoFotos ? '<h3>Ou comece por uma foto sua</h3><p class="nota">O Claude aproxima pele, cabelo e olhos. A foto não fica salva.</p><label class="botao">Escolher foto<input type="file" id="selfie" accept="image/*"></label>' : ''}<h3>Pose</h3><div class="op">${chip('data-pose', Object.fromEntries(Object.entries(POSES).map(([k, v]) => [k, v.nome])), E.pose)}</div>`;
  if (s === 'corpo') { const c = (k, n, x, y) => `<label>${n} (cm)<input type="number" inputmode="numeric" id="m-${k}" data-m="${k}" min="${x}" max="${y}" value="${a[k] || ''}"></label>`; h = `<h2>Suas medidas</h2><div class="campos">${c('altura', 'Altura', 140, 205)}${c('busto', 'Busto', 70, 150)}${c('cintura', 'Cintura', 50, 150)}${c('quadril', 'Quadril', 70, 160)}</div><p class="nota">A boneca é estilizada: as medidas mudam a silhueta, sem ficar em escala real.</p>${AJ.corpo.map(desl).join('')}`; }
  if (s === 'rosto') h = `<h2>Tom de pele</h2>${cores('pele', PELES)}<h3>Formato do rosto</h3><div class="op">${chip('data-forma', { '': 'Boneca', oval: 'Oval', round: 'Redondo', square: 'Quadrado', diamond: 'Diamante', invertedtriangular: 'Coração' }, a.rosto || '')}</div>${AJ.rosto.map(desl).join('')}`;
  if (s === 'cabelo') h = `<h2>Cabelo</h2><div class="bases">${Object.entries(CABELOS).map(([k, n]) => `<button data-cabelo="${k}" aria-pressed="${k === qualCabelo(a.cabelo)}">${mini({ ...a, cabelo: k }, 'h' + k, '-200 -20 400 480')}<span>${n}</span></button>`).join('')}</div><h3>Cor</h3>${cores('corCabelo', CABS)}<h3>Pontas</h3>${cores('pontas', CABS)}`;
  if (s === 'olhos') h = `<h2>Olhos</h2>${cores('olhos', OLHOS)}<h3>Sombra</h3>${cores('sombra', SOMBRAS)}${desl(['fSombra', 'Intensidade da sombra', 0, 1])}<h3>Sobrancelha</h3><div class="op">${chip('data-sob', { 8: 'Natural', 1: 'Marcada', 6: 'Fininha', 9: 'Cheia' }, a.sobrancelha)}</div>${AJ.olhos.map(desl).join('')}`;
  if (s === 'boca') h = `<h2>Batom</h2>${cores('batom', BOCAS)}${desl(['fBatom', 'Intensidade do batom', 0, 1])}${desl(['fBlush', 'Blush', 0, 1])}${AJ.boca.map(desl).join('')}`;
  return `<div class="op">${chip('data-sec', { inicio: 'Começar', corpo: 'Corpo', rosto: 'Rosto', cabelo: 'Cabelo', olhos: 'Olhos', boca: 'Boca e nariz' }, s)}</div>${h}`;
}
const telaLooks = () => `${claudeIA ? '<h2>Peça um look ao Claude</h2><form id="pedir"><label class="campo">Para onde você vai?<input type="text" id="pedido" maxlength="200" placeholder="Jantar à noite, uns 18 graus"></label><button class="forte largo" style="margin-top:8px">Montar com as minhas peças</button></form><p class="nota" id="resposta"></p>' : ''}<h2>Looks salvos</h2>${looks.length ? `<div class="looks">${looks.map(l => `<div class="look"><button data-usar="${l.id}" aria-label="Vestir ${esc(l.nome)}"><svg viewBox="-260 -30 520 1330" aria-hidden="true">${boneca(E.avatar, l.ids.map(peca).filter(Boolean), 'l' + l.id)}</svg></button><div><span>${esc(l.nome)}</span><button data-apagar="${l.id}">Apagar</button></div></div>`).join('')}</div>` : '<p class="nota">Monte uma combinação e toque no disquete. Ela aparece aqui.</p>'}`;
const telaFundo = () => `<h2>Cenário</h2><div class="looks">${Object.entries(FUNDOS).map(([k, [n]]) => `<div class="look"><button data-cena="${k}" style="padding:0" aria-label="${n}">${fundoSvg(k).replace('<svg', '<svg style="height:110px"').replace(/id="f/g, 'id="m').replace(/url\(#f/g, 'url(#m')}</button><div><span style="padding:9px 0">${n}</span></div></div>`).join('')}</div>`;

// ---------- combinar
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); function hsl(h) { const [r, g, b] = rgb(h).map(v => v / 255), M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m, l = (M + m) / 2; let q = 0; if (d) q = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return [q * 60, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l]; }
const neutra = c => { const [h, s, l] = hsl(c); return s < .2 || l < .16 || l > .9 || (h > 15 && h < 50 && s < .5); };
function nota(v) { const viv = v.filter(p => !neutra(p.cor)), est = v.filter(p => p.estampa && p.estampa !== 'liso'); let n = -Math.max(0, est.length - 1) * 3 - Math.max(0, viv.length - 2) * 1.5; for (let i = 0; i < viv.length; i++) for (let j = i + 1; j < viv.length; j++) { let d = Math.abs(hsl(viv[i].cor)[0] - hsl(viv[j].cor)[0]); d = Math.min(d, 360 - d); n += d < 35 ? 1 : d > 150 ? .8 : d > 60 && d < 110 ? -.8 : 0; } return n + Math.random() * 1.6; }
const SORTE = { modo: { combina: 'Combinando', livre: 'Sem regras' }, parte: { tanto: 'Tanto faz', duas: 'Duas peças', vestido: 'Vestido' }, sobre: { vezes: 'Às vezes', sim: 'Sempre', nao: 'Nunca' }, extra: { vezes: 'Às vezes', sim: 'Sempre', nao: 'Nunca' } };
const um = a => a[Math.random() * a.length | 0], doGrupo = k => pecas.filter(p => TIPOS[p.tipo].g === k), CALCA = ['skinny', 'reta', 'larga', 'flare', 'legging', 'capri'];
let presas = new Set(), recentes = [];
/** cores que combinam pesam no modo "combinando"; peça que acabou de sair vai para o fim da fila */
const peso = (l, livre) => (livre ? Math.random() * 3 : nota(l)) - l.filter(p => recentes.includes(p.id) && !presas.has(p.id)).length * .8;
const escondeMeia = l => l.some(p => p.tipo === 'meia') && l.some(p => CALCA.includes(p.tipo));
function surpresa() {
  const o = E.sorte, livre = o.modo === 'livre', fica = vestidas().filter(p => presas.has(p.id)), tem = k => fica.some(p => TIPOS[p.tipo].g === k), at = [...E.look].sort().join(), T = [];
  const quer = (v, chance) => v === 'sim' || (v === 'vezes' && Math.random() < chance), saias = doGrupo('inteiro').length, dupla = doGrupo('cima').length && doGrupo('baixo').length;
  for (let i = 0; i < 80; i++) {
    const l = [...fica], por = k => { const p = um(doGrupo(k).filter(q => !l.some(x => conflito(x, q)))); if (p) l.push(p); };
    if (!tem('inteiro')) { if (!tem('cima') && !tem('baixo') && saias && (o.parte === 'vestido' || !dupla || (o.parte === 'tanto' && Math.random() < .2))) por('inteiro'); else { por('cima'); por('baixo'); } }
    por('pes'); if (!tem('sobre') && quer(o.sobre, .3)) por('sobre');
    if (o.extra !== 'nao') for (let k = tem('extra') ? 1 : 0; k < 2; k++) if ((o.extra === 'sim' && !k) || Math.random() < .5) por('extra');
    if (l.length && !escondeMeia(l) && l.map(p => p.id).sort().join() !== at) T.push([peso(l, livre), l.map(p => p.id)]);
  }
  if (!T.length) return avisar(pecas.length ? 'Solte alguma peça para eu poder trocar.' : 'Cadastre algumas peças primeiro.');
  T.sort((a, b) => b[0] - a[0]); vestirSorteio(um(T.slice(0, 6))[1]); avisar('Look sorteado. Toque de novo para outro.');
}
function vestirSorteio(ids) { marcar(); recentes = [...new Set([...ids, ...recentes])].slice(0, 24); E.look = ids; mudou(); }
/** troca só uma peça e deixa o resto do look como está */
function trocarUma(id) {
  const p = peca(id), resto = vestidas().filter(q => q.id !== id), g = TIPOS[p.tipo].g, L = doGrupo(g).filter(q => q.id !== id && !resto.some(x => conflito(x, q)) && !escondeMeia([...resto, q]));
  if (!L.length) return avisar('Não há outra peça para pôr no lugar desta.');
  const o = Array.from({ length: 12 }, () => um(L)).map(q => [peso([...resto, q], E.sorte.modo === 'livre'), q]).sort((a, b) => b[0] - a[0]), q = um(o.slice(0, 4))[1];
  presas.delete(id); vestirSorteio(vestidas().map(x => x.id === id ? q.id : x.id)); avisar(`Entrou: ${q.nome}.`);
}
function telaSorte() {
  const L = vestidas(), op = (k, n) => `<h3>${n}</h3><div class="op" role="group" aria-label="${n}">${chip(`data-sorte-${k}`, SORTE[k], E.sorte[k])}</div>`;
  return `<button class="forte largo sortear" data-acao="surpresa">Sortear look</button>${L.length ? `<h2>Gostou de alguma peça?</h2><p class="nota">Toque para segurar. Ela fica no próximo sorteio e o resto muda.</p><div class="grade">${L.map(p => { const s = presas.has(p.id); return `<div class="peca" data-on="${+s}"><button data-prender="${p.id}" aria-pressed="${s}">${soPeca(p, 's' + p.id)}<span>${s ? 'Segura: ' : ''}${esc(p.nome)}</span></button><button class="ed" data-trocar="${p.id}" aria-label="Trocar só ${esc(p.nome)}">Trocar</button></div>`; }).join('')}</div><button class="claro largo" data-acao="salvar" style="margin-top:10px">Salvar este look</button>` : ''}${op('modo', 'Cores')}${op('parte', 'Roupa')}${op('sobre', 'Casaco')}${op('extra', 'Acessórios')}`;
}

// ---------- editor
let modo = 'varinha', tol = 26, recMini = '';
/** a peça como está sendo editada, com o recorte ainda não enviado */
function previa() { const q = limpar(ed) || ed; if (ed.usaFoto && recMini) { q.recorte = recMini; q.prop = ed.prop; q.aj = ed.aj; } else if (!ed.usaFoto) delete q.recorte; return q; }
function abrir(p) { ed = p ? { ...p, usaFoto: !!p.recorte, aj: { ...p.aj } } : { id: uid(), nova: 1, nome: '', tipo: Object.keys(TIPOS).find(t => TIPOS[t].g === E.grupo), cor: E.cor, aj: {} }; rec = null; recMini = p?.recorte || ''; desenharEd(); $('#editor').showModal(); }
const verPeca = () => { const s = $('#previa'); if (!s) return; const q = previa(), g = TIPOS[q.tipo].g; s.innerHTML = `<svg viewBox="${g === 'pes' ? '-130 1040 260 270' : g === 'extra' && !['bolsa', 'cinto'].includes(q.tipo) ? '-200 -30 400 480' : g === 'baixo' ? '-220 560 440 740' : g === 'inteiro' ? '-260 340 520 960' : '-240 330 480 560'}">${boneca({ ...E.avatar }, atuais(), 'e')}</svg>`; };
function desenharEd() {
  const t = TIPOS[ed.tipo], o = opcoes(ed.tipo), f = forma(ed), tecido = !['extra', 'pes'].includes(t.g), y = $('#editor .corpo')?.scrollTop || 0, nc = !tecido ? (['tenis', 'canoalto', 'corrida', 'sapatilha', 'chapeu', 'colar', 'oculos', 'presilha'].includes(ed.tipo) ? 2 : 1) : ['xadrez', 'floral', 'tiedye'].includes(ed.estampa) ? 3 : (ed.estampa && ed.estampa !== 'liso') || ed.tipo === 'saiababado' ? 2 : 1, aj = ed.aj || {};
  const por = { gola: 'Decote', manga: 'Manga', cai: 'Caimento', comp: 'Comprimento' }, sl = (k, n, a, b, d) => `<label class="desl">${n}<input type="range" data-aj="${k}" id="aj-${k}" min="${a}" max="${b}" step="${k === 'r' || k === 'x' || k === 'y' ? 1 : .01}" value="${aj[k] ?? d}"></label>`;
  $('#editor').innerHTML = `<header>${ed.nova ? 'Nova peça' : 'Editar peça'}</header><div class="corpo"><div>
  ${rec ? `<div class="mesa"><canvas id="mesa"></canvas></div><div class="op" style="margin-top:8px">${chip('data-modo', { varinha: 'Varinha', apagar: 'Borracha', voltar: 'Trazer de volta', laco: 'Contornar' }, modo)}<button id="r-volta">Desfazer</button></div><p class="nota">${{ varinha: 'Toque em um pedaço do fundo que sobrou.', apagar: 'Passe o dedo no que quer apagar.', voltar: 'Passe o dedo no que sumiu sem querer.', laco: 'Desenhe em volta da peça. O resto some.' }[modo]}</p><label class="desl">Força do recorte<input type="range" id="tol" min="6" max="60" value="${tol}"></label>` : `<div class="mesa" id="previa"></div>`}
  <div class="op" style="margin-top:10px"><label class="botao">${rec || ed.recorte ? 'Trocar foto' : 'Usar uma foto'}<input type="file" id="foto" accept="image/*"></label>${rec && claudeIA && vendoFotos ? '<button id="ident" class="claro">Identificar com o Claude</button>' : ''}</div>
  ${rec ? '<h3>Na boneca</h3><div class="mesa" id="previa"></div>' : ''}</div><div>
  <label class="campo">Nome<input type="text" id="e-nome" maxlength="40" value="${esc(ed.nome)}" placeholder="${esc(t.n)}"></label><label class="campo">Tipo<select id="e-tipo">${Object.entries(GRUPOS).map(([g, n]) => `<optgroup label="${n}">${Object.entries(TIPOS).filter(([, v]) => v.g === g).map(([k, v]) => `<option value="${k}" ${k === ed.tipo ? 'selected' : ''}>${v.n}</option>`).join('')}</optgroup>`).join('')}</select></label>
  ${recMini ? `<h3>Como ela aparece</h3><div class="op">${chip('data-usa', { 1: 'Foto recortada', 0: 'Desenho parecido' }, +!!ed.usaFoto)}</div>` : ''}
  ${ed.usaFoto ? sl('k', 'Tamanho', .4, 2.2, 1) + sl('h', 'Comprimento', .5, 1.8, 1) + sl('y', 'Subir ou descer', -260, 260, 0) + sl('x', 'Para os lados', -160, 160, 0) + sl('r', 'Girar', -90, 90, 0) : `<h3>Cores</h3><div class="cores">${['cor', 'cor2', 'cor3'].slice(0, nc).map((k, i) => `<input type="color" data-ec="${k}" id="e-${k}" value="${HEX.test(ed[k]) ? ed[k] : ['#f0609a', '#ffffff', '#e8566f'][i]}" aria-label="Cor ${i + 1}">`).join('')}</div>
  ${tecido ? `<h3>Estampa</h3><div class="op">${chip('data-e-estampa', ESTAMPAS, ed.estampa || 'liso')}</div><h3>Tecido</h3><div class="op">${chip('data-e-tec', TECIDOS, ed.tec || f.tec || 'algodao')}</div>` : ''}${Object.entries(o).map(([k, v]) => `<h3>${por[k]}</h3><div class="op">${chip('data-e-' + k, v, f[k])}</div>`).join('')}
  ${['cima', 'inteiro'].includes(t.g) ? `<label class="check"><input type="checkbox" data-ck="renda" ${ed.renda ? 'checked' : ''}>Rendinha no decote</label><label class="check"><input type="checkbox" data-ck="laco" ${ed.laco ? 'checked' : ''}>Lacinho</label>` : ''}`}
  ${t.g === 'cima' ? `<label class="check"><input type="checkbox" data-ck="dentro" ${ed.dentro ? 'checked' : ''}>Usar por dentro da calça ou saia</label>` : ''}${ed.nova ? '' : '<button class="claro" id="e-tirar" style="margin-top:12px">Tirar do guarda-roupa</button>'}</div></div><footer><button class="claro" id="e-cancelar">Cancelar</button><button class="forte" id="e-salvar">Guardar peça</button></footer>`;
  $('#editor .corpo').scrollTop = y; if (rec) { const c = $('#mesa'); rec.tela = c; c.width = rec.w; c.height = rec.h; rec.pintar(); } verPeca();
}
function recortado() { const c = rec.final(); if (!c) return false; const k = Math.min(1, 640 / Math.max(c.width, c.height)), o = document.createElement('canvas'); o.width = Math.max(1, Math.round(c.width * k)); o.height = Math.max(1, Math.round(c.height * k)); o.getContext('2d').drawImage(c, 0, 0, o.width, o.height); let u = o.toDataURL('image/webp', .9); recMini = u; ed.prop = o.height / o.width; ed.recNovo = o; const d = o.getContext('2d').getImageData(0, 0, o.width, o.height).data, H = {}; for (let i = 0; i < d.length; i += 28) if (d[i + 3] > 200) { const q = [d[i] >> 4, d[i + 1] >> 4, d[i + 2] >> 4].join(), h = H[q] ??= [0, 0, 0, 0]; h[0]++; for (let j = 0; j < 3; j++) h[j + 1] += d[i + j]; } const m = Object.values(H).sort((a, b) => b[0] - a[0])[0]; if (m && !ed.corFixa) ed.cor = '#' + m.slice(1).map(v => Math.round(v / m[0]).toString(16).padStart(2, '0')).join(''); return true; }
async function imagem(f, max = 1400) { const u = URL.createObjectURL(f), i = new Image(); i.src = u; try { await i.decode(); } catch { throw new Error('Não consegui abrir essa imagem. Tente JPG ou PNG.'); } finally { URL.revokeObjectURL(u); } const k = Math.min(1, max / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); return c; }
const blob = (c, t = 'image/jpeg') => new Promise(r => c.toBlob(r, t, .9));
async function usarFoto(f) { try { const im = await imagem(f); if (!ed) abrir(); ed.fonte = im; ed.usaFoto = true; ed.aj = {}; modo = 'varinha'; rec = new Recorte(document.createElement('canvas'), im); tol = rec.automatico() || 20; recortado(); desenharEd(); } catch (e) { console.warn(e); avisar(e.message); } }
const atualizaRec = () => { if (recortado()) verPeca(); };
function fecharEd() { ed = rec = null; recMini = ''; $('#editor').close(); desenhar(); }
async function guardar() {
  const b = $('#e-salvar'); b.disabled = true; b.textContent = 'Guardando...'; const p = { ...ed, nome: ed.nome.trim() || TIPOS[ed.tipo].n };
  try { if (ed.recNovo && ed.usaFoto) { if (!rec.final()) throw new Error('O recorte ficou vazio. Toque em Desfazer.'); Object.assign(p, await banco.foto(await blob(ed.recNovo, 'image/webp'))); } else if (!ed.usaFoto) { delete p.recorte; delete p.fotoId; } } catch (e) { b.disabled = false; b.textContent = 'Guardar peça'; return erroEd(e.message || 'A foto não foi enviada. Tente de novo.'); }
  marcar(); const q = gravarPeca(p); E.grupo = TIPOS[q.tipo].g; E.aba = 'roupas'; E.look = comPeca(E.look, q); ed = rec = null; recMini = ''; $('#editor').close(); mudou(); avisar('Peça guardada no armário.');
}
function erroEd(t) { const f = $('#editor footer'); f?.querySelector('p')?.remove(); const p = document.createElement('p'); p.textContent = t; p.style.cssText = 'flex:1;font-size:14px;align-self:center'; p.setAttribute('role', 'alert'); f?.prepend(p); }

// ---------- Claude
const pedir = (t, im) => claudeIA.json(t, im ? { images: [im] } : { cache: false });
async function identificar() {
  const b = $('#ident'), alvo = ed; b.disabled = true; b.textContent = 'Olhando a foto...';
  try {
    const r = await pedir(`A foto mostra uma peça de roupa, calçado ou acessório. Descreva só a peça principal. Responda apenas JSON: {"nome": nome curto em português, "tipo": uma de ${Object.keys(TIPOS).join('|')}, "cor":"#rrggbb" cor de fundo real, "cor2":"#rrggbb" cor da estampa, "cor3":"#rrggbb", "estampa": uma de ${Object.keys(ESTAMPAS).join('|')}, "tec": uma de ${Object.keys(TECIDOS).join('|')}, "gola": careca|v|u|quadrado|alta, "manga": sem|curta|media|longa, "cai": justa|regular|larga|over, "comp": cropped|curto|medio|longo, "renda": true se houver renda no decote}`, await blob(ed.fonte));
    if (ed !== alvo) return; const q = limpar({ ...r, id: ed.id, tipo: lista(TIPOS, r.tipo, ed.tipo) }); for (const k of ['cor2', 'cor3', 'estampa', 'tec', 'gola', 'manga', 'cai', 'comp', 'renda']) delete ed[k]; Object.assign(ed, q, { corFixa: 1 }); ed.nome = String(r.nome || '').slice(0, 40); desenharEd();
  } catch (e) { console.warn(e); if (ed === alvo) { erroEd('Não deu para identificar agora. Preencha à mão.'); b.disabled = false; b.textContent = 'Identificar com o Claude'; } }
}
async function daSelfie(f) {
  avisar('Montando sua boneca...'); try { const r = await pedir(`Esta é uma foto que a própria pessoa enviou para criar uma boneca de papel ilustrada inspirada nela. Aproxime com carinho. Responda apenas JSON: {"pele":"#rrggbb" tom médio da pele, "corCabelo":"#rrggbb", "pontas":"#rrggbb", "olhos":"#rrggbb", "batom":"#rrggbb" cor natural ou do batom, "cabelo": uma de ${Object.keys(CABELOS).join('|')}, "sobrancelha": 1 marcada|6 fina|8 natural|9 cheia, "rosto": oval|round|square|diamond|invertedtriangular, "ajustes": {números de -0.7 a 0.7 para headw, headfat, jaw, chinw, eyesize, eyeang, eyedist, mouthw, lipup, liplow, nosew}}`, await blob(await imagem(f, 1024)));
    marcar(); const a = { ...E.avatar }; for (const k of ['pele', 'corCabelo', 'pontas', 'olhos', 'batom']) if (HEX.test(r[k])) a[k] = r[k]; a.cabelo = lista(CABELOS, r.cabelo, a.cabelo); if ([1, 6, 8, 9].includes(+r.sobrancelha)) a.sobrancelha = +r.sobrancelha; if (['oval', 'round', 'square', 'diamond', 'invertedtriangular'].includes(r.rosto)) a.rosto = r.rosto; for (const k of ['headw', 'headfat', 'jaw', 'chinw', 'eyesize', 'eyeang', 'eyedist', 'mouthw', 'lipup', 'liplow', 'nosew']) { const v = +r.ajustes?.[k]; if (Number.isFinite(v)) a[k] = Math.max(-.7, Math.min(.7, v)); } E.avatar = a; zoom = true; mudou(); avisar('Pronto! Agora ajuste o que quiser.');
  } catch (e) { console.warn(e); avisar(e.message?.startsWith('Não consegui') ? e.message : 'Não deu para usar a foto agora. Tente mais tarde.'); }
}
async function pedirLook(t) {
  const b = $('#pedir button'); b.disabled = true; $('#resposta').textContent = 'Escolhendo peças...'; let m = 'Não consegui montar agora. Tente de novo em instantes.';
  try { const r = await pedir(`Você é estilista. Monte um look para: "${t}". Use só estas peças: ${JSON.stringify(pecas.map(p => ({ id: p.id, nome: p.nome, tipo: TIPOS[p.tipo].n, parte: TIPOS[p.tipo].g, cor: p.cor, estampa: p.estampa || 'liso' })))}. Regras: uma parte "inteiro" OU uma "cima" e uma "baixo"; um "pes"; no máximo um "sobre"; até três "extra". Responda apenas JSON: {"ids":[...],"motivo":"uma frase curta em português"}`); const L = (r.ids || []).map(peca).filter(Boolean), ok = L.filter((p, i) => !L.slice(0, i).some(q => conflito(p, q))); if (!ok.length) throw new Error('sem peças'); marcar(); E.look = ok.map(p => p.id); perfil(); desenhar(); m = String(r.motivo || '').slice(0, 240); } catch (e) { console.warn(e); } if ($('#resposta')) { $('#resposta').textContent = m; b.disabled = false; }
}

// ---------- eventos
function caixa(tit, html, ok, fn) { const d = $('#caixa'); d.innerHTML = `<header>${tit}</header><form><div class="corpo um">${html}</div><footer><button class="claro" type="button" id="nao">Cancelar</button><button class="forte">${ok}</button></footer></form>`; $('#nao').onclick = () => d.close(); d.querySelector('form').onsubmit = e => { e.preventDefault(); fn(); d.close(); }; d.showModal(); }
const mudarAv = o => { marcar(); Object.assign(E.avatar, o); mudou(); };
const ACOES = {
  lupa: () => { zoom = !zoom; desenhar(); pintar(); }, surpresa,
  desfazer: () => { const p = passado.pop(); if (!p) return; const [l, a, c] = JSON.parse(p), antes = new Map(c.map(q => [q.id, q])); for (const q of pecas) { const o = antes.get(q.id); if (q.em && !o?.em) banco.tirar('p_' + q.id); else if (o?.em && JSON.stringify(o) !== JSON.stringify(q)) banco.por('p_' + q.id, o); } for (const o of c) if (o.em && !pecas.some(q => q.id === o.id)) banco.por('p_' + o.id, o); pecas = c; E.ocultos = E.ocultos.filter(i => !antes.has(i)); E.look = l; E.avatar = a; mudou(); },
  salvar: () => { if (!vestidas().length) return avisar('Vista alguma peça antes de salvar.'); caixa('Salvar look', `<label class="campo">Nome do look<input type="text" id="l-nome" maxlength="30" value="Look ${looks.length + 1}"></label>`, 'Salvar', () => { const l = { id: uid(), nome: $('#l-nome').value.trim() || 'Look', ids: [...E.look], em: Date.now() }; looks.unshift(l); banco.por('l_' + l.id, l); E.aba = 'looks'; pintar(true); avisar('Look salvo.'); }); $('#l-nome').select(); },
};
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.aba) { E.aba = d.aba; const z = d.aba === 'boneca' && !['inicio', 'corpo'].includes(E.sec); if (z !== zoom) { zoom = z; desenhar(); } pintar(true); } else if (d.ferr) { E.ferr = d.ferr; pintar(); dica(FERR[d.ferr][1]); } else if (d.acao) ACOES[d.acao]();
  else if (d.tinta) { E.cor = d.tinta; E.ferr = 'balde'; pintar(); dica(FERR.balde[1]); } else if (d.grupo) { E.grupo = d.grupo; pintar(true); } else if (d.vestir) alternar(d.vestir); else if (d.editar) abrir(peca(d.editar)); else if ('nova' in d) abrir();
  else if ('limpar' in d) caixa('Tirar os exemplos?', '<p>Ficam só as peças que você cadastrou ou editou.</p>', 'Tirar', () => { marcar(); E.ocultos = EXEMPLOS.map(p => p.id); pecas = pecas.filter(p => p.em); E.look = E.look.filter(peca); mudou(); });
  else if (d.sec) { E.sec = d.sec; zoom = !['inicio', 'corpo'].includes(d.sec); desenhar(); pintar(true); } else if (d.base) { const c = { v: 2 }; for (const k of ['altura', 'busto', 'cintura', 'quadril']) if (E.avatar[k]) c[k] = E.avatar[k]; marcar(); E.avatar = { ...PADRAO, ...ROSTOS[d.base], ...c }; mudou(); } else if (d.pose) { E.pose = d.pose; mudou(); } else if (d.cena) { E.cena = d.cena; perfil(); pintar(); }
  else if ('forma' in d) mudarAv({ rosto: d.forma }); else if (d.cabelo) mudarAv({ cabelo: d.cabelo }); else if (d.sob) mudarAv({ sobrancelha: +d.sob }); else if (d.cor) mudarAv({ [d.cor]: d.v, ...(d.cor === 'batom' ? { fBatom: Math.max(.7, E.avatar.fBatom || 0) } : {}) });
  else if (d.prender) { presas.has(d.prender) ? presas.delete(d.prender) : presas.add(d.prender); pintar(); } else if (d.trocar) trocarUma(d.trocar);
  else if (Object.keys(SORTE).some(k => { const v = b.getAttribute('data-sorte-' + k); if (v) E.sorte = { ...E.sorte, [k]: v }; return v; })) { perfil(); pintar(); }
  else if (d.usar) { marcar(); E.look = looks.find(l => l.id === d.usar).ids.filter(peca); mudou(); } else if (d.apagar) { const l = looks.find(x => x.id === d.apagar); caixa('Apagar este look?', `<p>As peças de ${esc(l.nome)} continuam no guarda-roupa.</p>`, 'Apagar', () => { looks = looks.filter(x => x !== l); banco.tirar('l_' + l.id); pintar(); }); }
  else if (b.id === 'e-cancelar') fecharEd(); else if (b.id === 'e-salvar') guardar(); else if (b.id === 'ident') identificar(); else if (b.id === 'r-volta') { rec.volta(); atualizaRec(); } else if (d.modo) { modo = d.modo; desenharEd(); } else if (d.usa) { ed.usaFoto = d.usa === '1'; desenharEd(); }
  else if (b.id === 'e-tirar') { const p = peca(ed.id); fecharEd(); caixa('Tirar do guarda-roupa?', `<p>${esc(p.nome)} sai do armário e dos looks salvos.</p>`, 'Tirar', () => { marcar(); tirarPeca(p); mudou(); }); }
  else if (ed) for (const k of ['estampa', 'tec', 'gola', 'manga', 'cai', 'comp']) { const v = b.getAttribute('data-e-' + k); if (v !== null) { ed[k] = v; desenharEd(); } }
});
let marcado = 0;
document.addEventListener('input', e => {
  const t = e.target, d = t.dataset; if (d.s || d.corl) { if (Date.now() - marcado > 900) marcar(); marcado = Date.now(); E.avatar[d.s || d.corl] = d.s ? +t.value : t.value; desenhar(); perfil(); }
  else if (t.id === 'cor') { E.cor = t.value; E.ferr = 'balde'; dica(FERR.balde[1]); } else if (d.ec) { ed[d.ec] = t.value; ed.corFixa = 1; verPeca(); } else if (d.aj) { ed.aj = { ...ed.aj, [d.aj]: +t.value }; verPeca(); } else if (t.id === 'e-nome') ed.nome = t.value; else if (d.ck) { ed[d.ck] = t.checked; verPeca(); }
});
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset; if (t.id === 'cor') pintar(); else if (t.id === 'e-tipo') { ed.tipo = t.value; for (const k of ['gola', 'manga', 'cai', 'comp']) delete ed[k]; ed.aj = {}; desenharEd(); } else if ((t.id === 'foto' || t.id === 'foto-nova') && t.files[0]) usarFoto(t.files[0]); else if (t.id === 'selfie' && t.files[0]) daSelfie(t.files[0]); else if (t.id === 'tol') { tol = +t.value; rec.guarda(); rec.automatico(tol); atualizaRec(); }
  else if (d.m) { const v = +t.value; if (!t.value && d.m !== 'altura') { marcar(); delete E.avatar[d.m]; } else if (!v || v < +t.min || v > +t.max) { t.value = E.avatar[d.m] || ''; return avisar(`Use um valor entre ${t.min} e ${t.max} cm.`); } else { marcar(); E.avatar[d.m] = v; } desenhar(); perfil(); }
});
document.addEventListener('submit', e => { if (e.target.id === 'pedir') { e.preventDefault(); const v = $('#pedido').value.trim(); if (v) pedirLook(v); } });
$('#editor').addEventListener('cancel', e => { e.preventDefault(); fecharEd(); });
// boneca: cada ferramenta age no que foi tocado
$('#boneca').addEventListener('pointerdown', e => {
  const g = e.target.closest('[data-peca]'), al = e.target.closest('[data-alvo]')?.dataset.alvo, p = g && peca(g.dataset.peca), T = E.ferr;
  if (T === 'borracha') return p ? alternar(p.id) : avisar('Toque em uma peça de roupa para tirar.'); if (T === 'lapis') return p ? abrir(p) : avisar('Toque em uma peça para editar. O resto fica na aba Boneca.');
  if (T === 'balde') { if (p) { if (p.recorte) return avisar('Peça de foto não muda de cor com o balde.'); marcar(); gravarPeca({ ...p, cor: E.cor }); return mudou(); } if (al === 'cabelo') return mudarAv({ corCabelo: E.cor, pontas: clara(E.cor, .22) }); if (al === 'batom') return mudarAv({ batom: E.cor, fBatom: 1 }); return avisar('O balde pinta roupa, cabelo e boca.'); }
  if (!p) return; dica(p.nome); if (!p.recorte) return; e.preventDefault(); const s = $('#boneca'), m = s.getScreenCTM(), x0 = e.clientX, y0 = e.clientY, a = { x: 0, y: 0, ...p.aj }; let q = p, mexeu = false; s.setPointerCapture(e.pointerId);
  s.onpointermove = v => { const dx = (v.clientX - x0) / m.a, dy = (v.clientY - y0) / m.d; if (!mexeu && Math.hypot(dx, dy) < 4) return; if (!mexeu) { marcar(); mexeu = true; } q = { ...p, aj: { ...a, x: a.x + dx, y: a.y + dy } }; pecas[pecas.findIndex(w => w.id === p.id)] = q; $('#boneca').innerHTML = boneca(E.avatar, atuais(), 'v', E.pose); };
  s.onpointerup = s.onpointercancel = () => { s.onpointermove = s.onpointerup = s.onpointercancel = null; if (mexeu) { gravarPeca(q); pintar(); } };
});
// mesa de recorte
document.addEventListener('pointerdown', e => {
  const c = e.target; if (c.id !== 'mesa' || !rec) return; e.preventDefault(); c.setPointerCapture(e.pointerId); const ps = v => { const r = c.getBoundingClientRect(); return [(v.clientX - r.left) / r.width * rec.w, (v.clientY - r.top) / r.height * rec.h]; }, r = Math.max(rec.w, rec.h) * .024, P = [ps(e)];
  if (modo === 'varinha') { rec.varinha(...P[0], tol); return atualizaRec(); } if (modo !== 'laco') { rec.guarda(); rec.pincel(...P[0], r, +(modo === 'voltar')); rec.pintar(); }
  c.onpointermove = v => { const q = ps(v), a = P.at(-1); P.push(q); if (modo === 'laco') return rec.pintar(P); const n = Math.ceil(Math.hypot(q[0] - a[0], q[1] - a[1]) / (r * .5)) || 1; for (let i = 1; i <= n; i++) rec.pincel(a[0] + (q[0] - a[0]) * i / n, a[1] + (q[1] - a[1]) * i / n, r, +(modo === 'voltar')); rec.pintar(); };
  c.onpointerup = c.onpointercancel = () => { c.onpointermove = c.onpointerup = c.onpointercancel = null; if (modo === 'laco') { if (P.length > 8) rec.laco(P); else rec.pintar(); } atualizaRec(); };
});

async function iniciar() {
  const d = window.claude?.hot?.data; if (d) for (const k of ['aba', 'grupo', 'sec']) if (d[k]) E[k] = d[k];
  try { lerTudo(await banco.abrir()); } catch (e) { console.error(e); pecas = [...EXEMPLOS]; }
  banco.aoFalhar = () => avisar('Não consegui salvar a última mudança.'); desenhar(); pintar(); dica(FERR.mao[1]); document.body.dataset.pronto = 1;
  if (banco.falhou) avisar('Não consegui ler o que você salvou. Recarregue antes de editar.'); else if (banco.semConta) avisar('Sem conta conectada: salvando só neste navegador.');
  claudeIA = await window.claude?.use?.('sample').catch(() => null) || null; if (claudeIA) { vendoFotos = !!(await claudeIA.limits().catch(() => null))?.images; pintar(); if (ed) desenharEd(); }
}
window.claude?.hot?.snapshot?.(() => ({ aba: E.aba, grupo: E.grupo, sec: E.sec }));
iniciar();
