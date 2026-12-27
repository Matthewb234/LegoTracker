create or replace function public.blind_box_series(s public.sets)
returns text
language sql
stable
security invoker
set search_path = public
as $$
  select regexp_replace(r.name, '\s*(- Random (Box|Bag|Pack)|\(Random (Box|Bag|Pack)\))$', '', 'i')
  from public.sets r
  where case when split_part(s.id, '-', 2) ~ '^\d+$' then split_part(s.id, '-', 2)::int end >= 1
    and s.name !~* '(random (box|bag|pack)|complete|sealed box|tower box)'
    and r.id = split_part(s.id, '-', 1) || '-0'
    and r.name ~* '(- Random (Box|Bag|Pack)|\(Random (Box|Bag|Pack)\))$';
$$;

revoke all on function public.blind_box_series(public.sets) from public, anon;
grant execute on function public.blind_box_series(public.sets) to authenticated;
