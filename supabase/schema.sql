-- The site's own database: drawings for /wall and daily totals of what gets used.
-- Paste all of it into Supabase > SQL Editor > New query, and press Run. Running it twice is safe.
-- Only the server's secret key can touch these tables: row level security is on, with no policies.

create table if not exists public.wall (
  id uuid primary key default gen_random_uuid(),
  name text not null default '' check (char_length(name) <= 24),
  strokes jsonb not null check (jsonb_typeof(strokes) = 'array' and pg_column_size(strokes) < 100000),
  approved boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists wall_newest on public.wall (approved, created_at desc);

create table if not exists public.counts (
  day date not null default current_date,
  event text not null check (char_length(event) <= 40),
  n integer not null default 0,
  primary key (day, event)
);

create or replace function public.bump(e text) returns void
language sql security invoker set search_path = '' as $$
  insert into public.counts (day, event, n) values (current_date, e, 1)
  on conflict (day, event) do update set n = public.counts.n + 1;
$$;

alter table public.wall enable row level security;
alter table public.counts enable row level security;
revoke all on public.wall, public.counts from anon, authenticated;
revoke execute on function public.bump(text) from public, anon, authenticated;
grant select, insert, update, delete on public.wall, public.counts to service_role;
grant execute on function public.bump(text) to service_role;
