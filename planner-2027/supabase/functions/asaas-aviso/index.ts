// O Asaas avisa aqui quando um pagamento muda. Só vale com a senha combinada, conferida no banco.
import { createClient } from 'npm:@supabase/supabase-js@2';
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') return new Response('', { status: 405 });
  const b = await req.json().catch(() => null), p = b?.payment;
  const r = await db.rpc('pedido_evento', { p_senha: req.headers.get('asaas-access-token') || '', p_evento: String(b?.event || ''), p_ref: String(p?.externalReference || ''), p_cobranca: String(p?.id || ''), p_parcelamento: p?.installment ? String(p.installment) : null });
  if (r.error) { console.error('aviso', r.error.message); return new Response('', { status: 500 }); }
  return new Response('{}', { status: r.data === 'senha' ? 401 : 200, headers: { 'Content-Type': 'application/json' } });
});
