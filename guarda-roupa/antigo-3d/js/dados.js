// Peças de exemplo, rostos iniciais e gravação (nuvem do artefato quando houver; senão, este navegador).
export const EXEMPLOS = [
  ['camiseta', 'Camiseta branca', '#ffffff'], ['camiseta', 'Listrada marinho', '#ffffff', { estampa: 'listra', cor2: '#26304a' }], ['regata', 'Regata preta', '#211c24', { dentro: true }], ['alcinha', 'Cetim champanhe', '#d9b99a', { tec: 'cetim', dentro: true }],
  ['camisa', 'Camisa risca azul', '#e6eef6', { estampa: 'risca', cor2: '#4a78a8', dentro: true }], ['gola', 'Gola alta coral', '#d94a5c', { dentro: true }], ['trico', 'Suéter de tricô', '#e6d6bd'], ['moletom', 'Moletom lilás', '#b8a6d9'],
  ['reta', 'Jeans reto', '#46689a', { tec: 'jeans' }], ['skinny', 'Jeans escuro', '#26304a', { tec: 'jeans' }], ['larga', 'Pantalona de linho', '#d9bd98', { tec: 'linho' }], ['legging', 'Legging preta', '#241f29'], ['shorts', 'Shorts jeans', '#7ea3c9', { tec: 'jeans' }], ['saiarodada', 'Saia xadrez', '#a8322d', { estampa: 'xadrez', cor2: '#2c2a3a', cor3: '#f0d9a0' }], ['saialapis', 'Saia lápis', '#2a2430'],
  ['vestidorodado', 'Vestido floral', '#f6ecdf', { estampa: 'floral', cor2: '#e8566f', cor3: '#f2a23a' }], ['vestidojusto', 'Vestido de onça', '#c98a4a', { estampa: 'onca', cor2: '#2a1a12' }], ['macacao', 'Macacão verde-mar', '#0d8f8a'],
  ['blazer', 'Blazer caramelo', '#b98a62'], ['jaqueta', 'Jaqueta de couro', '#2a2024', { tec: 'couro' }], ['casaco', 'Casaco longo', '#5a4a58'],
  ['tenis', 'Tênis branco', '#f4f0ea'], ['canoalto', 'Cano alto coral', '#e8566f'], ['sandaliasalto', 'Sandália de salto', '#8a4a2e'], ['scarpin', 'Scarpin vermelho', '#c3283c'], ['bota', 'Bota de couro', '#3a2018'], ['sapatilha', 'Sapatilha preta', '#1c1618'],
  ['bolsa', 'Bolsa vinho', '#7a2f3a'], ['oculos', 'Óculos escuros', '#1c1618'], ['brincos', 'Argolas', '#d9a94a'], ['colar', 'Colar dourado', '#d9a94a'], ['cinto', 'Cinto marrom', '#7a4a2e'], ['chapeu', 'Chapéu de palha', '#d9b98a', { cor2: '#33202e' }], ['bone', 'Boné mostarda', '#e0a030'],
].map(([tipo, nome, cor, x], i) => ({ id: 'ex' + i, tipo, nome, cor, ...x }));
export const LOOK0 = ['ex15', 'ex23', 'ex29'];

export const ROSTOS = [
  { pele: '#b9794f', cabelo: 'cachomedio' }, { pele: '#8d5a3c', cabelo: 'cachocurto', olhos: '#3a2012', corCabelo: '#1c120e', pontas: '#3a2216' },
  { pele: '#efc6a8', cabelo: 'long01', corCabelo: '#7a4a28', pontas: '#c08a4a', olhos: '#4f7a6a', af: 0 }, { pele: '#e3b08e', cabelo: 'bob02', corCabelo: '#1a1214', pontas: '#1a1214', as: 1, af: 0, eu: .25, eyeang: .3 },
  { pele: '#5e3a28', cabelo: 'cacholongo', af: 1, eu: .1, olhos: '#2c1a10', corCabelo: '#140d0b', pontas: '#2c1a14' }, { pele: '#c68863', cabelo: 'ondalonga', rosto: 'round', peso: .72, headfat: .4 },
  { pele: '#c68863', cabelo: 'short02', masc: 1, musc: .5, altura: 178, shoulder: 0, fBatom: 0, fBlush: .1, fSombra: 0, lipup: 0, liplow: 0, sobrancelha: 1, jaw: 0, chinw: 0, browang: .5, browh: .2, smile: .25 }, { pele: '#4a2c20', cabelo: 'afro01', af: 1, eu: 0, corCabelo: '#120c0a', pontas: '#1e1410', olhos: '#24140c' },
];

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
    if (this.assets) { const r = await this.assets.upload(blob); return { foto: '/_blob/' + r.id, fotoId: r.id }; }
    if (!this.local) throw new Error('Envio de fotos não está disponível nesta conta.');
    return { foto: await new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = no; f.readAsDataURL(blob); }) };
  }
}
