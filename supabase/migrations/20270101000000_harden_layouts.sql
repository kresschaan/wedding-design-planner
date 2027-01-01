-- Hardening on top of the existing RLS setup. Safe to re-run.
--
-- * Policies apply to signed-in users only, and wrap auth.uid() in a sub-select so Postgres
--   evaluates it once per statement instead of once per row.
-- * Functions get an empty search_path so nothing can shadow the objects they use.
-- * The dashboard query (own rows, newest first) is served by one composite index.
-- * Size limits stop a client that bypasses the app from storing unbounded data. They are added
--   NOT VALID: existing rows are left alone, new and updated rows are checked.


-- Profiles -------------------------------------------------------------------

drop policy if exists "profiles_select_own" on public.profiles;
drop policy if exists "profiles_insert_own" on public.profiles;
drop policy if exists "profiles_update_own" on public.profiles;

create policy "profiles_select_own"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

create policy "profiles_insert_own"
  on public.profiles for insert to authenticated
  with check ((select auth.uid()) = id);

create policy "profiles_update_own"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Layouts --------------------------------------------------------------------

drop policy if exists "layouts_select_own" on public.layouts;
drop policy if exists "layouts_insert_own" on public.layouts;
drop policy if exists "layouts_update_own" on public.layouts;
drop policy if exists "layouts_delete_own" on public.layouts;

create policy "layouts_select_own"
  on public.layouts for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "layouts_insert_own"
  on public.layouts for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "layouts_update_own"
  on public.layouts for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "layouts_delete_own"
  on public.layouts for delete to authenticated
  using ((select auth.uid()) = user_id);

create index if not exists layouts_user_id_updated_at_idx
  on public.layouts (user_id, updated_at desc);
-- Both are covered by the composite index, or never used because every query filters by owner.
drop index if exists public.layouts_user_id_idx;
drop index if exists public.layouts_updated_at_idx;

alter table public.layouts drop constraint if exists layouts_canvas_size_check;
alter table public.layouts add constraint layouts_canvas_size_check
  check (canvas_width between 400 and 5600 and canvas_height between 400 and 5600) not valid;

alter table public.layouts drop constraint if exists layouts_text_length_check;
alter table public.layouts add constraint layouts_text_length_check
  check (
    char_length(name) between 1 and 200
    and char_length(venue_name) <= 200
    and char_length(location) <= 200
  ) not valid;

alter table public.layouts drop constraint if exists layouts_json_shape_check;
alter table public.layouts add constraint layouts_json_shape_check
  check (
    jsonb_typeof(layout_json -> 'objects') is not distinct from 'array'
    and octet_length(layout_json::text) <= 5242880
  ) not valid;

-- Functions ------------------------------------------------------------------

alter function public.handle_new_user() set search_path = '';
alter function public.set_updated_at() set search_path = '';

-- Only the triggers need these.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.set_updated_at() from public, anon, authenticated;
