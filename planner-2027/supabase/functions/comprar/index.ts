// Compra do acesso: diz o preço e abre a cobrança no Asaas. Nome e CPF seguem direto para o Asaas e não são guardados aqui.
import { createClient } from 'npm:@supabase/supabase-js@2';
const H = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Content-Type': 'application/json' };
const say = (s: number, b: unknown) => new Response(JSON.stringify(b), { status: s, headers: H });
const MAX = 6, FIXO = 0.49, taxa = () => Date.now() < Date.parse('2027-03-31T03:00:00Z') ? 0.0249 : 0.0349;   // cartão em 2 a 6 vezes no Asaas (com desconto até 31/03/2027): quem parcela paga a taxa
const total = (v: number, n: number) => n < 2 ? v : Math.ceil((v + FIXO) / (1 - taxa()) * 100) / 100;
function cpfOk(c: string) {
  if (!/^\d{11}$/.test(c) || /^(\d)\1+$/.test(c)) return false;
  for (const n of [9, 10]) { let s = 0; for (let i = 0; i < n; i++) s += +c[i] * (n + 1 - i); if ((s * 10) % 11 % 10 !== +c[n]) return false; }
  return true;
}
const KEY = () => (Deno.env.get('ASAAS_API_KEY') || '').trim();
async function asaas(path: string, body: unknown) {
  const base = KEY().includes('_hmlg_') ? 'https://api-sandbox.asaas.com/v3' : 'https://api.asaas.com/v3';
  const r = await fetch(base + path, { method: 'POST', headers: { access_token: KEY(), 'Content-Type': 'application/json', 'User-Agent': 'planner' }, body: JSON.stringify(body), signal: AbortSignal.timeout(20000) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = j.errors?.[0]; console.error('asaas', path, r.status, e?.code); throw new Error(e?.code || 'asaas'); }
  return j;
}
Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: H });
  if (req.method !== 'POST') return say(405, { code: 'metodo' });
  const url = Deno.env.get('SUPABASE_URL')!, db = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  const { data } = await db.auth.getUser((req.headers.get('Authorization') || '').replace(/^Bearer /i, '')), user = data?.user;
  if (!user) return say(401, { code: 'login' });
  const b = await req.json().catch(() => ({})), v = await db.rpc('venda_ver', { p_user: user.id, p_cupom: String(b.cupom || '').slice(0, 40) });
  if (v.error) return say(500, { code: 'banco' });
  const s = v.data, valor = Number(s.valor);
  if (!s.aberta || !KEY()) return say(200, { aberta: false });
  if (b.ver) return say(200, { aberta: true, tem: s.tem, ano: s.ano, cheio: Number(s.cheio), valor, cupom: s.cupom, parcelas: Array.from({ length: MAX }, (_, i) => ({ n: i + 1, total: total(valor, i + 1) })) });
  if (s.tem) return say(409, { code: 'ja_tem' });
  if (b.cupom && !s.cupom) return say(400, { code: 'cupom' });
  const forma = b.forma === 'cartao' ? 'cartao' : 'pix', n = forma === 'pix' ? 1 : Number(b.parcelas), nome = String(b.nome || '').trim().slice(0, 100), cpf = String(b.cpf || '').replace(/\D/g, '');
  if (!Number.isInteger(n) || n < 1 || n > MAX) return say(400, { code: 'parcelas' });
  if (!/\S+\s+\S+/.test(nome)) return say(400, { code: 'nome' });
  if (!cpfOk(cpf)) return say(400, { code: 'cpf' });
  const t = total(valor, n);
  if (Number(b.total) !== t) return say(409, { code: 'mudou' });      // só cobra o valor que a pessoa viu
  try {
    if (!s.aviso_id) {
      const w = await asaas('/webhooks', { name: 'BK Planner', url: url + '/functions/v1/asaas-aviso', email: 'contato.bkplanner@gmail.com', enabled: true, interrupted: false, apiVersion: 3, authToken: s.aviso_senha, sendType: 'SEQUENTIALLY',
        events: ['PAYMENT_CONFIRMED', 'PAYMENT_RECEIVED', 'PAYMENT_REFUNDED', 'PAYMENT_CHARGEBACK_REQUESTED'] });
      const r = await db.rpc('venda_aviso', { p_id: w.id }); if (r.error) throw new Error('banco');
    }
    const o = await db.rpc('pedido_novo', { p_user: user.id, p_forma: forma, p_parcelas: n, p_total: t, p_cupom: s.cupom });
    if (o.error) throw new Error('banco');
    if (o.data.erro) return say(429, { code: o.data.erro });
    if (o.data.link) return say(200, { link: o.data.link });
    const c = await asaas('/customers', { name: nome, cpfCnpj: cpf, email: user.email, notificationDisabled: true });
    const dia = new Date(Date.now() - 3 * 36e5 + 864e5).toISOString().slice(0, 10);
    const p = await asaas('/payments', { customer: c.id, billingType: forma === 'pix' ? 'PIX' : 'CREDIT_CARD', dueDate: dia, description: `BK Planner ${s.ano}`, externalReference: o.data.id, ...(n > 1 ? { installmentCount: n, totalValue: t } : { value: t }) });
    const l = await db.rpc('pedido_ligar', { p_id: o.data.id, p_cobranca: p.id, p_parcelamento: p.installment || null, p_link: p.invoiceUrl });
    if (l.error) throw new Error('banco');
    return say(200, { link: p.invoiceUrl });
  } catch (e) { console.error('comprar', (e as Error).message); return say(502, { code: 'asaas' }); }
});
