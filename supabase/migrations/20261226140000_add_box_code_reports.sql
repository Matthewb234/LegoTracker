create table if not exists public.box_code_reports (
  code text not null check (code ~ '^\d{7}$'),
  user_id uuid not null references public.profiles (id) on update cascade on delete cascade,
  set_id text not null references public.sets (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (code, user_id)
);

alter table public.box_code_reports enable row level security;

create policy "box_code_reports_select_authenticated" on public.box_code_reports
  for select to authenticated using (true);

revoke all on table public.box_code_reports from anon, authenticated;
grant select (code, set_id, created_at) on table public.box_code_reports to authenticated;
grant all on table public.box_code_reports to service_role;

create or replace view public.box_codes
with (security_invoker = true)
as
with claims as (
  select code, base_set, set_id, source, false as is_report, updated_at
  from public.box_code_sources
  union all
  select code, split_part(set_id, '-', 1), set_id, 'user', true, created_at
  from public.box_code_reports
),
per_set as (
  select
    code,
    set_id,
    count(*) as claims,
    count(*) filter (where is_report) as reports,
    row_number() over (partition by code order by count(*) filter (where is_report) desc, count(*) desc, set_id) as rank,
    count(*) over (partition by code) as set_count
  from claims
  where set_id is not null
  group by code, set_id
),
agg as (
  select
    code,
    min(base_set) as base_set,
    array_agg(distinct source order by source) as sources,
    max(updated_at) as updated_at
  from claims
  group by code
)
select
  a.code,
  a.base_set,
  case
    when lead_set.set_count = 1 then lead_set.set_id
    when lead_set.reports >= 2 and lead_set.reports > coalesce(next_set.reports, 0) then lead_set.set_id
  end as set_id,
  case
    when lead_set.code is null then 'unmatched'
    when lead_set.set_count = 1 and lead_set.claims >= 2 then 'confirmed'
    when lead_set.set_count = 1 then 'likely'
    when lead_set.reports >= 2 and lead_set.reports > coalesce(next_set.reports, 0) then 'confirmed'
    else 'disputed'
  end as status,
  a.sources,
  a.updated_at
from agg a
left join per_set lead_set on lead_set.code = a.code and lead_set.rank = 1
left join per_set next_set on next_set.code = a.code and next_set.rank = 2;

create or replace function public.report_box_code(p_code text, p_set_id text)
returns void
language plpgsql
volatile
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  if p_code !~ '^\d{7}$' then
    raise exception 'Invalid box code' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.sets s
    where s.id = p_set_id
      and split_part(s.id, '-', 2) ~ '^\d+$'
      and split_part(s.id, '-', 2)::int >= 1
      and s.name !~* '(random box|complete|sealed box|tower box)'
  ) then
    raise exception 'Not a blind-box figure' using errcode = '22023';
  end if;

  insert into public.box_code_reports (code, user_id, set_id)
  values (p_code, auth.uid(), p_set_id)
  on conflict (code, user_id) do update
    set set_id = excluded.set_id,
        created_at = now();
end;
$$;

revoke all on function public.report_box_code(text, text) from public, anon;
grant execute on function public.report_box_code(text, text) to authenticated;

create or replace function public.box_series_options(p_code text)
returns table (base_set text, name text, year_released integer, guessed boolean)
language sql
stable
security invoker
set search_path = public
as $$
  with scanned as (
    select case when p_code ~ '^\d{7}$' then p_code::bigint end as n
  ),
  guess as (
    select coalesce(
      (select b.base_set from public.box_codes b where b.code = p_code),
      (
        select s.base_set
        from public.box_code_sources s, scanned
        where abs(s.code::bigint - scanned.n) <= 200
        order by abs(s.code::bigint - scanned.n)
        limit 1
      )
    ) as base
  )
  select
    split_part(s.id, '-', 1),
    regexp_replace(s.name, ' - Random Box$', '', 'i'),
    s.year_released,
    coalesce(split_part(s.id, '-', 1) = g.base, false)
  from public.sets s
  cross join guess g
  where s.id ~ '^\d+-0$'
    and s.name ~* ' - Random Box$'
    and (s.year_released >= 2023 or split_part(s.id, '-', 1) = g.base)
  order by 4 desc, s.year_released desc nulls last, s.id desc;
$$;

revoke all on function public.box_series_options(text) from public, anon;
grant execute on function public.box_series_options(text) to authenticated;

create or replace function public.box_series_figures(p_base text)
returns setof public.sets
language sql
stable
security invoker
set search_path = public
as $$
  select s.*
  from public.sets s
  where split_part(s.id, '-', 1) = p_base
    and split_part(s.id, '-', 2) ~ '^\d+$'
    and split_part(s.id, '-', 2)::int >= 1
    and s.name !~* '(random box|complete|sealed box|tower box)'
  order by split_part(s.id, '-', 2)::int;
$$;

revoke all on function public.box_series_figures(text) from public, anon;
grant execute on function public.box_series_figures(text) to authenticated;
