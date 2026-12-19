create or replace function public.search_sets(
  query text,
  max_results integer default 5,
  collection_user_id uuid default null
)
returns setof public.sets
language sql
stable
set search_path = public, extensions
as $$
  with q as (select lower(trim(query)) as term)
  select s.*
  from public.sets s, q
  where length(q.term) >= 2
    and (
      collection_user_id is null
      or exists (
        select 1 from public.collection_items ci
        where ci.set_id = s.id and ci.user_id = collection_user_id
      )
    )
    and (starts_with(lower(s.id), q.term) or word_similarity(q.term, s.name) >= 0.3)
  order by
    starts_with(lower(s.id), q.term) desc,
    coalesce(s.theme in ('Gear', 'Books', 'Service Packs', 'Bulk Bricks'), false) asc,
    starts_with(lower(s.name), q.term) desc,
    word_similarity(q.term, s.name) desc,
    s.piece_count desc nulls last,
    s.year_released desc nulls last,
    s.id
  limit least(greatest(max_results, 1), 100);
$$;

create or replace function public.search_sets_count(
  query text,
  collection_user_id uuid default null
)
returns integer
language sql
stable
set search_path = public, extensions
as $$
  with q as (select lower(trim(query)) as term)
  select count(*)::integer
  from public.sets s, q
  where length(q.term) >= 2
    and (
      collection_user_id is null
      or exists (
        select 1 from public.collection_items ci
        where ci.set_id = s.id and ci.user_id = collection_user_id
      )
    )
    and (starts_with(lower(s.id), q.term) or word_similarity(q.term, s.name) >= 0.3);
$$;

revoke all on function public.search_sets_count(text, uuid) from public, anon;
grant execute on function public.search_sets_count(text, uuid) to authenticated;
