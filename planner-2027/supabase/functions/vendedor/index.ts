// Dados de quem vende, que a lei pede no site (Decreto 7.962/2013). Ficam nos segredos do projeto, fora do codigo.
const v = (n: string) => (Deno.env.get(n) || '').trim();
Deno.serve(() => new Response(JSON.stringify({ nome: v('VENDEDOR_NOME'), cpf: v('VENDEDOR_CPF'), endereco: v('VENDEDOR_ENDERECO') }), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'apikey, authorization, content-type', 'Cache-Control': 'public, max-age=300' } }));
