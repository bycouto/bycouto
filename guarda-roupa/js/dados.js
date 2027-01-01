// Peças de exemplo, pontos de partida e gravação (nuvem do artefato quando houver; senão, este navegador).
const pc = (id, tipo, nome, cor, x = {}) => ({ id, tipo, nome, cor, ...x });
const NOVAS = [
  pc('nx0', 'alcinha', 'Poá com renda', '#f7efe0', { estampa: 'poa', cor2: '#2b1a24', renda: 1, detalhe: '#2b1a24' }), pc('nx1', 'capri', 'Capri preta', '#232026'), pc('nx2', 'mule', 'Mule de renda', '#232026'), pc('nx3', 'bolsa', 'Bolsa caramelo', '#8a4a2c'), pc('nx4', 'colar', 'Colar coração', '#dfe6ee'),
  pc('nx5', 'cardigan', 'Cardigã lilás', '#cdb2dc', { estampa: 'listra', cor2: '#8a8a3a', comp: 'cropped' }), pc('nx6', 'minissaia', 'Mini xadrez', '#5a5a3a', { estampa: 'xadrez', cor2: '#3a3226', cor3: '#e8d9a0' }), pc('nx7', 'plataforma', 'Bota plataforma', '#5a2a2e'),
  pc('nx8', 'regata', 'Florida pink', '#e0408a', { estampa: 'floral', cor2: '#ffd0e0', cor3: '#f2e070', gola: 'v', renda: 1, detalhe: '#f7b0cc' }), pc('nx9', 'saiababado', 'Saia verdinha', '#b6c77a', { cor2: '#e0c8a0' }), pc('nx10', 'sapatilha', 'Sapatilha de laço', '#f0609a'), pc('nx11', 'presilha', 'Flor no cabelo', '#8fc06a'), pc('nx12', 'bolsa', 'Baguete rosa', '#f5b6cc'), pc('nx13', 'body', 'Cropped coração', '#ffe3ee', { estampa: 'coracao', cor2: '#e0407a' }), pc('nx14', 'presilha', 'Lacinhos', '#f0609a', { estilo: 'laco' }),
];
const ANTIGAS = [
  ['camiseta', 'Camiseta branca', '#ffffff'], ['camiseta', 'Listrada marinho', '#ffffff', { estampa: 'listra', cor2: '#26304a' }], ['regata', 'Regata preta', '#211c24', { dentro: true }], ['alcinha', 'Cetim champanhe', '#d9b99a', { tec: 'cetim', dentro: true }],
  ['camisa', 'Camisa risca azul', '#e6eef6', { estampa: 'risca', cor2: '#4a78a8', dentro: true }], ['gola', 'Gola alta coral', '#d94a5c', { dentro: true }], ['trico', 'Suéter de tricô', '#e6d6bd'], ['moletom', 'Moletom lilás', '#b8a6d9'],
  ['reta', 'Jeans reto', '#46689a', { tec: 'jeans' }], ['skinny', 'Jeans escuro', '#26304a', { tec: 'jeans' }], ['larga', 'Pantalona de linho', '#d9bd98', { tec: 'linho' }], ['legging', 'Legging preta', '#241f29'], ['shorts', 'Shorts jeans', '#7ea3c9', { tec: 'jeans' }], ['saiarodada', 'Saia xadrez', '#a8322d', { estampa: 'xadrez', cor2: '#2c2a3a', cor3: '#f0d9a0' }], ['saialapis', 'Saia lápis', '#2a2430'],
  ['vestidorodado', 'Vestido floral', '#f6ecdf', { estampa: 'floral', cor2: '#e8566f', cor3: '#f2a23a' }], ['vestidojusto', 'Vestido de onça', '#c98a4a', { estampa: 'onca', cor2: '#2a1a12' }], ['macacao', 'Macacão verde-mar', '#0d8f8a'],
  ['blazer', 'Blazer caramelo', '#b98a62'], ['jaqueta', 'Jaqueta de couro', '#2a2024', { tec: 'couro' }], ['casaco', 'Casaco longo', '#5a4a58'],
  ['tenis', 'Tênis branco', '#f4f0ea'], ['canoalto', 'Cano alto coral', '#e8566f'], ['sandaliasalto', 'Sandália de salto', '#8a4a2e'], ['scarpin', 'Scarpin vermelho', '#c3283c'], ['bota', 'Bota de couro', '#3a2018'], ['sapatilha', 'Sapatilha preta', '#1c1618'],
  ['bolsa', 'Bolsa vinho', '#7a2f3a'], ['oculos', 'Óculos escuros', '#1c1618'], ['brincos', 'Argolas', '#d9a94a'], ['colar', 'Colar dourado', '#d9a94a'], ['cinto', 'Cinto marrom', '#7a4a2e'], ['chapeu', 'Chapéu de palha', '#d9b98a', { cor2: '#33202e' }], ['bone', 'Boné mostarda', '#e0a030'],
].map(([tipo, nome, cor, x], i) => ({ id: 'ex' + i, tipo, nome, cor, ...x }));
export const EXEMPLOS = [...NOVAS, ...ANTIGAS];
export const LOOK0 = ['nx0', 'nx1', 'nx2', 'nx3', 'nx4'];
export const PADRAO = { v: 2, pele: '#c68863', cabelo: 'ondalonga', corCabelo: '#2e1a12', pontas: '#7a4426', olhos: '#5a3018', batom: '#c8526a', fBatom: .8, fBlush: .6, fSombra: .55, sombra: '#b05a80', sobrancelha: 8, altura: 165, peso: .42, seios: .5, masc: 0, rosto: '' };
export const ROSTOS = [
  {}, { pele: '#8d5a3c', cabelo: 'cacholongo', corCabelo: '#1c120e', pontas: '#4a2818', olhos: '#3a2012', batom: '#a8324a' }, { pele: '#f3cdb2', cabelo: 'coques', corCabelo: '#3a2620', pontas: '#3a2620', olhos: '#4f7a6a', batom: '#8f5a50', sombra: '#e07aa0' }, { pele: '#efc6a8', cabelo: 'liso', corCabelo: '#8a4a28', pontas: '#d6a066', olhos: '#3f6f9a', batom: '#e0708a', sombra: '#5a7a9a' },
  { pele: '#5e3a28', cabelo: 'afro', corCabelo: '#140d0b', pontas: '#2c1a14', olhos: '#5a3018' }, { pele: '#e3b08e', cabelo: 'franja', corCabelo: '#1a1214', pontas: '#1a1214', olhos: '#3a2012', batom: '#a8324a', sombra: '#8a4a2e' }, { pele: '#c68863', cabelo: 'curto', corCabelo: '#2e1a12', pontas: '#2e1a12', olhos: '#4f7a6a', masc: 1, fBatom: 0, fBlush: .25, fSombra: 0, altura: 178 }, { pele: '#efc6a8', cabelo: 'rabo', corCabelo: '#d6a566', pontas: '#f0d8a0', olhos: '#5a3018', batom: '#c8526a' },
];
/** avatar salvo na versão 3D: aproveita o que a pessoa escolheu, descarta os ajustes que só serviam lá */
export function migrar(a) {
  if (!a) return { ...PADRAO }; if (a.v === 2) return { ...PADRAO, ...a };
  const n = { ...PADRAO }; for (const k of ['pele', 'cabelo', 'corCabelo', 'pontas', 'olhos', 'sobrancelha', 'altura', 'busto', 'cintura', 'quadril', 'medido', 'peso', 'seios', 'masc']) if (a[k] !== undefined) n[k] = a[k]; if (a.batom && a.batom !== '#b8434f') n.batom = a.batom; if (a.masc > .5) n.fBatom = n.fSombra = 0; return n;
}

const LS = 'guarda-roupa/';
/** guarda documentos {id: objeto}; grava um por vez e só o último estado */
export class Banco {
  async abrir() {
    const c = window.claude; this.mem = {}; this.local = true;
    if (c?.use) {
      const lim = p => Promise.race([p, new Promise(r => setTimeout(r, 9000, null))]);
      const [db, user] = await Promise.all([lim(c.use('db')), lim(c.use('user'))]).catch(() => []);
      const id = await user?.id?.();
      if (db && id) {
        this.col = db.collection('data/users/' + id);
        const s = await lim(this.col.get().catch(() => null)); this.local = false;
        for (const d of s?.docs || []) this.mem[d.id] = structuredClone(d.data());
        if (!s || (s.metadata?.fromCache && !s.docs.length)) this.falhou = true;
        this.assets = await lim(c.use('assets')).catch(() => null);
        return this.mem;
      }
      this.semConta = true;
    }
    try { for (const k of Object.keys(localStorage)) if (k.startsWith(LS)) this.mem[k.slice(LS.length)] = JSON.parse(localStorage[k]); } catch { }
    return this.mem;
  }
  por(id, v) {
    this.mem[id] = v; const t = (this.fila ??= {}); t[id] = v === null ? null : structuredClone(v); clearTimeout(this.tm); this.tm = setTimeout(() => this.gravar(), 500);
  }
  tirar(id) { this.por(id, null); delete this.mem[id]; }
  async gravar() {
    if (this.gravando) return; this.gravando = true; let id, v;
    try {
      while (Object.keys(this.fila || {}).length) {
        id = Object.keys(this.fila)[0]; v = this.fila[id]; delete this.fila[id];
        if (this.local) { v === null ? localStorage.removeItem(LS + id) : localStorage.setItem(LS + id, JSON.stringify(v)); }
        else if (this.falhou) throw new Error('sem leitura inicial'); else { const d = this.col.doc(id); await (v === null ? d.delete() : d.set(v)); }
      }
    } catch (e) { console.warn('gravar', e); if (!(id in this.fila)) this.fila[id] = v; this.aoFalhar?.(e); } finally { this.gravando = false; }
  }
  /** foto recortada -> referência durável */
  async foto(blob) {
    if (this.assets) { const r = await this.assets.upload(blob); return { recorte: '/_blob/' + r.id, fotoId: r.id }; }
    if (!this.local) throw new Error('Envio de fotos não está disponível nesta conta.');
    return { recorte: await new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = no; f.readAsDataURL(blob); }) };
  }
}
