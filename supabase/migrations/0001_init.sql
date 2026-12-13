-- Talíř: initial schema (households, members, recipes) with Row Level Security.
-- Run once in Supabase Dashboard -> SQL Editor. Safe to keep in a public repo (no secrets).

-- ---------------------------------------------------------------------------
-- Households and membership
-- ---------------------------------------------------------------------------
create table public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 100),
  created_at timestamptz not null default now()
);

create table public.household_members (
  household_id uuid not null references public.households(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text check (char_length(display_name) <= 50),
  created_at timestamptz not null default now(),
  primary key (household_id, user_id)
);
create index household_members_user_idx on public.household_members (user_id);

-- True when the logged-in user belongs to household h.
-- security definer: reads household_members without triggering its own RLS (no recursion).
create function public.is_member(h uuid) returns boolean
language sql security definer set search_path = '' stable as $$
  select exists (
    select 1 from public.household_members
    where household_id = h and user_id = (select auth.uid())
  )
$$;
revoke execute on function public.is_member(uuid) from public, anon;
grant execute on function public.is_member(uuid) to authenticated;

-- Keeps updated_at current on every update.
create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end
$$;

-- ---------------------------------------------------------------------------
-- Recipes
-- ---------------------------------------------------------------------------
create table public.recipes (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 200),
  source_url text check (source_url is null or source_url ~* '^https?://'),
  author text,
  servings int check (servings > 0),
  time_min int check (time_min >= 0),
  cuisine text,
  tags text[] not null default '{}',
  ingredients jsonb not null default '[]' check (jsonb_typeof(ingredients) = 'array'),
  nutrition jsonb,
  rating int check (rating between 1 and 5),
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index recipes_household_idx on public.recipes (household_id);

create trigger recipes_updated_at before update on public.recipes
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.households enable row level security;
alter table public.household_members enable row level security;
alter table public.recipes enable row level security;

-- Households and memberships are created by the admin in the SQL editor,
-- so the app gets read access only.
create policy clenove_cte_domacnost on public.households
  for select to authenticated using (public.is_member(id));

-- Members see everyone in their own household (needed for "who chose it").
create policy clenove_vidi_clenstvi on public.household_members
  for select to authenticated using (public.is_member(household_id));

-- Recipes: read, add and edit within your household. No delete policy:
-- deleting = setting deleted_at (soft delete).
create policy clenove_ctou_recepty on public.recipes
  for select to authenticated using (public.is_member(household_id));
create policy clenove_pridavaji_recepty on public.recipes
  for insert to authenticated with check (public.is_member(household_id));
create policy clenove_upravuji_recepty on public.recipes
  for update to authenticated
  using (public.is_member(household_id))
  with check (public.is_member(household_id));

-- ---------------------------------------------------------------------------
-- Table privileges (defence in depth on top of RLS)
-- Logged-out visitors (anon) get nothing; logged-in users only what the app needs.
-- ---------------------------------------------------------------------------
revoke all on public.households, public.household_members, public.recipes from anon, authenticated;
grant select on public.households, public.household_members to authenticated;
grant select, insert, update on public.recipes to authenticated;
