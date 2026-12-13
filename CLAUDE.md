# Talíř – project brief for Claude Code

## Who and what
- App for two people (the user and his partner): decide what to cook, plan the week, build a shopping list.
- The user is a beginner developer (mechatronics student). Reply to him in Czech, in short steps. He works on Windows (PowerShell). Explain a command in one line before running it. Do one step at a time and check that it works before the next one. Do not build everything at once.
- Everything must be free. No dependence on Claude or any single LLM at runtime.
- It must be exportable (JSON/CSV) and possible to turn into a public app later, so keep the data model clean and security tight.

## Stack (decided, do not change without asking)
- Frontend: Vite + React + TypeScript, installable PWA (vite-plugin-pwa), hosted on GitHub Pages (public repo, `base: '/talir/'`). UI language: Czech.
- Backend: Supabase free plan (Postgres + Auth), region EU. Auth is e-mail one-time code (not magic link: on iOS the link opens in Safari, not in the Home Screen app).
- Recipe import: one Supabase Edge Function `import-recipe`. No Mealie.
- Deploy: GitHub Actions to Pages on push to main.

## Features (keep all)
1. Recipes: add by link (import), manually, and by dictation (use the phone keyboard dictation, do not build own voice input). Quantities adjustable, servings scaling.
2. Suggestions: swipe card screen. Drag right = chosen, drag left = skip. No buttons, no arrows, no yes/no labels. The colour and icon behind the card are revealed in proportion to the drag distance (blue + check on the right, beige + cross on the left). Past roughly one third of the width the card flies away on release, otherwise it springs back. Either partner choosing a recipe is enough ("stačí jedno ano"); "oba" only raises priority.
3. Chosen recipes screen ("Vybráno") with who chose it (ty / partner / oba).
4. Week plan (Mon–Sun, 7 dinners) and shopping list built from it, grouped by section, checkable.
5. Pantry is inferred, never typed in: checked-off shopping items become "at home", "cooked" subtracts, fresh items expire, a one-time list of staples (salt, oil, flour). Show it as an estimate ("doma 3 z 6"), never silently delete from the list.
6. After cooking: rating 1–5, tags, note, delete (soft delete only).
7. Nutrition: use values from the recipe source when present (per serving). Do not invent numbers.
8. Always keep `source_url` and author with a recipe and show an "open original" link.
9. Export all data as JSON from the app (weekly backup habit).

## Screens (design reference)
Login, Nápady (swipe), Vybráno, Týden, Nákup, Recepty, Nový recept, Po uvaření. Design mockups: https://claude.ai/artifact/PvtzuHgz46VhWU77TXUqaa (the user can screenshot screens for you if you cannot open it).

## Design tokens
- Background cream `#F4EFE3`, card `#FFFDF8`, primary blue `#3552B8`, text navy `#1B2540`, muted `#6B6F80`, soft blue `#E4E9F8`, dashed lines `#D2CAB4`, beige reveal `#E2DBC8`.
- One font family: DM Sans (400/500/600/700). Headings 700 with letter-spacing -0.02em. No handwriting font, no decorative fonts.
- Cards: `#FFFDF8` with 1.5px blue border, radius 20–30. Pills (radius 999). Dashed 1.5px dividers inside lists.
- Bottom nav: pill bar with 1.5px blue border, 5 items (Nápady, Vybráno, Týden, Nákup, Recepty). Active item is a filled blue pill with icon and label, others are icon only.
- Illustrations: hand-drawn style line art, stroke ~4 on a 96px viewBox, round caps, drawn in blue (`currentColor`), one per cuisine (Indian bowl with steam, pasta bowl with fork, pizza slice, burrito bowl, sprout bowl) plus a small original plate mascot. Do not copy real brand mascots or existing artwork.
- Login is the only full-blue screen.

## Database (Supabase Postgres)
Row Level Security is mandatory on every table. Start with:

```sql
create table households (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);
create table household_members (
  household_id uuid not null references households(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  primary key (household_id, user_id)
);
create function public.is_member(h uuid) returns boolean
language sql security definer set search_path = public stable as $$
  select exists (select 1 from public.household_members
                 where household_id = h and user_id = auth.uid())
$$;
create table recipes (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households(id) on delete cascade,
  name text not null,
  source_url text,
  author text,
  servings int,
  time_min int,
  cuisine text,
  tags text[] not null default '{}',
  ingredients jsonb not null default '[]',
  nutrition jsonb,
  rating int check (rating between 1 and 5),
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
alter table households enable row level security;
alter table household_members enable row level security;
alter table recipes enable row level security;
create policy clenove_cte_domacnost on households for select using (is_member(id));
create policy vlastni_clenstvi on household_members for select using (user_id = auth.uid());
create policy clenove_spravuji_recepty on recipes
  for all using (is_member(household_id)) with check (is_member(household_id));
```
The SQL above is the original draft. The reviewed version that was applied lives in `supabase/migrations/0001_init.sql` (no hard delete, members see each other, explicit grants, anon gets nothing); `supabase/tests/rls_test.sql` checks it (17/17 passed on 2026-12-13). Later tables (meal_plan, votes, shopping items, pantry) follow the same pattern: `household_id`, RLS with `is_member`, UUID keys, `created_at`/`updated_at`, soft delete. Ingredients are stored as structured objects: `{amount, unit, name, raw, group, staple}` where `raw` keeps the original text.

## Recipe import rules
- Fetch the page server-side (browsers are blocked by CORS) and read `application/ld+json` blocks, also inside `@graph`. Pick `@type: Recipe`. Tested on one vilgain.cz recipe: it has `name`, `recipeYield`, ISO 8601 `prepTime`/`cookTime`, `nutrition` as text ("330 kcal", "16 g"), `recipeIngredient` as an array of plain strings, `author`.
- Do NOT store preparation steps or images from other sites. Store ingredients, amounts, servings, time, nutrition, author, `source_url`.
- Parse ingredient lines by rule into amount, unit, name. Lines without a number (e.g. "avokádový olej") keep only the name. Pinches ("špetka") and basics (salt, pepper) get `staple: true` and are not added to shopping.
- Czech inflection ("soli" vs "sůl") is NOT solved yet. For now merge shopping items only when names are identical; later add a small alias dictionary.
- Security: the function requires a logged-in user, accepts only https URLs, blocks private/local addresses (SSRF), has a timeout and a size limit, and returns data for preview; the user confirms before saving.

## Security rules (non-negotiable)
- Only the Supabase anon/publishable key may be in the frontend. Never the `service_role` key, never in git.
- `.env` in `.gitignore`. The repo is public, so no secrets anywhere in it.
- RLS on every table; test with a third user who is not in the household and with a logged-out client.
- Disable new sign-ups in Supabase Auth after both accounts exist.
- Render imported text as text (no `dangerouslySetInnerHTML`).
- Any future LLM key lives only in an Edge Function.
- Free plan caveats: project pauses after a week of low activity, no automatic backups. Provide the JSON export and a scheduled keep-alive.

## Build order
0. Tools installed (Node LTS, Git, VS Code). 1. Vite React TS skeleton running locally. 2. GitHub repo + Pages deploy. 3. PWA manifest, install on iPhone and verify. 4. Supabase project, SQL above, RLS test. 5. Login with e-mail code. 6. Recipes list + manual add. 7. Recipe detail with servings scaling. 8. Week plan. 9. Shopping list. 10. After-cooking screen. 11. Swipe screen. 12. Import function. 13. Pantry. 14. Export + keep-alive.

## Unknowns to verify (do not assume)
- Supabase Edge Function limits on the free plan.
- ~~iOS PWA login/session behaviour on the user's iPhone.~~ Verified 2026-12-13: e-mail code login works in the Home Screen app and the session survives closing the app. iOS suspends the app instead of reloading it, so `src/pwa.ts` checks for updates on return to foreground.
- Auth e-mails need custom SMTP (Gmail app password, set in Supabase): without it the templates cannot be edited and the default one has only a link, no code.
- Whether other recipe sites expose JSON-LD the same way as vilgain.cz.
