import * as C from './corpo.js';
import { Avatar, POSES, padrao } from './avatar.js';
import { CENARIOS } from './cenarios.js';
import { TIPOS, GRUPOS, ESTAMPAS, TECIDOS, opcoes, forma } from './roupas.js';
import { EXEMPLOS, LOOK0, ROSTOS, Banco } from './dados.js';

const $ = s => document.querySelector(s), esc = t => String(t ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6), hex = c => /^#[0-9a-f]{6}$/i.test(c) ? c : '#cccccc';
const banco = new Banco(); let av, atelier, claudeIA = null, vendoFotos = false;
const E = { aba: 'roupas', grupo: 'cima', sec: 'inicio', look: [...LOOK0], avatar: { ...padrao(), ...ROSTOS[0] }, cena: 'closet', pose: 'natural', ocultos: [] };
let pecas = [], looks = [], passado = [];

// ---------- estado
const peca = id => pecas.find(p => p.id === id), vestidas = () => E.look.map(peca).filter(Boolean);
function lerTudo(m) {
  const p = m.perfil; if (p) for (const k of ['look', 'avatar', 'cena', 'pose', 'ocultos']) if (p[k]) E[k] = k === 'avatar' ? { ...padrao(), ...p[k] } : p[k];
  if (!CENARIOS[E.cena]) E.cena = 'closet'; if (!POSES[E.pose]) E.pose = 'natural';
  const minhas = Object.entries(m).filter(([k, v]) => k.startsWith('p_') && v && TIPOS[v.tipo]).map(([, v]) => v), ids = new Set(minhas.map(p => p.id));
  pecas = [...minhas.sort((a, b) => (b.em || 0) - (a.em || 0)), ...EXEMPLOS.filter(p => !ids.has(p.id) && !E.ocultos.includes(p.id))];
  looks = Object.entries(m).filter(([k, v]) => k.startsWith('l_') && v?.ids).map(([, v]) => v).sort((a, b) => b.em - a.em);
}
const perfil = () => banco.por('perfil', { look: E.look, avatar: E.avatar, cena: E.cena, pose: E.pose, ocultos: E.ocultos });
function marcar() { passado.push(JSON.stringify([E.look, E.avatar])); if (passado.length > 40) passado.shift(); $('#desfazer').disabled = false; }
function avisar(t) { const a = $('#aviso'); a.textContent = t; a.classList.add('on'); clearTimeout(avisar.t); avisar.t = setTimeout(() => a.classList.remove('on'), 2800); }
let pend = 0; function vestir(remontar) { pend = Math.max(pend, remontar ? 2 : 1); }

/** cada parte do corpo aceita uma peça; vestido tira cima e baixo */
function alternar(id) {
  const p = peca(id), g = TIPOS[p.tipo].g; marcar();
  if (E.look.includes(id)) E.look = E.look.filter(x => x !== id);
  else {
    const conflito = q => { const h = TIPOS[q.tipo].g; if (g === 'extra' || h === 'extra') return q.tipo === p.tipo || (['bone', 'chapeu'].includes(q.tipo) && ['bone', 'chapeu'].includes(p.tipo)); return h === g || (g === 'inteiro' && (h === 'cima' || h === 'baixo')) || (h === 'inteiro' && (g === 'cima' || g === 'baixo')); };
    E.look = [...E.look.filter(x => peca(x) && !conflito(peca(x))), id];
    av.salto2 = 0;
  }
  vestir(); perfil(); pintar();
}

// ---------- cor
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
function hsl(h) { const [r, g, b] = rgb(hex(h)).map(v => v / 255), M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m, l = (M + m) / 2; let q = 0; if (d) q = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return [q * 60, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l]; }
const neutra = c => { const [h, s, l] = hsl(c); return s < .2 || l < .16 || l > .9 || (h > 15 && h < 50 && s < .5); };
function combina(l) {   // nota de harmonia: neutros sempre, poucos tons vivos, uma estampa
  let n = 0; const v = l.filter(p => !['oculos', 'brincos', 'colar'].includes(p.tipo)), viv = v.filter(p => !neutra(p.cor)), est = v.filter(p => p.estampa && p.estampa !== 'liso');
  n -= Math.max(0, est.length - 1) * 3; n -= Math.max(0, viv.length - 2) * 1.5;
  for (let i = 0; i < viv.length; i++) for (let j = i + 1; j < viv.length; j++) { let d = Math.abs(hsl(viv[i].cor)[0] - hsl(viv[j].cor)[0]); d = Math.min(d, 360 - d); n += d < 35 ? 1 : d > 150 ? .8 : d > 60 && d < 110 ? -.8 : 0; }
  const L = v.map(p => hsl(p.cor)[2]); return n + (Math.max(...L) - Math.min(...L)) * 1.2 + Math.random() * 1.2;
}
function surpresa() {
  const g = k => pecas.filter(p => TIPOS[p.tipo].g === k), um = a => a[Math.random() * a.length | 0], T = [];
  for (let i = 0; i < 60; i++) { const l = [], vt = g('inteiro'); if (vt.length && (Math.random() < .28 || !g('cima').length || !g('baixo').length)) l.push(um(vt)); else l.push(um(g('cima')), um(g('baixo'))); l.push(um(g('pes'))); if (Math.random() < .35) l.push(um(g('sobre'))); const ex = g('extra'); if (Math.random() < .7) l.push(um(ex)); if (Math.random() < .35) l.push(um(ex)); const f = l.filter(Boolean).filter((p, i, a) => a.findIndex(q => q.tipo === p.tipo) === i && !(p.tipo === 'chapeu' && a.some(q => q.tipo === 'bone'))); T.push([combina(f), f.map(p => p.id)]); }
  const at = [...E.look].sort().join(); const b = T.filter(t => [...t[1]].sort().join() !== at).sort((a, b) => b[0] - a[0])[0]; if (!b?.[1].length) return avisar('Cadastre algumas peças primeiro.');
  marcar(); E.look = b[1]; vestir(); perfil(); pintar();
}

// ---------- miniaturas: um segundo palco, com manequim
const minis = new Map(); let filaMini = [];
const chave = p => JSON.stringify([p.tipo, p.cor, p.cor2, p.cor3, p.estampa, p.tec, p.gola, p.manga, p.cai, p.comp, p.escala, p.foto?.slice(-40)]);
function mini(p) { const k = 'p' + chave(p); if (minis.has(k)) return minis.get(k); if (!filaMini.some(f => f.k === k)) filaMini.push({ k, p }); return null; }
const chLook = l => 'l' + JSON.stringify([l.ids.map(i => peca(i) && chave(peca(i))), E.avatar]);
function miniLook(l) { const k = chLook(l); if (minis.has(k)) return minis.get(k); if (!filaMini.some(f => f.k === k)) filaMini.push({ k, l }); return null; }
const MANEQUIM = { ...padrao(), cabelo: 'careca', pele: '#e9dcd6', batom: '#e9dcd6', fBatom: 0, fBlush: 0, fSombra: 0, peso: .4 };
let modoAt = '';
function processarMini() {
  const f = filaMini.shift(); if (!f) return; if (minis.has(f.k)) return;
  if (!atelier) { atelier = new Avatar(document.createElement('canvas'), { alpha: true }); atelier.cenario('closet'); atelier.calmo = true; atelier.fundo.visible = atelier.piso.visible = false; }
  const a = atelier; a.pose = 'provador';
  if (f.l || f.r) { a.look = f.l ? f.l.ids.map(peca).filter(Boolean) : []; a.pose = 'natural'; const q = f.r ? { ...padrao(), ...f.r } : E.avatar; const ch = JSON.stringify(q); if (modoAt !== ch) { a.montar(q); modoAt = ch; } else a.vestir(a.look); }
  else { if (modoAt !== 'm') { a.look = []; a.montar(MANEQUIM); modoAt = 'm'; } a.vestir([f.p]); }
  for (const m of [a.mOlhos, a.mCil, a.mSob]) m.visible = !f.p;
  const g = f.p && TIPOS[f.p.tipo].g, t = f.p?.tipo, h = a.med.altura / 10, C2 = f.r ? [h * .915, 11.5] : f.l ? [h * .5, h * 2.5] : ['oculos', 'brincos', 'bone', 'chapeu', 'cachecol'].includes(t) ? [h * .91, 12] : t === 'colar' ? [h * .8, 13] : t === 'cinto' ? [h * .59, 13] : t === 'bolsa' ? [h * .6, 26] : { cima: [h * .685, 17], sobre: [h * .62, 24], baixo: [h * .33, 29], inteiro: [h * .53, 36], pes: [h * .06, 12] }[g];
  a.foco = { y: C2[0], d: C2[1] }; a.alvo = { ...a.foco }; a.ang = g === 'pes' ? .7 : t === 'bolsa' ? .6 : f.l ? .15 : .28; a.vang = 0; const W = f.l ? 240 : f.r ? 172 : 200, H = f.l ? 320 : 200; a.w = W; a.h = H; a.margem = {}; a.r.setPixelRatio(1); a.r.setSize(W, H, false); a.t = 0; a.posar(0, true); a.quadro(0);
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); if (f.l) { const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#fbd3c4'); gr.addColorStop(1, '#f3a48e'); x.fillStyle = gr; x.fillRect(0, 0, W, H); } x.drawImage(a.r.domElement, 0, 0, W, H); const u = c.toDataURL('image/webp', .85); minis.set(f.k, u);
  document.querySelectorAll('[data-mini]').forEach(d => { if (d.dataset.mini === f.k) { const i = new Image(); i.src = u; i.alt = ''; d.replaceWith(i); } });
}
const img = (u, k) => u ? `<img src="${esc(u)}" alt="">` : `<div class="vazio" data-mini="${esc(k)}"></div>`;

// ---------- painel
const chip = (attr, itens, at) => Object.entries(itens).map(([k, n]) => `<button ${attr}="${k}" aria-pressed="${k === String(at)}">${esc(n)}</button>`).join('');
const PELES = ['#f6d7c0', '#efc6a8', '#e0ad8a', '#c68863', '#b9794f', '#8d5a3c', '#6f4430', '#5e3a28', '#4a2c20', '#33201a'], CABS = ['#140d0b', '#2e1a12', '#4a2c1c', '#7a4a28', '#a8743c', '#d6a566', '#e8cf9a', '#8a2f1c', '#b0b0b4', '#c94f7c', '#3f5fae', '#6a3f8c'], OLHOS = ['#24140c', '#5a3018', '#8a5a2a', '#6b7a3a', '#4f7a6a', '#3f6f9a', '#7a8a94'], BOCAS = ['#b8434f', '#d0606a', '#e58a86', '#8f2436', '#c3283c', '#7a3a34', '#a04a6a'];
const CABELOS = { cachocurto: 'Cacheado curto', cachomedio: 'Cacheado médio', cacholongo: 'Cacheado longo', ondamedia: 'Ondulado médio', ondalonga: 'Ondulado longo', long01: 'Liso longo', bob02: 'Chanel', ponytail01: 'Rabo de cavalo', braid01: 'Trança', afro01: 'Crespo', short01: 'Curtinho', short02: 'Curto com volume', short03: 'Franja lateral', short04: 'Raspado', careca: 'Careca' };
const SEC = { inicio: 'Começar', corpo: 'Corpo', rosto: 'Rosto', cabelo: 'Cabelo', olhos: 'Olhos', nariz: 'Nariz e boca', maq: 'Pele e make' };
const S = { corpo: [['peso', 'Peso', 0, 1], ['musc', 'Músculos', 0, 1], ['masc', 'Traços masculinos', 0, 1], ['seios', 'Seios', 0, 1], ['shoulder', 'Ombros'], ['arm', 'Braços'], ['belly', 'Barriga'], ['butt', 'Bumbum'], ['thigh', 'Coxas'], ['calf', 'Panturrilhas']], rosto: [['headw', 'Largura do rosto'], ['headh', 'Comprimento'], ['headfat', 'Bochechas cheias'], ['cheekbone', 'Maçãs do rosto'], ['jaw', 'Mandíbula'], ['chinw', 'Largura do queixo'], ['chinh', 'Altura do queixo'], ['chinp', 'Queixo para a frente'], ['forehead', 'Testa'], ['age', 'Marcas de idade', -.3, 1], ['neckw', 'Espessura do pescoço'], ['af', 'Traços africanos', 0, 1], ['as', 'Traços asiáticos', 0, 1], ['eu', 'Traços europeus', 0, 1]], olhos: [['eyesize', 'Tamanho'], ['eyeopen', 'Abertura'], ['eyedist', 'Distância'], ['eyeang', 'Inclinação'], ['epic', 'Prega da pálpebra'], ['browh', 'Altura da sobrancelha'], ['browang', 'Arco da sobrancelha']], nariz: [['nosew', 'Largura do nariz'], ['noseh', 'Comprimento do nariz'], ['nosed', 'Projeção do nariz'], ['nosepoint', 'Ponta para cima'], ['nosetip', 'Ponta larga'], ['nosehump', 'Dorso'], ['noseflare', 'Asas do nariz'], ['mouthw', 'Largura da boca'], ['lipup', 'Lábio de cima'], ['liplow', 'Lábio de baixo'], ['sorriso', 'Sorriso', 0, .7]] };
const desl = ([k, n, a = -1, b = 1]) => `<label class="desl"><span>${n}</span><output>${Math.round((E.avatar[k] ?? 0) * 100)}</output><input type="range" id="s-${k}" data-s="${k}" min="${a}" max="${b}" step=".02" value="${E.avatar[k] ?? 0}"></label>`;
const cores = (k, L) => `<div class="cores">${L.map(c => `<button data-cor="${k}" data-v="${c}" style="background:${c}" aria-label="Cor ${c}" aria-pressed="${c === E.avatar[k]}"></button>`).join('')}<input type="color" id="c-${k}" data-corl="${k}" value="${hex(E.avatar[k])}" aria-label="Outra cor"></div>`;

function pintar(topo) {
  document.querySelectorAll('#abas button').forEach(b => b.setAttribute('aria-selected', b.dataset.aba === E.aba));
  const ops = (o, at) => Object.entries(o).map(([k, n]) => `<option value="${k}" ${k === at ? 'selected' : ''}>${n}</option>`).join('');
  $('#cena').innerHTML = ops(Object.fromEntries(Object.entries(CENARIOS).map(([k, v]) => [k, v.nome])), E.cena);
  $('#pose').innerHTML = ops(Object.fromEntries(Object.entries(POSES).filter(([k]) => k !== 'provador').map(([k, v]) => [k, v.nome])), E.pose);
  const P = $('#painel'), y = P.scrollTop, tx = P.querySelector('.trilho')?.scrollLeft || 0; P.innerHTML = { roupas: telaRoupas, avatar: telaAvatar, looks: telaLooks }[E.aba](); P.scrollTop = topo ? 0 : y; const t = P.querySelector('.trilho'); if (t) t.scrollLeft = tx;
}
function telaRoupas() {
  const l = pecas.filter(p => TIPOS[p.tipo].g === E.grupo), ex = l.some(p => p.id.startsWith('ex') && !p.em);
  return `<div class="trilho">${chip('data-grupo', GRUPOS, E.grupo)}</div><section><button class="nova forte" data-nova>Adicionar peça minha</button><div class="grade">${l.map(p => `<div class="peca" data-on="${+E.look.includes(p.id)}"><button data-vestir="${esc(p.id)}" aria-pressed="${E.look.includes(p.id)}">${img(mini(p), 'p' + chave(p))}<span>${esc(p.nome)}</span></button><button class="ed" data-editar="${esc(p.id)}" aria-label="Editar ${esc(p.nome)}">Editar</button></div>`).join('')}</div>${l.length ? '' : '<p class="nota">Nada aqui ainda. Adicione sua primeira peça.</p>'}${ex ? '<p class="nota">Há peças de exemplo misturadas às suas. <button class="claro" data-limpar>Tirar os exemplos</button></p>' : ''}</section>`;
}
function telaAvatar() {
  const a = E.avatar, s = E.sec; let h = '';
  if (s === 'inicio') h = `<h2>Escolha um ponto de partida</h2><div class="bases">${ROSTOS.map((r, i) => { const k = 'r' + i, u = minis.get(k); if (!u && !filaMini.some(f => f.k === k)) filaMini.push({ k, r }); return `<button data-base="${i}" aria-label="Rosto ${i + 1}">${img(u, k)}</button>`; }).join('')}</div>${claudeIA && vendoFotos ? '<h3>Ou parta de uma foto sua</h3><p class="nota">O Claude olha a foto e aproxima tom de pele, cabelo e formato do rosto. A foto não fica salva.</p><label class="botao">Escolher foto<input type="file" id="selfie" accept="image/*"></label>' : ''}<p class="nota">Depois refine em Corpo, Rosto, Cabelo e nas outras seções.</p>`;
  if (s === 'corpo') { const c = (k, n, x, y) => `<label>${n} (cm)<input type="number" inputmode="numeric" id="m-${k}" data-m="${k}" min="${x}" max="${y}" value="${k === 'altura' ? a.altura : a[k] || ''}" placeholder="${av?.med?.[k] || ''}"></label>`; h = `<h2>Suas medidas</h2><div class="campos">${c('altura', 'Altura', 140, 205)}${c('busto', 'Busto', 70, 150)}${c('cintura', 'Cintura', 50, 150)}${c('quadril', 'Quadril', 70, 160)}</div><p class="nota" id="med"></p><h3>Ajuste fino</h3>${S.corpo.map(desl).join('')}`; }
  if (s === 'rosto') h = `<h2>Formato</h2><div class="op">${chip('data-forma', { '': 'Natural', oval: 'Oval', round: 'Redondo', square: 'Quadrado', rectangular: 'Retangular', triangular: 'Triangular', invertedtriangular: 'Coração', diamond: 'Diamante' }, a.rosto || '')}</div>${S.rosto.map(desl).join('')}`;
  if (s === 'cabelo') h = `<h2>Corte</h2><div class="op">${chip('data-cabelo', CABELOS, a.cabelo)}</div><h3>Cor</h3>${cores('corCabelo', CABS)}<h3>Pontas</h3>${cores('pontas', CABS)}`;
  if (s === 'olhos') h = `<h2>Cor dos olhos</h2>${cores('olhos', OLHOS)}<h3>Sobrancelha</h3><div class="op">${chip('data-sob', { 8: 'Natural', 1: 'Marcada', 6: 'Fina', 9: 'Cheia', 12: 'Penteada' }, a.sobrancelha)}</div>${S.olhos.map(desl).join('')}`;
  if (s === 'nariz') h = S.nariz.map(desl).join('');
  if (s === 'maq') h = `<h2>Tom de pele</h2>${cores('pele', PELES)}<h3>Batom</h3>${cores('batom', BOCAS)}${desl(['fBatom', 'Intensidade do batom', 0, 1])}${desl(['fBlush', 'Blush', 0, 1])}<h3>Sombra</h3>${cores('sombra', ['#6b3a30', '#8a5a4a', '#c98a5a', '#7a4a6a', '#3a5a7a', '#2a2024'])}${desl(['fSombra', 'Intensidade da sombra', 0, 1])}`;
  return `<div class="trilho">${chip('data-sec', SEC, s)}</div><section>${h}</section>`;
}
function telaLooks() {
  return `<section>${claudeIA ? '<h2>Peça um look ao Claude</h2><form id="pedir"><label class="campo">Para onde você vai?<input type="text" id="pedido" maxlength="200" placeholder="Jantar à noite, uns 18 graus" value=""></label><button class="nova claro" style="margin-top:8px">Montar com as minhas peças</button></form><p class="nota" id="resposta"></p>' : ''}<h2>Looks salvos</h2>${looks.length ? `<div class="looks">${looks.map(l => `<div class="look"><button data-usar="${esc(l.id)}" aria-label="Vestir ${esc(l.nome)}">${img(miniLook(l), chLook(l))}</button><div><span>${esc(l.nome)}</span><button data-apagar="${esc(l.id)}">Apagar</button></div></div>`).join('')}</div>` : '<p class="nota">Vista uma combinação e toque em Salvar look. Ela aparece aqui com a foto do seu avatar.</p>'}</section>`;
}

// ---------- editor de peça
let ed = null, edFoto = null;
function abrirEditor(p) { E.antes = [...E.look]; edFoto = null; ed = p ? { ...p } : { id: uid(), nova: 1, nome: '', tipo: Object.keys(TIPOS).find(t => TIPOS[t].g === E.grupo), cor: '#d94a5c', estampa: 'liso', tec: 'algodao' }; if (!p) { const g = TIPOS[ed.tipo].g; E.look = E.look.filter(i => peca(i) && TIPOS[peca(i).tipo].g !== g && !(g === 'inteiro' && ['cima', 'baixo'].includes(TIPOS[peca(i).tipo].g)) && !(['cima', 'baixo'].includes(g) && TIPOS[peca(i).tipo].g === 'inteiro')); } else if (!E.look.includes(p.id)) { const s = passado.length; alternar(p.id); passado.length = s; } desenharEd(); $('#editor').show(); vestir(); }
function desenharEd() {
  const t = TIPOS[ed.tipo], o = opcoes(ed.tipo), f = forma(ed), tecido = !['extra', 'pes'].includes(t.g) || ed.tipo === 'cachecol', y = $('#editor .rola')?.scrollTop || 0, nCor = ['liso', undefined, 'foto', 'tecido'].includes(ed.estampa) ? 1 : ['xadrez', 'floral', 'tiedye'].includes(ed.estampa) ? 3 : 2;
  const por = { gola: 'Decote', manga: 'Manga', cai: 'Caimento', comp: 'Comprimento' };
  $('#editor').innerHTML = `<div class="rola"><h2 style="margin-top:0">${ed.nova ? 'Nova peça' : 'Editar peça'}</h2>
  <div class="foto">${edFoto ? '<canvas id="corte" width="520" height="520"></canvas><label class="desl" style="width:260px"><span>Área da foto</span><input type="range" id="zoom" min=".15" max="1" step=".01" value="' + edFoto.t + '"></label><p class="nota">Arraste o quadrado sobre o tecido ou a estampa.</p>' : ''}<div class="linha"><label class="botao">${edFoto || ed.foto ? 'Trocar foto' : 'Usar foto da peça'}<input type="file" id="foto" accept="image/*"></label>${edFoto && claudeIA && vendoFotos ? '<button class="claro" id="ident">Identificar com o Claude</button>' : ''}</div></div>
  <label class="campo" style="margin-top:12px">Nome<input type="text" id="e-nome" maxlength="40" value="${esc(ed.nome)}" placeholder="${esc(t.n)}"></label>
  <label class="campo" style="margin-top:12px">Tipo<select id="e-tipo">${Object.entries(GRUPOS).map(([g, n]) => `<optgroup label="${n}">${Object.entries(TIPOS).filter(([, v]) => v.g === g).map(([k, v]) => `<option value="${k}" ${k === ed.tipo ? 'selected' : ''}>${v.n}</option>`).join('')}</optgroup>`).join('')}</select></label>
  <h3>Cores</h3><div class="cores">${['cor', 'cor2', 'cor3'].slice(0, tecido ? nCor : ['tenis', 'canoalto', 'chapeu', 'oculos'].includes(ed.tipo) ? 2 : 1).map((k, i) => `<input type="color" id="e-${k}" data-ec="${k}" value="${hex(ed[k] || ['', '#ffffff', '#e8566f'][i])}" aria-label="Cor ${i + 1}">`).join('')}</div>
  ${tecido ? `<h3>Estampa</h3><div class="op">${chip('data-e-estampa', Object.fromEntries(Object.entries(ESTAMPAS).filter(([k]) => !['foto', 'tecido'].includes(k) || edFoto || ed.foto)), ed.estampa || 'liso')}</div>${ed.estampa && ed.estampa !== 'liso' ? `<label class="desl"><span>Tamanho da estampa</span><input type="range" id="e-escala" min=".4" max="2" step=".05" value="${ed.escala || 1}"></label>` : ''}<h3>Tecido</h3><div class="op">${chip('data-e-tec', TECIDOS, ed.tec || f.tec || 'algodao')}</div>` : ''}
  ${Object.entries(o).map(([k, v]) => `<h3>${por[k]}</h3><div class="op">${chip('data-e-' + k, v, f[k])}</div>`).join('')}
  ${t.g === 'cima' ? `<label class="check"><input type="checkbox" id="e-dentro" ${ed.dentro ? 'checked' : ''}>Usar por dentro da calça ou saia</label>` : ''}
  ${ed.nova ? '' : '<h3>Remover</h3><button class="claro" id="e-tirar">Tirar do guarda-roupa</button>'}</div>
  <footer><button class="claro" id="e-cancelar">Cancelar</button><button class="forte" id="e-salvar">Guardar peça</button></footer>`;
  $('#editor .rola').scrollTop = y; if (edFoto) riscarCorte();
}
function riscarCorte() { const c = $('#corte'); if (!c) return; const x = c.getContext('2d'), { im, cx, cy, t } = edFoto, k = 520 / Math.max(im.width, im.height), w = im.width * k, h = im.height * k; c.width = w; c.height = h; x.drawImage(im, 0, 0, w, h); const s = t * Math.min(w, h), X = Math.min(w - s, Math.max(0, cx * w - s / 2)), Y = Math.min(h - s, Math.max(0, cy * h - s / 2)); edFoto.q = [X / k, Y / k, s / k]; x.fillStyle = '#33202e88'; x.beginPath(); x.rect(0, 0, w, h); x.rect(X, Y, s, s); x.fill('evenodd'); x.strokeStyle = '#fff'; x.lineWidth = 4; x.strokeRect(X, Y, s, s); }
function recortar() { const c = document.createElement('canvas'); c.width = c.height = 512; c.getContext('2d').drawImage(edFoto.im, ...edFoto.q, edFoto.q[2], 0, 0, 512, 512); edFoto.c = c; ed.foto = c.toDataURL('image/jpeg', .85); }
function coresDe(c) {   // k-médias simples no recorte
  const s = document.createElement('canvas'); s.width = s.height = 40; const x = s.getContext('2d'); x.drawImage(c, 0, 0, 40, 40); const d = x.getImageData(0, 0, 40, 40).data, P = []; for (let i = 0; i < d.length; i += 4) P.push([d[i], d[i + 1], d[i + 2]]);
  const dist = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2, K = [P[820]]; while (K.length < 3) K.push(P.reduce((m, p) => Math.min(...K.map(k => dist(k, p))) > Math.min(...K.map(k => dist(k, m))) ? p : m)); let n;
  for (let r = 0; r < 8; r++) { const s = K.map(() => [0, 0, 0, 0]); for (const p of P) { let b = 0; K.forEach((k, i) => { if (dist(k, p) < dist(K[b], p)) b = i; }); for (let q = 0; q < 3; q++) s[b][q] += p[q]; s[b][3]++; } s.forEach((v, i) => { if (v[3]) K[i] = v.slice(0, 3).map(q => q / v[3]); }); n = s.map(v => v[3]); }
  return K.map((k, i) => [n[i], '#' + k.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')]).sort((a, b) => b[0] - a[0]).map(v => v[1]);
}
async function abrirImagem(f, max = 1280) { const u = URL.createObjectURL(f), i = new Image(); i.src = u; try { await i.decode(); } catch { throw new Error('Não consegui abrir essa imagem. Tente JPG ou PNG.'); } finally { URL.revokeObjectURL(u); } const k = Math.min(1, max / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); return c; }
const paraBlob = (c, q = .86) => new Promise(r => c.toBlob(r, 'image/jpeg', q));
async function guardar() {
  const b = $('#e-salvar'); b.disabled = true; const p = { ...ed }; delete p.nova;
  try { const usa = ['foto', 'tecido'].includes(p.estampa); if (usa && edFoto) Object.assign(p, await banco.foto(await paraBlob(edFoto.c))); else if (!usa) { delete p.foto; delete p.fotoId; } }
  catch (e) { b.disabled = false; return avisar(e.message || 'A foto não foi enviada. Tente de novo.'); }
  p.nome = p.nome.trim() || TIPOS[p.tipo].n; p.em ||= Date.now(); const i = pecas.findIndex(q => q.id === p.id); if (i < 0) pecas.unshift(p); else pecas[i] = p; banco.por('p_' + p.id, p); E.grupo = TIPOS[p.tipo].g;
  ed = null; $('#editor').close(); E.look = E.look.filter(x => x !== p.id); alternar(p.id); avisar('Peça guardada'); }
function fecharEd() { E.look = E.antes; ed = null; $('#editor').close(); vestir(); pintar(); }

// ---------- Claude
const lista = (o, v, d) => v in o ? v : d;
async function pedirJson(txt, imagem) { return claudeIA.json(txt, imagem ? { images: [imagem] } : { cache: false }); }
async function identificar() {
  const b = $('#ident'); b.disabled = true; b.textContent = 'Olhando a foto...';
  try {
    const r = await pedirJson(`A foto mostra uma peça de roupa, calçado ou acessório. Descreva só a peça principal. Responda apenas JSON: {"nome": nome curto em português, "tipo": uma de ${Object.keys(TIPOS).join('|')}, "cor":"#rrggbb" cor de fundo real, "cor2":"#rrggbb", "cor3":"#rrggbb", "estampa": uma de ${Object.keys(ESTAMPAS).join('|')} (use "foto" se houver desenho ou texto na frente), "tec": uma de ${Object.keys(TECIDOS).join('|')}, "gola": careca|v|u|quadrado|alta, "manga": sem|curta|media|longa, "cai": justa|regular|larga|over, "comp": curto|medio|longo, "x":0..1,"y":0..1 centro do tecido ou da estampa na foto, "t":0.15..1 lado do quadrado que cobre a estampa em relação ao menor lado da foto}`, await paraBlob(edFoto.im));
    if (!ed) return; ed.tipo = lista(TIPOS, r.tipo, ed.tipo); ed.nome = String(r.nome || '').slice(0, 40); for (const k of ['cor', 'cor2', 'cor3']) if (/^#[0-9a-f]{6}$/i.test(r[k])) ed[k] = r[k]; ed.estampa = lista(ESTAMPAS, r.estampa, 'liso'); ed.tec = lista(TECIDOS, r.tec, 'algodao'); const o = opcoes(ed.tipo); for (const k of ['gola', 'manga', 'cai', 'comp']) if (o[k] && r[k] in o[k]) ed[k] = r[k]; else delete ed[k];
    if (r.x >= 0 && r.x <= 1 && r.y >= 0 && r.y <= 1) { edFoto.cx = +r.x; edFoto.cy = +r.y; } if (r.t >= .15 && r.t <= 1) edFoto.t = +r.t; desenharEd(); recortar(); vestir(); avisar('Confira os detalhes e guarde a peça');
  } catch (e) { console.warn(e); avisar('Não deu para identificar agora. Preencha à mão.'); if ($('#ident')) { $('#ident').disabled = false; $('#ident').textContent = 'Identificar com o Claude'; } }
}
async function daSelfie(f) {
  avisar('Montando seu avatar...');
  try {
    const c = await abrirImagem(f, 1024), n = [...S.rosto, ...S.olhos, ...S.nariz].map(s => s[0]).filter(k => !['af', 'as', 'eu', 'age', 'sorriso'].includes(k));
    const r = await pedirJson(`Esta é uma foto que a própria pessoa enviou para criar um avatar de jogo parecido com ela. Aproxime a aparência com carinho, no estilo de personagem bonito. Responda apenas JSON: {"pele":"#rrggbb" tom médio da pele sem brilho nem sombra, "corCabelo":"#rrggbb", "pontas":"#rrggbb", "olhos":"#rrggbb", "cabelo": uma de ${Object.keys(CABELOS).join('|')}, "sobrancelha": 1 marcada|6 fina|8 natural|9 cheia|12 penteada, "rosto": oval|round|square|rectangular|triangular|invertedtriangular|diamond, "ajustes": {chave: número de -0.7 a 0.7} usando só as chaves ${n.join(', ')}, onde 0 é a média, negativo é menor ou mais baixo e positivo é maior ou mais alto}`, await paraBlob(c));
    marcar(); const a = { ...E.avatar }; for (const k of ['pele', 'corCabelo', 'pontas', 'olhos']) if (/^#[0-9a-f]{6}$/i.test(r[k])) a[k] = r[k]; a.cabelo = lista(CABELOS, r.cabelo, a.cabelo); if ([1, 6, 8, 9, 12].includes(+r.sobrancelha)) a.sobrancelha = +r.sobrancelha; if (C.meta.targets['head-' + r.rosto]) a.rosto = r.rosto; for (const k of n) { const v = +r.ajustes?.[k]; if (Number.isFinite(v)) a[k] = Math.max(-.7, Math.min(.7, v)); }
    E.avatar = a; vestir(true); perfil(); pintar(); av.enquadrar('rosto'); avisar('Pronto! Agora ajuste o que quiser.');
  } catch (e) { console.warn(e); avisar(e.message?.startsWith('Não consegui') ? e.message : 'Não deu para usar a foto agora. Tente de novo mais tarde.'); }
}
async function pedirLook(t) {
  const b = $('#pedir button'); b.disabled = true; $('#resposta').textContent = 'Escolhendo peças...';
  try {
    const r = await pedirJson(`Você é estilista. Monte um look para: "${t}". Use só estas peças: ${JSON.stringify(pecas.map(p => ({ id: p.id, nome: p.nome, tipo: TIPOS[p.tipo].n, parte: TIPOS[p.tipo].g, cor: p.cor, estampa: p.estampa || 'liso' })))}. Regras: uma parte "inteiro" OU uma "cima" e uma "baixo"; um "pes"; no máximo um "sobre"; até três "extra". Responda apenas JSON: {"ids":[...],"motivo":"uma frase curta em português"}`);
    const vis = {}, ids = (r.ids || []).filter(i => { const p = peca(i); if (!p) return false; const k = TIPOS[p.tipo].g === 'extra' ? p.tipo : TIPOS[p.tipo].g; return !vis[k] && (vis[k] = 1); }), fim = vis.inteiro ? ids.filter(i => !['cima', 'baixo'].includes(TIPOS[peca(i).tipo].g)) : ids; if (!fim.length) throw 0; marcar(); E.look = fim; vestir(); perfil(); av.enquadrar('corpo'); $('#resposta').textContent = String(r.motivo || '').slice(0, 240);
  } catch (e) { console.warn(e); $('#resposta').textContent = 'Não consegui montar agora. Tente de novo em instantes.'; } b.disabled = false;
}

// ---------- eventos
function caixa(html, ok, fn) { const d = $('#caixa'); d.innerHTML = `<form method="dialog"><div class="rola">${html}</div><footer><button class="claro" type="button" id="nao">Cancelar</button><button class="forte" value="ok">${ok}</button></footer></form>`; $('#nao').onclick = () => d.close(); d.querySelector('form').onsubmit = e => { e.preventDefault(); fn(); d.close(); }; d.showModal(); }
const mudarAv = (o, remontar = true) => { marcar(); Object.assign(E.avatar, o); if (remontar) vestir(true); else av.cores(E.avatar); perfil(); pintar(); };
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || !av) return; const d = b.dataset;
  if (d.aba) { E.aba = d.aba; av.enquadrar('corpo'); if (d.aba === 'avatar') foco(E.sec); pintar(true); }
  else if (d.grupo) { E.grupo = d.grupo; av.enquadrar(d.grupo === 'pes' ? 'pes' : 'corpo'); pintar(true); }
  else if (d.vestir) alternar(d.vestir); else if (d.editar) abrirEditor(peca(d.editar)); else if ('nova' in d) abrirEditor();
  else if ('limpar' in d) caixa('<h2 style="margin-top:0">Tirar os exemplos?</h2><p>Ficam só as peças que você cadastrou ou editou.</p>', 'Tirar', () => { E.ocultos = EXEMPLOS.map(p => p.id); pecas = pecas.filter(p => p.em); E.look = E.look.filter(peca); vestir(); perfil(); pintar(); });
  else if (d.sec) { E.sec = d.sec; foco(d.sec); pintar(true); } else if (d.base) { const c = {}; for (const k of ['altura', 'busto', 'cintura', 'quadril']) if (E.avatar.medido?.[k]) c[k] = E.avatar[k]; marcar(); E.avatar = { ...padrao(), ...ROSTOS[d.base], ...c, medido: E.avatar.medido }; vestir(true); perfil(); pintar(); }
  else if ('forma' in d) mudarAv({ rosto: d.forma }); else if (d.cabelo) mudarAv({ cabelo: d.cabelo }); else if (d.sob) mudarAv({ sobrancelha: +d.sob }); else if (d.cor) mudarAv({ [d.cor]: d.v }, false);
  else if (d.usar) { marcar(); E.look = looks.find(l => l.id === d.usar).ids.filter(peca); vestir(); perfil(); pintar(); }
  else if (d.apagar) { const l = looks.find(l => l.id === d.apagar); caixa(`<h2 style="margin-top:0">Apagar este look?</h2><p>As peças de ${esc(l.nome)} continuam no guarda-roupa.</p>`, 'Apagar', () => { looks = looks.filter(x => x !== l); banco.tirar('l_' + l.id); pintar(); }); }
  else if (b.id === 'surpresa') surpresa();
  else if (b.id === 'desfazer') { const p = passado.pop(); if (p) { const [l, a] = JSON.parse(p); E.look = l.filter(peca); E.avatar = a; vestir(true); perfil(); pintar(); } b.disabled = !passado.length; }
  else if (b.id === 'salvar') { if (!vestidas().length) return avisar('Vista alguma peça antes de salvar.'); caixa(`<h2 style="margin-top:0">Salvar look</h2><label class="campo">Nome do look<input type="text" id="l-nome" maxlength="30" value="Look ${looks.length + 1}"></label>`, 'Salvar', () => { const l = { id: uid(), nome: $('#l-nome').value.trim() || 'Look', ids: [...E.look], em: Date.now() }; looks.unshift(l); banco.por('l_' + l.id, l); E.aba = 'looks'; pintar(true); avisar('Look salvo'); }); $('#l-nome').select(); }
  else if (b.id === 'e-cancelar') fecharEd(); else if (b.id === 'e-salvar') guardar(); else if (b.id === 'ident') identificar();
  else if (b.id === 'e-tirar') { const p = peca(ed.id); fecharEd(); caixa(`<h2 style="margin-top:0">Tirar ${esc(p.nome)}?</h2><p>A peça sai do guarda-roupa e dos looks salvos.</p>`, 'Tirar', () => { pecas = pecas.filter(q => q !== p); E.look = E.look.filter(i => i !== p.id); if (p.id.startsWith('ex')) E.ocultos.push(p.id); if (p.em) banco.tirar('p_' + p.id); vestir(); perfil(); pintar(); }); }
  else if (ed) for (const k of ['estampa', 'tec', 'gola', 'manga', 'cai', 'comp']) { const v = b.getAttribute('data-e-' + k); if (v !== null) { ed[k] = v; desenharEd(); vestir(); } }
});
const foco = s => av.enquadrar(s === 'corpo' ? 'corpo' : 'rosto');
let marcado = 0;
document.addEventListener('input', e => {
  const t = e.target, d = t.dataset; if (d.s || d.corl) { if (Date.now() - marcado > 900) marcar(); marcado = Date.now(); }
  if (d.s) { E.avatar[d.s] = +t.value; t.previousElementSibling.textContent = Math.round(t.value * 100); if (/^f[A-Z]/.test(d.s)) av.cores(E.avatar); else vestir(true); perfil(); }
  else if (d.corl) { E.avatar[d.corl] = t.value; av.cores(E.avatar); perfil(); }
  else if (d.ec) { ed[d.ec] = t.value; vestir(); } else if (t.id === 'e-nome') ed.nome = t.value; else if (t.id === 'e-escala') { ed.escala = +t.value; vestir(); } else if (t.id === 'zoom') { edFoto.t = +t.value; riscarCorte(); recortar(); vestir(); }
});
document.addEventListener('change', async e => {
  const t = e.target, d = t.dataset;
  if (d.m) { const v = +t.value; if (!t.value && d.m !== 'altura') { marcar(); delete E.avatar[d.m]; } else if (v < +t.min || v > +t.max || !v) { t.value = E.avatar[d.m] || ''; return avisar(`Use um valor entre ${t.min} e ${t.max} cm.`); } else { marcar(); E.avatar[d.m] = v; } E.avatar.medido = { ...E.avatar.medido, [d.m]: !!t.value }; vestir(true); perfil(); }
  else if (t.id === 'cena') { E.cena = t.value; av.cenario(t.value); perfil(); } else if (t.id === 'pose') { E.pose = av.pose = t.value; perfil(); }
  else if (t.id === 'e-tipo') { ed.tipo = t.value; for (const k of ['gola', 'manga', 'cai', 'comp']) delete ed[k]; desenharEd(); vestir(); } else if (t.id === 'e-dentro') { ed.dentro = t.checked; vestir(); }
  else if (t.id === 'foto' && t.files[0]) { try { edFoto = { im: await abrirImagem(t.files[0]), cx: .5, cy: .5, t: .5 }; desenharEd(); recortar(); const c = coresDe(edFoto.c); ed.cor = c[0]; ed.cor2 = c[1]; ed.cor3 = c[2]; desenharEd(); vestir(); } catch (x) { avisar(x.message); } }
  else if (t.id === 'selfie' && t.files[0]) daSelfie(t.files[0]);
});
document.addEventListener('submit', e => { if (e.target.id === 'pedir') { e.preventDefault(); const v = $('#pedido').value.trim(); if (v) pedirLook(v); } });
document.addEventListener('pointerdown', e => {
  const c = e.target; if (c.id === 'palco') { c.setPointerCapture(e.pointerId); let x = e.clientX, t = performance.now(); av.vang = 0; const m = v => { const n = performance.now(), dx = v.clientX - x; av.ang += dx * .009; av.vang = dx * .009 / Math.max(.008, (n - t) / 1000); x = v.clientX; t = n; }; c.onpointermove = m; c.onpointerup = c.onpointercancel = () => { c.onpointermove = null; }; }
  if (c.id === 'corte') { c.setPointerCapture(e.pointerId); const m = v => { const r = c.getBoundingClientRect(); edFoto.cx = Math.min(1, Math.max(0, (v.clientX - r.left) / r.width)); edFoto.cy = Math.min(1, Math.max(0, (v.clientY - r.top) / r.height)); riscarCorte(); }; m(e); c.onpointermove = m; c.onpointerup = c.onpointercancel = () => { c.onpointermove = null; recortar(); vestir(); }; }
});
$('#palco').addEventListener('wheel', e => { e.preventDefault(); const h = av.med.altura / 10, a = av.alvo, d = Math.min(h * 2.7, Math.max(9, a.d * (1 + Math.sign(e.deltaY) * .1))), k = (d - 9) / (h * 2.55 - 9); av.alvo = { d, y: h * (.92 - .42 * Math.min(1, k)) }; }, { passive: false });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && ed && !$('#caixa').open) fecharEd(); });

// ---------- laço principal
function medir() { const w = innerWidth, h = innerHeight, p = $('#painel').getBoundingClientRect(), m = w <= 680 ? { b: p.height + 52, t: 40, e: 0 } : { d: p.width, b: 62, t: 24, e: 0 }; av.tamanho(w, h, m); }
let ult = 0, quieto = 0, lento = 0;
function laco(t) {
  requestAnimationFrame(laco); const ms = t - ult;
  if (ult && ms < 2000 && !filaMini.length && !pend) { lento = ms > 45 ? lento + 1 : Math.max(0, lento - 1); if (lento > 12 && (av.nitidez || 1) > .5) { av.nitidez = (av.nitidez || 1) * .8; lento = 0; medir(); } }   // aparelho fraco: menos resolução, mais fluidez
  const dt = Math.min(.05, (t - ult) / 1000 || 0); ult = t;
  if (pend) { const l = vestidas(); if (ed) { const i = l.findIndex(p => p.id === ed.id); if (i >= 0) l[i] = ed; else l.push(ed); } av.look = l; try { if (pend > 1) { av.montar(E.avatar); } else av.vestir(l); } catch (e) { console.error(e); } pend = 0; quieto = 0; const m = $('#med'); if (m) m.textContent = `Avatar agora: ${av.med.altura} cm, busto ${av.med.busto}, cintura ${av.med.cintura}, quadril ${av.med.quadril}.`; }
  av.quadro(dt); if (++quieto > 4 && filaMini.length && !document.hidden) { quieto = 1; try { processarMini(); } catch (e) { console.error(e); } }
}
async function iniciar() {
  try {
    const [m] = await Promise.all([banco.abrir(), C.carregar(p => { $('#prog').value = p; })]);
    lerTudo(m); banco.aoFalhar = () => avisar('Não consegui salvar a última mudança.');
    av = new Avatar($('#palco')); av.calmo = matchMedia('(prefers-reduced-motion:reduce)').matches; av.pose = E.pose; av.cenario(E.cena); av.look = vestidas(); av.montar(E.avatar); av.enquadrar('corpo'); medir(); addEventListener('resize', medir);
    $('#desfazer').disabled = true; pintar(); requestAnimationFrame(laco); $('#carga').remove();
    if (banco.falhou) avisar('Não consegui ler o que você salvou. Recarregue antes de editar.'); else if (banco.semConta) avisar('Sem conta conectada: salvando só neste navegador.');
    claudeIA = await window.claude?.use?.('sample').catch(() => null) || null; if (claudeIA) { vendoFotos = !!(await claudeIA.limits().catch(() => null))?.images; pintar(); if (ed) desenharEd(); }
  } catch (e) { console.error(e); $('#prog')?.remove(); const t = $('#carga-txt'); if (t) t.textContent = 'Não consegui abrir o provador. Confira a conexão e se o navegador permite 3D (WebGL), depois recarregue.'; }
}
window.claude?.hot?.snapshot?.(() => ({ aba: E.aba, grupo: E.grupo, sec: E.sec }));
{ const d = window.claude?.hot?.data; if (d) for (const k of ['aba', 'grupo', 'sec']) if (d[k]) E[k] = d[k]; }
iniciar();
