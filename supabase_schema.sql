-- Run this in your Supabase SQL Editor (https://supabase.com) to enable Multi-Device Real-Time Sync

create table if not exists public.orders (
  id text primary key,
  student_name text not null,
  student_phone text not null,
  mess_id text not null,
  mess_name text not null,
  meal_type text not null,
  quantity integer not null default 1,
  mode text not null check (mode in ('pickup', 'delivery')),
  base_price integer not null,
  delivery_fee integer not null default 0,
  total_amount integer not null,
  status text not null default 'Pending',
  token_number text not null,
  address text not null,
  order_time text not null,
  payment_status text not null,
  created_at timestamptz default now()
);

-- Enable Realtime on orders table
alter publication supabase_realtime add table public.orders;

-- Allow public read/insert/update for demo/prototype (add Auth policies for production)
alter table public.orders enable row level security;

create policy "Allow all access to orders"
  on public.orders
  for all
  using (true)
  with check (true);
