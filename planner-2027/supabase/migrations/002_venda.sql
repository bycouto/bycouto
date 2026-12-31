-- Venda pelo Asaas. Preço, cupom e liberação ficam só no servidor; o app não decide valor nenhum.
create table private.venda (
  so_uma boolean primary key default true check (so_uma),
  aberta boolean not null default false,
  teste uuid references auth.users on delete set null,      -- conta que pode comprar com a venda fechada (compra de teste)
  ano int not null, valor numeric(10,2) not null, vale_ate timestamptz not null,
  aviso_senha text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), aviso_id text
);
insert into private.venda (ano, valor, vale_ate) values (2027, 50.00, '2028-01-01 03:00+00');
create table private.cupons (codigo text primary key check (codigo = upper(codigo)), valor numeric(10,2) not null, de timestamptz not null, ate timestamptz not null, usos int not null);
-- pedidos ficam mesmo se a conta for apagada (registro da venda), sem ligação com a pessoa e sem nome nem CPF
create table private.pedidos (
  id uuid primary key default gen_random_uuid(), user_id uuid references auth.users on delete set null, criado timestamptz not null default now(),
  ano int not null, forma text not null check (forma in ('pix','cartao')), parcelas int not null check (parcelas between 1 and 6), total numeric(10,2) not null, cupom text,
  cobranca text unique, parcelamento text, link text, estado text not null default 'novo' check (estado in ('novo','aberto','pago','devolvido')), pago_em timestamptz
);
create index pedidos_user on private.pedidos (user_id, criado);
alter table private.venda enable row level security; alter table private.cupons enable row level security; alter table private.pedidos enable row level security;
revoke all on private.venda, private.cupons, private.pedidos from public, anon, authenticated;

create function public.venda_ver(p_user uuid, p_cupom text) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('aberta', v.aberta or coalesce(v.teste = p_user, false), 'ano', v.ano, 'cheio', v.valor, 'valor', coalesce(c.valor, v.valor), 'cupom', c.codigo,
    'tem', exists (select 1 from public.access a where a.user_id = p_user and a.paid_until >= v.vale_ate), 'aviso_id', v.aviso_id, 'aviso_senha', v.aviso_senha)
  from private.venda v left join private.cupons c on c.codigo = upper(trim(p_cupom)) and now() >= c.de and now() < c.ate
    and (select count(*) from private.pedidos p where p.cupom = c.codigo and p.estado = 'pago') < c.usos $$;

-- devolve um pedido igual ainda aberto, ou cria um novo (no máximo 8 por dia por conta)
create function public.pedido_novo(p_user uuid, p_forma text, p_parcelas int, p_total numeric, p_cupom text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare o private.pedidos; a int := (select ano from private.venda);
begin
  perform pg_advisory_xact_lock(hashtextextended(p_user::text, 1));
  select * into o from private.pedidos where user_id = p_user and estado = 'aberto' and forma = p_forma and parcelas = p_parcelas and total = p_total and ano = a and criado > now() - interval '20 hours' order by criado desc limit 1;
  if found then return jsonb_build_object('id', o.id, 'link', o.link); end if;
  if (select count(*) from private.pedidos where user_id = p_user and criado > now() - interval '1 day') >= 8 then return jsonb_build_object('erro', 'muitos'); end if;
  insert into private.pedidos (user_id, ano, forma, parcelas, total, cupom) values (p_user, a, p_forma, p_parcelas, p_total, p_cupom) returning * into o;
  return jsonb_build_object('id', o.id);
end $$;
create function public.pedido_ligar(p_id uuid, p_cobranca text, p_parcelamento text, p_link text) returns void language sql security definer set search_path = '' as $$
  update private.pedidos set cobranca = p_cobranca, parcelamento = p_parcelamento, link = p_link, estado = 'aberto' where id = p_id and estado = 'novo' $$;
create function public.venda_aviso(p_id text) returns void language sql security definer set search_path = '' as $$ update private.venda set aviso_id = p_id where so_uma $$;

-- aviso do Asaas: confere a senha e acha o pedido da cobrança
create function public.pedido_evento(p_senha text, p_evento text, p_ref text, p_cobranca text, p_parcelamento text) returns text language plpgsql security definer set search_path = '' as $$
declare o private.pedidos; fim timestamptz;
begin
  if p_senha is distinct from (select aviso_senha from private.venda) then return 'senha'; end if;
  select * into o from private.pedidos where id::text = p_ref or cobranca = p_cobranca or parcelamento = p_parcelamento order by (id::text = p_ref) desc limit 1 for update;
  if not found then return 'outro'; end if;
  select vale_ate into fim from private.venda where ano = o.ano; fim := coalesce(fim, make_timestamptz(o.ano + 1, 1, 1, 3, 0, 0, 'UTC'));
  if p_evento in ('PAYMENT_CONFIRMED', 'PAYMENT_RECEIVED') then
    if o.estado = 'devolvido' and p_evento = 'PAYMENT_RECEIVED' and o.parcelas > 1 then return 'ok'; end if;
    update private.pedidos set estado = 'pago', pago_em = coalesce(pago_em, now()) where id = o.id;
    update public.access set paid_until = greatest(paid_until, fim) where user_id = o.user_id;
  elsif p_evento in ('PAYMENT_REFUNDED', 'PAYMENT_CHARGEBACK_REQUESTED') and o.estado = 'pago' then
    update private.pedidos set estado = 'devolvido' where id = o.id;
    if not exists (select 1 from private.pedidos where user_id = o.user_id and ano = o.ano and estado = 'pago') then update public.access set paid_until = null where user_id = o.user_id and paid_until = fim; end if;
  end if;
  return 'ok';
end $$;
revoke all on function public.venda_ver, public.pedido_novo, public.pedido_ligar, public.venda_aviso, public.pedido_evento from public, anon, authenticated;
grant execute on function public.venda_ver, public.pedido_novo, public.pedido_ligar, public.venda_aviso, public.pedido_evento to service_role;
