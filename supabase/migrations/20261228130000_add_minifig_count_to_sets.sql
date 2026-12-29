alter table public.sets add column if not exists minifig_count integer not null default 0;

create or replace function public.refresh_minifig_counts()
returns void
language sql
volatile
security invoker
set search_path = public
as $$
  update public.sets s
  set minifig_count = counts.total
  from (
    select s2.id, coalesce(sum(sm.quantity), 0)::integer as total
    from public.sets s2
    left join public.set_minifigs sm on sm.set_id = s2.id
    group by s2.id
  ) counts
  where counts.id = s.id
    and s.minifig_count <> counts.total;
$$;

revoke all on function public.refresh_minifig_counts() from public, anon, authenticated;
grant execute on function public.refresh_minifig_counts() to service_role;

select public.refresh_minifig_counts();
