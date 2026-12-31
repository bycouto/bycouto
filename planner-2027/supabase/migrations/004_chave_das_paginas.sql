-- Chave que abre os arquivos das páginas. Só quem entrou na conta recebe. O valor nasce no banco e nunca vai para o repositório.
create table private.paginas_chave (ano int primary key, chave text not null);
alter table private.paginas_chave enable row level security;
revoke all on private.paginas_chave from public, anon, authenticated;
insert into private.paginas_chave values (2027, encode(extensions.gen_random_bytes(32), 'base64'));
create function public.pagina_chave() returns text language sql stable security definer set search_path = '' as $$ select chave from private.paginas_chave where ano = 2027 and exists (select 1 from public.access a where a.user_id = auth.uid()) $$;
revoke all on function public.pagina_chave() from public, anon;
grant execute on function public.pagina_chave() to authenticated;
