create table public.wishlist_items (
  id uuid primary key default gen_random_uuid(),
  added_at timestamptz not null default now(),
  user_id uuid not null references public.profiles(id) on update cascade on delete cascade,
  set_id text not null references public.sets(id) on update cascade on delete cascade,
  quantity integer not null default 1 check (quantity > 0),
  notes text,
  constraint wishlist_items_user_set_unique unique (user_id, set_id)
);

alter table public.wishlist_items enable row level security;

revoke all on table public.wishlist_items from anon;
grant select, insert, update, delete on table public.wishlist_items to authenticated;
grant all on table public.wishlist_items to service_role;

create policy wishlist_items_select_own_or_connected on public.wishlist_items
  for select
  to authenticated
  using (user_id = auth.uid() or public.are_connected(auth.uid(), user_id));

create policy wishlist_items_insert_own on public.wishlist_items
  for insert
  to authenticated
  with check (user_id = auth.uid());

create policy wishlist_items_update_own on public.wishlist_items
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy wishlist_items_delete_own on public.wishlist_items
  for delete
  to authenticated
  using (user_id = auth.uid());

create function public.add_to_wishlist(p_set_id text)
returns public.wishlist_items
language sql
security invoker
set search_path = public
as $$
  insert into public.wishlist_items (user_id, set_id)
  values (auth.uid(), p_set_id)
  on conflict (user_id, set_id)
  do update set quantity = wishlist_items.quantity + 1
  returning *;
$$;

create function public.decrement_in_wishlist(p_set_id text)
returns public.wishlist_items
language plpgsql
security invoker
set search_path = public
as $$
declare
  result public.wishlist_items;
begin
  update public.wishlist_items
  set quantity = quantity - 1
  where user_id = auth.uid() and set_id = p_set_id and quantity > 1
  returning * into result;

  if found then
    return result;
  end if;

  delete from public.wishlist_items
  where user_id = auth.uid() and set_id = p_set_id;

  if not found then
    raise exception 'Set not in wishlist';
  end if;

  return null;
end;
$$;

revoke all on function public.add_to_wishlist(text) from public, anon;
grant execute on function public.add_to_wishlist(text) to authenticated;
revoke all on function public.decrement_in_wishlist(text) from public, anon;
grant execute on function public.decrement_in_wishlist(text) to authenticated;

create or replace function public.add_to_collection(p_set_id text)
returns public.collection_items
language plpgsql
security invoker
set search_path = public
as $$
declare
  result public.collection_items;
begin
  insert into public.collection_items (user_id, set_id, quantity)
  values (auth.uid(), p_set_id, 1)
  on conflict (user_id, set_id)
  do update set quantity = collection_items.quantity + 1
  returning * into result;

  update public.wishlist_items
  set quantity = quantity - 1
  where user_id = auth.uid() and set_id = p_set_id and quantity > 1;

  if not found then
    delete from public.wishlist_items
    where user_id = auth.uid() and set_id = p_set_id;
  end if;

  return result;
end;
$$;

drop function public.search_sets(text, integer, uuid);
drop function public.search_sets_count(text, uuid);

create function public.search_sets(
  query text,
  max_results integer default 5,
  collection_user_id uuid default null,
  wishlist_user_id uuid default null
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
    and (
      wishlist_user_id is null
      or exists (
        select 1 from public.wishlist_items wi
        where wi.set_id = s.id and wi.user_id = wishlist_user_id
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

create function public.search_sets_count(
  query text,
  collection_user_id uuid default null,
  wishlist_user_id uuid default null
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
    and (
      wishlist_user_id is null
      or exists (
        select 1 from public.wishlist_items wi
        where wi.set_id = s.id and wi.user_id = wishlist_user_id
      )
    )
    and (starts_with(lower(s.id), q.term) or word_similarity(q.term, s.name) >= 0.3);
$$;

revoke all on function public.search_sets(text, integer, uuid, uuid) from public, anon;
grant execute on function public.search_sets(text, integer, uuid, uuid) to authenticated;
revoke all on function public.search_sets_count(text, uuid, uuid) from public, anon;
grant execute on function public.search_sets_count(text, uuid, uuid) to authenticated;
