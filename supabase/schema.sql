-- The site's own database: drawings for /wall, daily totals of what gets used, how many readers
-- found a page useful, and questions people chose to pass on from the chat.
-- Paste all of it into Supabase > SQL Editor > New query, and press Run. Running it again is safe,
-- and is how to update it when this file changes.
-- Only the server's secret key can touch these tables: row level security is on, with no policies.

create table if not exists public.wall (
  id uuid primary key default gen_random_uuid(),
  name text not null default '' check (char_length(name) <= 24),
  strokes jsonb not null check (jsonb_typeof(strokes) = 'array' and pg_column_size(strokes) < 100000),
  approved boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.wall add column if not exists hearts integer not null default 0;
-- paper, backdrop, finish and stamp
alter table public.wall add column if not exists look jsonb not null default '{}'
  check (jsonb_typeof(look) = 'object' and pg_column_size(look) < 400);
create index if not exists wall_newest on public.wall (approved, created_at desc);

create table if not exists public.counts (
  day date not null default current_date,
  event text not null check (char_length(event) <= 40),
  n integer not null default 0,
  primary key (day, event)
);

create table if not exists public.likes (
  path text primary key check (char_length(path) <= 160),
  n integer not null default 0
);

create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  body text not null check (char_length(body) between 2 and 500),
  created_at timestamptz not null default now()
);

-- one more of something, today
create or replace function public.bump(e text) returns void
language sql security invoker set search_path = '' as $$
  insert into public.counts (day, event, n) values (current_date, e, 1)
  on conflict (day, event) do update set n = public.counts.n + 1;
$$;

-- one more heart on a drawing that is up; answers with its new total
create or replace function public.heart(p uuid) returns integer
language sql security invoker set search_path = '' as $$
  update public.wall set hearts = hearts + 1 where id = p and approved returning hearts;
$$;

-- one more reader who found a page useful; answers with its new total
create or replace function public.like_page(p text) returns integer
language sql security invoker set search_path = '' as $$
  insert into public.likes (path, n) values (p, 1)
  on conflict (path) do update set n = public.likes.n + 1 returning n;
$$;

-- every daily total since a date, as one JSON list
create or replace function public.usage_since(since date) returns json
language sql stable security invoker set search_path = '' as $$
  select coalesce(json_agg(json_build_object('day', day, 'event', event, 'n', n)), '[]'::json)
  from public.counts where day >= since;
$$;

-- all-time totals of the events that start with a prefix
create or replace function public.totals(prefix text) returns json
language sql stable security invoker set search_path = '' as $$
  select coalesce(json_object_agg(event, n), '{}'::json)
  from (select event, sum(n) as n from public.counts where starts_with(event, prefix) group by event) t;
$$;

-- once a day: forget questions after 90 days
create or replace function public.tidy() returns void
language sql security invoker set search_path = '' as $$
  delete from public.questions where created_at < now() - interval '90 days';
$$;

alter table public.wall enable row level security;
alter table public.counts enable row level security;
alter table public.likes enable row level security;
alter table public.questions enable row level security;
revoke all on public.wall, public.counts, public.likes, public.questions from anon, authenticated;
revoke execute on function public.bump(text), public.heart(uuid), public.like_page(text),
  public.usage_since(date), public.totals(text), public.tidy() from public, anon, authenticated;
grant select, insert, update, delete on public.wall, public.counts, public.likes, public.questions to service_role;
grant execute on function public.bump(text), public.heart(uuid), public.like_page(text),
  public.usage_since(date), public.totals(text), public.tidy() to service_role;

notify pgrst, 'reload schema';
