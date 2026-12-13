-- Talíř: Row Level Security test. Run in Supabase Dashboard -> SQL Editor
-- AFTER migrations/0001_init.sql. Everything it creates is rolled back:
-- no test users, households or recipes stay in the database.
--
-- Users: A and B share household H1, C is an outsider in household H2.
-- Also tests a logged-out visitor (anon).
-- Expected result: every row starts with "OK".

create temp table if not exists rls_test_results (nr int, vysledek text);
truncate rls_test_results;

do $$
declare
  ua uuid := gen_random_uuid();
  ub uuid := gen_random_uuid();
  uc uuid := gen_random_uuid();
  h1 uuid := gen_random_uuid();
  h2 uuid := gen_random_uuid();
  r1 uuid := gen_random_uuid();
  r2 uuid := gen_random_uuid();
  n int;
  res text[] := '{}';
begin
  begin
    -- ---------- setup as admin ----------
    insert into auth.users (id, email, aud, role) values
      (ua, 'rls-a@example.invalid', 'authenticated', 'authenticated'),
      (ub, 'rls-b@example.invalid', 'authenticated', 'authenticated'),
      (uc, 'rls-c@example.invalid', 'authenticated', 'authenticated');
    insert into public.households (id, name) values (h1, 'Test H1'), (h2, 'Test H2');
    insert into public.household_members (household_id, user_id) values
      (h1, ua), (h1, ub), (h2, uc);
    insert into public.recipes (id, household_id, name) values
      (r1, h1, 'Recept H1'), (r2, h2, 'Recept H2');

    -- ---------- user A (member of H1) ----------
    perform set_config('request.jwt.claim.sub', ua::text, true);
    perform set_config('request.jwt.claims', json_build_object('sub', ua, 'role', 'authenticated')::text, true);
    set local role authenticated;

    select count(*) into n from public.recipes;
    res := res || case when n = 1 and exists (select 1 from public.recipes where id = r1)
      then 'OK    | A vidí jen recept své domácnosti'
      else 'CHYBA | A vidí ' || n || ' receptů (čekáno 1)' end;

    select count(*) into n from public.household_members;
    res := res || case when n = 2 then 'OK    | A vidí oba členy své domácnosti'
      else 'CHYBA | A vidí ' || n || ' členství (čekáno 2)' end;

    select count(*) into n from public.households;
    res := res || case when n = 1 then 'OK    | A vidí jen svou domácnost'
      else 'CHYBA | A vidí ' || n || ' domácností (čekáno 1)' end;

    begin
      insert into public.recipes (household_id, name) values (h1, 'Nový recept A');
      res := res || 'OK    | A může přidat recept do své domácnosti'::text;
    exception when others then
      res := res || ('CHYBA | A nemůže přidat recept: ' || sqlerrm);
    end;

    begin
      insert into public.recipes (household_id, name) values (h2, 'Podvrh');
      res := res || 'CHYBA | A přidal recept do cizí domácnosti'::text;
    exception when others then
      res := res || 'OK    | A nemůže přidat recept do cizí domácnosti'::text;
    end;

    update public.recipes set note = 'upraveno' where id = r1;
    get diagnostics n = row_count;
    res := res || case when n = 1 then 'OK    | A může upravit svůj recept'
      else 'CHYBA | A nemůže upravit svůj recept' end;

    update public.recipes set note = 'hack' where id = r2;
    get diagnostics n = row_count;
    res := res || case when n = 0 then 'OK    | A nemůže upravit cizí recept'
      else 'CHYBA | A upravil cizí recept' end;

    begin
      update public.recipes set household_id = h2 where id = r1;
      res := res || 'CHYBA | A přesunul recept do cizí domácnosti'::text;
    exception when others then
      res := res || 'OK    | A nemůže přesunout recept do cizí domácnosti'::text;
    end;

    begin
      delete from public.recipes where id = r1;
      res := res || 'CHYBA | A smazal recept natvrdo (má být jen soft delete)'::text;
    exception when others then
      res := res || 'OK    | Natvrdo mazat recepty nejde (jen soft delete)'::text;
    end;

    begin
      insert into public.households (name) values ('Moje nová');
      res := res || 'CHYBA | A založil domácnost z aplikace'::text;
    exception when others then
      res := res || 'OK    | A nemůže zakládat domácnosti'::text;
    end;

    begin
      insert into public.household_members (household_id, user_id) values (h2, ua);
      res := res || 'CHYBA | A se přidal do cizí domácnosti'::text;
    exception when others then
      res := res || 'OK    | A se nemůže přidat do cizí domácnosti'::text;
    end;

    reset role;

    -- ---------- user C (outsider) ----------
    perform set_config('request.jwt.claim.sub', uc::text, true);
    perform set_config('request.jwt.claims', json_build_object('sub', uc, 'role', 'authenticated')::text, true);
    set local role authenticated;

    select count(*) into n from public.recipes where household_id = h1;
    res := res || case when n = 0 then 'OK    | Cizí uživatel C nevidí recepty H1'
      else 'CHYBA | C vidí ' || n || ' receptů z H1' end;

    select count(*) into n from public.household_members where household_id = h1;
    res := res || case when n = 0 then 'OK    | Cizí uživatel C nevidí členy H1'
      else 'CHYBA | C vidí členy H1' end;

    select count(*) into n from public.households where id = h1;
    res := res || case when n = 0 then 'OK    | Cizí uživatel C nevidí domácnost H1'
      else 'CHYBA | C vidí domácnost H1' end;

    reset role;

    -- ---------- logged-out visitor (anon) ----------
    perform set_config('request.jwt.claim.sub', '', true);
    perform set_config('request.jwt.claims', '{"role":"anon"}', true);
    set local role anon;

    begin
      perform 1 from public.recipes limit 1;
      res := res || 'CHYBA | Nepřihlášený může číst recepty'::text;
    exception when others then
      res := res || 'OK    | Nepřihlášený nemůže číst recepty'::text;
    end;

    begin
      perform 1 from public.household_members limit 1;
      res := res || 'CHYBA | Nepřihlášený může číst členství'::text;
    exception when others then
      res := res || 'OK    | Nepřihlášený nemůže číst členství'::text;
    end;

    begin
      insert into public.recipes (household_id, name) values (h1, 'anon');
      res := res || 'CHYBA | Nepřihlášený může přidat recept'::text;
    exception when others then
      res := res || 'OK    | Nepřihlášený nemůže přidat recept'::text;
    end;

    reset role;

    -- Undo everything above.
    raise exception 'rls_test_cleanup';
  exception when others then
    if sqlerrm <> 'rls_test_cleanup' then
      res := res || ('CHYBA | Test se nedokončil: ' || sqlerrm);
    end if;
  end;

  insert into rls_test_results (nr, vysledek)
  select ord, val from unnest(res) with ordinality as t(val, ord);
end
$$;

select nr, vysledek from rls_test_results order by nr;
