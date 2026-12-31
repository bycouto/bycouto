-- Dia do lançamento: abre a venda e liga o cupom por 7 dias, juntos. Rodar uma vez só.
with v as (update private.venda set aberta = true where not aberta returning 1)
update private.cupons set de = now(), ate = now() + interval '7 days' where codigo = 'BKPLANNER27' and exists (select 1 from v) returning codigo, valor, de, ate;
