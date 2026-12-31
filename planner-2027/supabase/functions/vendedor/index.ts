// Dados de quem vende, que a lei pede no site (Decreto 7.962/2013). Ficam no banco, fora do codigo.
import { createClient } from 'npm:@supabase/supabase-js@2';
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const H = { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'apikey, authorization, content-type' };
Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: H });
  const r = await db.rpc('vendedor_ver');
  return new Response(JSON.stringify(r.data || {}), { status: r.error ? 500 : 200, headers: { ...H, 'Cache-Control': r.error ? 'no-store' : 'public, max-age=300' } });
});
