-- BK Planner: acesso, anotações e fotos. Cada pessoa só alcança o que é dela.
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

-- acesso: teste de 7 dias a partir do cadastro; paid_until só é alterado pelo servidor (pagamento)
create table public.access (
  user_id uuid primary key references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  trial_until timestamptz not null default now() + interval '7 days',
  paid_until timestamptz
);
alter table public.access enable row level security;
revoke all on public.access from anon, authenticated;
grant select on public.access to authenticated;
create policy "ver o proprio acesso" on public.access for select to authenticated using (user_id = (select auth.uid()));

create function private.new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin insert into public.access (user_id) values (new.id) on conflict do nothing; return new; end $$;
revoke all on function private.new_user() from public, anon, authenticated;
create trigger bk_new_user after insert on auth.users for each row execute function private.new_user();

create function private.active() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.access a where a.user_id = (select auth.uid()) and greatest(a.trial_until, a.paid_until) > now()) $$;
revoke all on function private.active() from public, anon;
grant execute on function private.active() to authenticated;

-- páginas: d = conteúdo compactado (vazio quando é foto, que fica no Storage)
create sequence private.page_seq;
create table public.pages (
  user_id uuid not null references auth.users on delete cascade,
  id text not null check (id ~ '^[A-Za-z0-9_-]{1,40}$'),
  rev bigint not null,
  seq bigint not null,
  d text check (octet_length(d) <= 3000000),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
create index pages_seq on public.pages (user_id, seq);
alter table public.pages enable row level security;
revoke all on public.pages from anon, authenticated;
grant select on public.pages to authenticated;
create policy "ver as proprias paginas" on public.pages for select to authenticated using (user_id = (select auth.uid()));

-- grava só se a versão que o aparelho conhecia ainda é a atual; senão devolve a atual para juntar as duas
create function private.save_page(p_id text, p_rev bigint, p_base double precision, p_d text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); c public.pages; s bigint;
begin
  if u is null then raise exception 'sem_login'; end if;
  if not private.active() then return jsonb_build_object('ok', false, 'why', 'over'); end if;
  perform pg_advisory_xact_lock(hashtextextended(u::text, 0));
  select * into c from public.pages where user_id = u and id = p_id;
  if found and c.rev <> p_base then return jsonb_build_object('ok', false, 'why', 'newer', 'rev', c.rev, 'd', c.d); end if;
  if (select count(*) >= 3000 or coalesce(sum(octet_length(d)), 0) + coalesce(octet_length(p_d), 0) > 40000000 from public.pages where user_id = u and id <> p_id)
    then return jsonb_build_object('ok', false, 'why', 'full'); end if;
  s := nextval('private.page_seq');
  insert into public.pages (user_id, id, rev, seq, d) values (u, p_id, p_rev, s, p_d)
    on conflict (user_id, id) do update set rev = excluded.rev, seq = excluded.seq, d = excluded.d, updated_at = now();
  return jsonb_build_object('ok', true);
end $$;
create function private.drop_page(p_id text) returns void language sql security definer set search_path = '' as $$
  delete from public.pages where user_id = (select auth.uid()) and id = p_id $$;
revoke all on function private.save_page, private.drop_page from public, anon;
grant execute on function private.save_page, private.drop_page to authenticated;

create function public.save_page(p_id text, p_rev bigint, p_base double precision, p_d text) returns jsonb
language sql security invoker set search_path = '' as $$ select private.save_page(p_id, p_rev, p_base, p_d) $$;
create function public.drop_page(p_id text) returns void language sql security invoker set search_path = '' as $$ select private.drop_page(p_id) $$;
revoke all on function public.save_page, public.drop_page from public, anon;
grant execute on function public.save_page, public.drop_page to authenticated;

-- fotos: bucket privado, cada pessoa na sua pasta
insert into storage.buckets (id, name, public, file_size_limit) values ('fotos', 'fotos', false, 4000000);
create function private.room() returns boolean language sql stable security definer set search_path = '' as $$
  select count(*) < 400 from storage.objects where bucket_id = 'fotos' and (storage.foldername(name))[1] = (select auth.uid())::text $$;
revoke all on function private.room() from public, anon;
grant execute on function private.room() to authenticated;
create policy "bk ver fotos" on storage.objects for select to authenticated using (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "bk por fotos" on storage.objects for insert to authenticated with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select auth.uid())::text and private.active() and private.room());
create policy "bk trocar fotos" on storage.objects for update to authenticated using (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select auth.uid())::text) with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select auth.uid())::text and private.active());
create policy "bk apagar fotos" on storage.objects for delete to authenticated using (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- função criada pelo próprio Supabase para ligar o RLS: ninguém precisa chamá-la de fora
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
