create table if not exists public.heartbeats (
  id integer primary key default 1 check (id = 1),
  last_ping timestamptz not null default now(),
  ping_count bigint not null default 0
);

alter table public.heartbeats enable row level security;

revoke all on table public.heartbeats from anon, authenticated;

create or replace function public.keep_alive()
returns timestamptz
language sql
volatile
security definer
set search_path = public
as $$
  insert into public.heartbeats (id, last_ping, ping_count)
  values (1, now(), 1)
  on conflict (id) do update
    set last_ping = excluded.last_ping,
        ping_count = public.heartbeats.ping_count + 1
  returning last_ping;
$$;

revoke all on function public.keep_alive() from public;
grant execute on function public.keep_alive() to anon, authenticated;
