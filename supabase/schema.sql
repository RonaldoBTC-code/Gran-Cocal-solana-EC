-- Esquema de REFERENCIA de El Gran Cocal 3 Hermanos.
-- Deducido de cómo la app usa las tablas (src/app/page.tsx y src/lib/supabase.ts).
-- Si tus tablas ya existen en Supabase, NO hace falta ejecutarlo.
-- Para un proyecto nuevo: pegar en Supabase > SQL Editor > Run.

create extension if not exists "pgcrypto";

-- Catálogo de productos
create table if not exists public.products (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  description text,
  category    text not null,
  price_usd   numeric(10, 2) not null,
  available   boolean not null default true,
  image_url   text
);

-- Pedidos pagados en SOL
create table if not exists public.orders (
  id              uuid primary key default gen_random_uuid(),
  customer_wallet text not null,
  items           jsonb not null,
  total_usd       numeric(10, 2) not null,
  total_sol       numeric(18, 9) not null,
  tx_signature    text not null,
  status          text not null default 'confirmed',
  created_at      timestamptz not null default now()
);

-- Tarjeta de sellos por wallet (5 sellos = 1 gratis)
create table if not exists public.loyalty_cards (
  wallet_address  text primary key,
  stamps          integer not null default 0,
  total_spent_usd numeric(10, 2) not null default 0,
  rewards_claimed integer not null default 0,
  updated_at      timestamptz not null default now()
);

-- Row Level Security (políticas de DEMOSTRACIÓN con la clave pública "anon")
alter table public.products      enable row level security;
alter table public.orders        enable row level security;
alter table public.loyalty_cards enable row level security;

create policy "products_read"  on public.products
  for select using (true);

create policy "orders_read"    on public.orders
  for select using (true);
create policy "orders_insert"  on public.orders
  for insert with check (true);

create policy "loyalty_read"   on public.loyalty_cards
  for select using (true);
create policy "loyalty_insert" on public.loyalty_cards
  for insert with check (true);
create policy "loyalty_update" on public.loyalty_cards
  for update using (true) with check (true);

-- Pedidos en vivo (Supabase Realtime) para la sección "Pedidos en caja"
alter publication supabase_realtime add table public.orders;
