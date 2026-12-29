create table if not exists public.minifigs (
  id text primary key,
  name text not null,
  image_url text,
  last_synced timestamptz not null default now()
);

create table if not exists public.set_minifigs (
  set_id text not null,
  minifig_id text not null references public.minifigs (id) on delete cascade,
  quantity integer not null check (quantity > 0),
  last_synced timestamptz not null default now(),
  primary key (set_id, minifig_id)
);

alter table public.minifigs enable row level security;
alter table public.set_minifigs enable row level security;

create policy "minifigs_select_authenticated" on public.minifigs
  for select to authenticated using (true);
create policy "set_minifigs_select_authenticated" on public.set_minifigs
  for select to authenticated using (true);

revoke all on table public.minifigs, public.set_minifigs from anon, authenticated;
grant select on table public.minifigs, public.set_minifigs to authenticated;
grant all on table public.minifigs, public.set_minifigs to service_role;

select cron.schedule(
  'sync-minifigs-weekly',
  '30 8 * * 1',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url') || '/functions/v1/sync-minifigs',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'sync_catalog_key')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 120000
  );
  $$
);
