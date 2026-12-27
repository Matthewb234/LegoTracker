create or replace function public.lookup_box_code(p_code text)
returns jsonb
language sql
stable
security invoker
set search_path = public
as $$
  select jsonb_build_object(
    'status', coalesce(b.status, 'unknown'),
    'base_set', b.base_set,
    'set', to_jsonb(s)
  )
  from (select 1) as one
  left join public.box_codes b on b.code = p_code
  left join public.sets s on s.id = b.set_id and b.status in ('confirmed', 'likely');
$$;

revoke all on function public.lookup_box_code(text) from public, anon;
grant execute on function public.lookup_box_code(text) to authenticated;
