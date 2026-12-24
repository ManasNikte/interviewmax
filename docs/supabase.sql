-- InterviewMax: accounts and per-user progress (Supabase / Postgres).
-- Run once in the Supabase dashboard: SQL editor -> New query -> paste -> Run. Safe to run again (idempotent).
-- Every table has row-level security: a signed-in learner can read and write only their own rows, so several
-- people can use the same site (or the same browser, one after another) without ever seeing each other's progress.
-- The browser uses the project's public "anon" key; it is safe to ship because of these policies.
-- Never put the service_role key in the site or the repo: it bypasses row-level security.
--
-- What the app does with these tables (assets/js/cloud.js):
--   sign up      -> auth.users row; the trigger below creates the profiles row (display_name from sign-up)
--   sign in      -> select app_state where user_id = me; merge with this browser's cache of the same account
--   any change   -> update app_state (optimistic: where rev = last rev seen), then upsert changed
--                   lesson_progress rows and the enrollments for courses with progress
--   rename       -> upsert profiles (display_name, timezone)

-- 1. Profile: one row per learner, created automatically at sign-up.
create table if not exists public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  display_name  text check (char_length(display_name) <= 80),
  timezone      text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- 2. Courses the learner is taking (enrolment), with their chosen weekly pace.
create table if not exists public.enrollments (
  user_id      uuid not null references auth.users (id) on delete cascade,
  course_id    text not null check (course_id ~ '^[a-z0-9-]{1,32}$'),
  enrolled_at  timestamptz not null default now(),
  primary key (user_id, course_id)
);

-- 3. Progress per lesson: which of the 4 steps are done ({video, quiz, assignment, code}: booleans) and when the
--    lesson was completed. A queryable summary; the full record is app_state.
create table if not exists public.lesson_progress (
  user_id       uuid not null references auth.users (id) on delete cascade,
  lesson_id     text not null check (lesson_id ~ '^[a-z0-9-]{1,40}$'),
  steps         jsonb not null default '{}'::jsonb,
  completed_at  timestamptz,
  updated_at    timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

-- 4. The full progress record of one account (the app caches it in the browser as "im.u.<user id>"):
--    profile settings, plan, quiz results, assignment drafts, code, reviews, activity, video positions ("pos") and
--    seconds watched ("seen"). Synced as one document; rev increases on every save so two devices merge, not clobber.
create table if not exists public.app_state (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  state       jsonb not null,
  rev         bigint not null default 1,
  updated_at  timestamptz not null default now(),
  constraint app_state_size check (pg_column_size(state) < 2000000)
);

-- Signed-in learners may use these tables (row-level security below still limits them to their own rows);
-- signed-out visitors get nothing.
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.profiles, public.enrollments, public.lesson_progress, public.app_state
  to authenticated;
revoke all on public.profiles, public.enrollments, public.lesson_progress, public.app_state from anon;

alter table public.profiles        enable row level security;
alter table public.enrollments     enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.app_state       enable row level security;

drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles for all
  using (auth.uid() = id) with check (auth.uid() = id);
drop policy if exists "own enrollments" on public.enrollments;
create policy "own enrollments" on public.enrollments for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "own lesson progress" on public.lesson_progress;
create policy "own lesson progress" on public.lesson_progress for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "own app state" on public.app_state;
create policy "own app state" on public.app_state for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Create the profile row when someone signs up.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep updated_at honest.
create or replace function public.touch() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists touch_profiles on public.profiles;
create trigger touch_profiles before update on public.profiles for each row execute function public.touch();
drop trigger if exists touch_lesson_progress on public.lesson_progress;
create trigger touch_lesson_progress before update on public.lesson_progress for each row execute function public.touch();
drop trigger if exists touch_app_state on public.app_state;
create trigger touch_app_state before update on public.app_state for each row execute function public.touch();
