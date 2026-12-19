create extension if not exists pg_trgm with schema extensions;

create index if not exists sets_name_trgm_idx on public.sets using gin (name extensions.gin_trgm_ops);

create or replace function public.search_sets(
  query text,
  max_results integer default 5,
  collection_user_id uuid default null
)
returns setof public.sets
language sql
stable
set search_path = public, extensions
set pg_trgm.word_similarity_threshold = 0.3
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
    and (starts_with(lower(s.id), q.term) or q.term <% s.name)
  order by
    starts_with(lower(s.id), q.term) desc,
    starts_with(lower(s.name), q.term) desc,
    word_similarity(q.term, s.name) desc,
    s.year_released desc nulls last,
    s.id
  limit least(greatest(max_results, 1), 20);
$$;

revoke all on function public.search_sets(text, integer, uuid) from public, anon;
grant execute on function public.search_sets(text, integer, uuid) to authenticated;

create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

select cron.schedule(
  'sync-catalog-weekly',
  '0 8 * * 1',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url') || '/functions/v1/sync-catalog',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'sync_catalog_key')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 120000
  );
  $$
);
