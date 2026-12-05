create extension if not exists pgcrypto;

create table public.stores (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  address text,
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null check (length(trim(full_name)) > 0),
  role text not null check (role in ('caissier', 'responsable', 'admin')),
  store_id uuid references public.stores(id),
  can_stock_entry boolean not null default false,
  active boolean not null default true,
  phone text,
  created_at timestamptz not null default now(),
  constraint admin_has_no_store check (role <> 'admin' or store_id is null)
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id),
  name text not null check (length(trim(name)) > 0),
  secondary_name text,
  price bigint not null check (price >= 0),
  stock integer not null default 0 check (stock >= 0),
  description text,
  barcode text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (store_id, barcode)
);

create table public.sales (
  id uuid primary key default gen_random_uuid(),
  receipt_number bigint generated always as identity unique,
  idempotency_key uuid not null unique,
  store_id uuid not null references public.stores(id),
  cashier_id uuid not null references public.profiles(id),
  subtotal bigint not null check (subtotal >= 0),
  discount bigint not null default 0 check (discount >= 0),
  total bigint not null check (total >= 0 and total = subtotal - discount),
  created_at timestamptz not null default now()
);

create table public.sale_items (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales(id),
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  quantity integer not null check (quantity > 0),
  unit_price bigint not null check (unit_price >= 0),
  line_total bigint not null check (line_total = quantity * unit_price)
);

create table public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id),
  product_id uuid references public.products(id) on delete set null,
  actor_id uuid not null references public.profiles(id),
  kind text not null check (kind in ('entry', 'sale')),
  quantity integer not null check (quantity > 0),
  note text,
  sale_id uuid references public.sales(id),
  created_at timestamptz not null default now()
);

create table public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles(id),
  store_id uuid references public.stores(id),
  action text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index products_store_active_idx on public.products(store_id, active);
create index sales_store_created_idx on public.sales(store_id, created_at desc);
create index sale_items_sale_idx on public.sale_items(sale_id);
create index stock_movements_store_created_idx on public.stock_movements(store_id, created_at desc);
create index audit_log_created_idx on public.audit_log(created_at desc);

create function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger products_touch_updated_at
before update on public.products
for each row execute function public.touch_updated_at();

create function public.current_profile()
returns public.profiles
language sql
stable
security definer
set search_path = ''
as $$
  select p
  from public.profiles p
  where p.id = (select auth.uid())
    and p.active
$$;

create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select (public.current_profile()).role = 'admin'), false)
$$;

create function public.can_access_store(target_store_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    public.is_admin()
    or (select (public.current_profile()).store_id = target_store_id),
    false
  )
$$;

alter table public.stores enable row level security;
alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.sales enable row level security;
alter table public.sale_items enable row level security;
alter table public.stock_movements enable row level security;
alter table public.audit_log enable row level security;

create policy "Users read their permitted stores"
on public.stores for select to authenticated
using (public.can_access_store(id));

create policy "Users read permitted profiles"
on public.profiles for select to authenticated
using (
  id = (select auth.uid())
  or public.is_admin()
  or (
    (select (public.current_profile()).role = 'responsable'
      and store_id = (select (public.current_profile()).store_id))
  )
);

create policy "Admins update profiles"
on public.profiles for update to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy "Users read products in permitted stores"
on public.products for select to authenticated
using (public.can_access_store(store_id));

create policy "Managers create products"
on public.products for insert to authenticated
with check (
  public.can_access_store(store_id)
  and (select (public.current_profile()).role in ('admin', 'responsable'))
);

create policy "Managers update products"
on public.products for update to authenticated
using (
  public.can_access_store(store_id)
  and (select (public.current_profile()).role in ('admin', 'responsable'))
)
with check (
  public.can_access_store(store_id)
  and (select (public.current_profile()).role in ('admin', 'responsable'))
);

create policy "Managers delete products"
on public.products for delete to authenticated
using (
  public.can_access_store(store_id)
  and (select (public.current_profile()).role in ('admin', 'responsable'))
);

create policy "Users read sales in permitted stores"
on public.sales for select to authenticated
using (public.can_access_store(store_id));

create policy "Users read sale items in permitted stores"
on public.sale_items for select to authenticated
using (
  exists (
    select 1 from public.sales s
    where s.id = sale_id and public.can_access_store(s.store_id)
  )
);

create policy "Users read stock movements in permitted stores"
on public.stock_movements for select to authenticated
using (public.can_access_store(store_id));

create policy "Admins read audit log"
on public.audit_log for select to authenticated
using (public.is_admin());

create function public.create_sale(
  p_items jsonb,
  p_discount bigint default 0,
  p_idempotency_key uuid default gen_random_uuid()
)
returns table (sale_id uuid, receipt_number bigint, total bigint)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile public.profiles;
  v_existing public.sales;
  v_item record;
  v_product public.products;
  v_subtotal bigint := 0;
  v_total bigint;
  v_sale_id uuid;
  v_receipt_number bigint;
begin
  select * into v_profile from public.current_profile();
  if v_profile.id is null then
    raise exception 'Profil utilisateur inactif ou introuvable';
  end if;
  if v_profile.role not in ('admin', 'responsable', 'caissier') then
    raise exception 'Rôle non autorisé à encaisser';
  end if;
  if v_profile.store_id is null then
    raise exception 'Aucune boutique n’est associée à ce compte';
  end if;
  if p_items is null then
    raise exception 'Le panier est vide';
  end if;
  if jsonb_typeof(p_items) is distinct from 'array' then
    raise exception 'Le panier doit être une liste d’articles';
  end if;
  if jsonb_array_length(p_items) = 0 then
    raise exception 'Le panier est vide';
  end if;
  if exists (
    select 1
    from jsonb_array_elements(p_items) as e(value)
    where jsonb_typeof(e.value) is distinct from 'object'
      or coalesce(e.value->>'qty', '') !~ '^[1-9][0-9]*$'
      or coalesce(e.value->>'productId', '') !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
  ) then
    raise exception 'Le panier contient un article invalide';
  end if;
  if p_discount is null or p_discount < 0 then
    raise exception 'La remise ne peut pas être négative';
  end if;

  select * into v_existing
  from public.sales
  where idempotency_key = p_idempotency_key;
  if found then
    return query select v_existing.id, v_existing.receipt_number, v_existing.total;
    return;
  end if;

  for v_item in
    select e.value->>'productId' as product_id,
           sum((e.value->>'qty')::integer)::integer as quantity
    from jsonb_array_elements(p_items) as e(value)
    group by e.value->>'productId'
    order by e.value->>'productId'
  loop
    if v_item.quantity <= 0 then
      raise exception 'Quantité de vente invalide';
    end if;
    select * into v_product
    from public.products
    where id = v_item.product_id::uuid
      and store_id = v_profile.store_id
      and active
    for update;
    if not found then
      raise exception 'Produit introuvable ou indisponible';
    end if;
    if v_product.stock < v_item.quantity then
      raise exception 'Stock insuffisant pour le produit: %', v_product.name;
    end if;
    v_subtotal := v_subtotal + (v_product.price * v_item.quantity);
  end loop;

  if p_discount > v_subtotal then
    raise exception 'La remise dépasse le montant de la vente';
  end if;
  v_total := v_subtotal - p_discount;

  insert into public.sales (
    idempotency_key, store_id, cashier_id, subtotal, discount, total
  ) values (
    p_idempotency_key, v_profile.store_id, v_profile.id, v_subtotal, p_discount, v_total
  )
  returning id, sales.receipt_number into v_sale_id, v_receipt_number;

  for v_item in
    select e.value->>'productId' as product_id,
           sum((e.value->>'qty')::integer)::integer as quantity
    from jsonb_array_elements(p_items) as e(value)
    group by e.value->>'productId'
    order by e.value->>'productId'
  loop
    select * into v_product
    from public.products
    where id = v_item.product_id::uuid
      and store_id = v_profile.store_id
      and active
    for update;

    update public.products
    set stock = stock - v_item.quantity, updated_at = now()
    where id = v_product.id and stock >= v_item.quantity;
    if not found then
      raise exception 'Stock insuffisant pour le produit: %', v_product.name;
    end if;

    insert into public.sale_items (sale_id, product_id, product_name, quantity, unit_price, line_total)
    values (
      v_sale_id, v_product.id, v_product.name, v_item.quantity,
      v_product.price, v_product.price * v_item.quantity
    );
    insert into public.stock_movements (store_id, product_id, actor_id, kind, quantity, sale_id)
    values (v_profile.store_id, v_product.id, v_profile.id, 'sale', v_item.quantity, v_sale_id);
  end loop;

  insert into public.audit_log (actor_id, store_id, action, details)
  values (
    v_profile.id, v_profile.store_id, 'sale.created',
    jsonb_build_object('sale_id', v_sale_id, 'receipt_number', v_receipt_number, 'total', v_total)
  );

  return query select v_sale_id, v_receipt_number, v_total;
end;
$$;

create function public.add_stock(
  p_product_id uuid,
  p_quantity integer,
  p_note text default null
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile public.profiles;
  v_product public.products;
begin
  select * into v_profile from public.current_profile();
  if v_profile.id is null then
    raise exception 'Profil utilisateur inactif ou introuvable';
  end if;
  if v_profile.role not in ('admin', 'responsable')
    and not (v_profile.role = 'caissier' and v_profile.can_stock_entry) then
    raise exception 'Permission d’entrée de stock refusée';
  end if;
  if p_quantity is null or p_quantity <= 0 then
    raise exception 'La quantité doit être supérieure à zéro';
  end if;

  select * into v_product
  from public.products
  where id = p_product_id
    and (v_profile.role = 'admin' or store_id = v_profile.store_id)
    and active
  for update;
  if not found then
    raise exception 'Produit introuvable ou indisponible';
  end if;

  update public.products
  set stock = stock + p_quantity, updated_at = now()
  where id = v_product.id
  returning stock into v_product.stock;

  insert into public.stock_movements (store_id, product_id, actor_id, kind, quantity, note)
  values (v_product.store_id, v_product.id, v_profile.id, 'entry', p_quantity, nullif(trim(p_note), ''));
  insert into public.audit_log (actor_id, store_id, action, details)
  values (
    v_profile.id, v_product.store_id, 'stock.entry',
    jsonb_build_object('product_id', v_product.id, 'quantity', p_quantity)
  );

  return v_product.stock;
end;
$$;

create function public.set_stock_permission(p_profile_id uuid, p_allowed boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor public.profiles;
  v_target public.profiles;
begin
  select * into v_actor from public.current_profile();
  if v_actor.id is null or v_actor.role <> 'admin' then
    raise exception 'Seul un administrateur peut gérer cette permission';
  end if;

  update public.profiles
  set can_stock_entry = p_allowed
  where id = p_profile_id and role = 'caissier'
  returning * into v_target;
  if not found then
    raise exception 'Compte caissier introuvable';
  end if;

  insert into public.audit_log (actor_id, store_id, action, details)
  values (
    v_actor.id, v_target.store_id, 'profile.stock_permission_changed',
    jsonb_build_object('profile_id', v_target.id, 'allowed', p_allowed)
  );
end;
$$;

revoke all on function public.create_sale(jsonb, bigint, uuid) from public, anon;
revoke all on function public.add_stock(uuid, integer, text) from public, anon;
revoke all on function public.set_stock_permission(uuid, boolean) from public, anon;
revoke all on function public.current_profile() from public, anon;
revoke all on function public.is_admin() from public, anon;
revoke all on function public.can_access_store(uuid) from public, anon;
revoke all on function public.touch_updated_at() from public, anon, authenticated;
grant execute on function public.create_sale(jsonb, bigint, uuid) to authenticated;
grant execute on function public.add_stock(uuid, integer, text) to authenticated;
grant execute on function public.set_stock_permission(uuid, boolean) to authenticated;
grant execute on function public.current_profile() to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.can_access_store(uuid) to authenticated;

revoke all on public.stores, public.profiles, public.products, public.sales,
  public.sale_items, public.stock_movements, public.audit_log from public, anon, authenticated;
revoke all on all sequences in schema public from public, anon, authenticated;
grant usage on schema public to authenticated;
grant select on public.stores, public.profiles, public.products, public.sales,
  public.sale_items, public.stock_movements, public.audit_log to authenticated;
grant insert (store_id, name, secondary_name, price, description, barcode, active)
  on public.products to authenticated;
grant update (name, secondary_name, price, description, barcode, active)
  on public.products to authenticated;
