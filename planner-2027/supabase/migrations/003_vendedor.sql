-- Dados de quem vende, mostrados nos termos (Decreto 7.962/2013). Os valores ficam só no banco.
create table private.vendedor (so_um boolean primary key default true check (so_um), nome text not null, cpf text not null, endereco text not null);
alter table private.vendedor enable row level security;
revoke all on private.vendedor from public, anon, authenticated;
create function public.vendedor_ver() returns jsonb language sql stable security definer set search_path = '' as $$ select jsonb_build_object('nome', nome, 'cpf', cpf, 'endereco', endereco) from private.vendedor $$;
revoke all on function public.vendedor_ver() from public, anon, authenticated;
grant execute on function public.vendedor_ver() to service_role;
