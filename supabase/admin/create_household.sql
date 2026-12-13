-- Talíř: create a household and add existing users to it.
-- Run in Supabase Dashboard -> SQL Editor. Both users must already exist
-- (Authentication -> Users -> Add user). Replace the placeholders IN THE EDITOR ONLY;
-- do not commit real e-mail addresses to this public repo.

with h as (
  insert into public.households (name)
  values ('NAZEV_DOMACNOSTI')
  returning id
),
people (email, display_name) as (
  values
    ('PRVNI_EMAIL', 'PRVNI_JMENO'),
    ('DRUHY_EMAIL', 'DRUHE_JMENO')
)
insert into public.household_members (household_id, user_id, display_name)
select h.id, u.id, p.display_name
from h
cross join people p
join auth.users u on lower(u.email) = lower(p.email)
returning household_id, user_id, display_name;
-- Expected: 2 rows. Fewer rows = an e-mail is misspelled or the user does not exist yet.
