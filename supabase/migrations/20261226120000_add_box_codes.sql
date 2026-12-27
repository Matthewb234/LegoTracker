create table if not exists public.box_series (
  source text not null,
  series_key text not null,
  base_set text not null,
  display_name text not null,
  detected_by text not null,
  updated_at timestamptz not null default now(),
  primary key (source, series_key)
);

create table if not exists public.box_code_sources (
  code text not null check (code ~ '^\d{7}$'),
  source text not null,
  base_set text not null,
  set_id text references public.sets (id) on delete set null,
  source_name text not null,
  factory text,
  updated_at timestamptz not null default now(),
  primary key (code, source)
);

create index if not exists box_code_sources_set_id_idx on public.box_code_sources (set_id);

create table if not exists public.box_code_sync_runs (
  id bigint generated always as identity primary key,
  ran_at timestamptz not null default now(),
  summary jsonb not null
);

create or replace view public.box_codes
with (security_invoker = true)
as
select
  code,
  min(base_set) as base_set,
  case when count(distinct set_id) = 1 then min(set_id) end as set_id,
  case
    when count(distinct set_id) > 1 then 'disputed'
    when count(distinct set_id) = 0 then 'unmatched'
    when count(set_id) >= 2 then 'confirmed'
    else 'likely'
  end as status,
  array_agg(source order by source) as sources,
  max(updated_at) as updated_at
from public.box_code_sources
group by code;

alter table public.box_series enable row level security;
alter table public.box_code_sources enable row level security;
alter table public.box_code_sync_runs enable row level security;

create policy "box_series_select_authenticated" on public.box_series
  for select to authenticated using (true);
create policy "box_code_sources_select_authenticated" on public.box_code_sources
  for select to authenticated using (true);

revoke all on table public.box_series, public.box_code_sources, public.box_code_sync_runs from anon, authenticated;
revoke all on table public.box_codes from anon, authenticated;
grant select on table public.box_series, public.box_code_sources, public.box_codes to authenticated;
grant all on table public.box_series, public.box_code_sources, public.box_code_sync_runs, public.box_codes to service_role;

select cron.schedule(
  'sync-box-codes-weekly',
  '0 9 * * 1',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url') || '/functions/v1/sync-box-codes',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'sync_catalog_key')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 120000
  );
  $$
);
