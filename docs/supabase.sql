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

-- =================================================================================================================
-- v4: approximate location, admin dashboard, course certificates, encrypted video keys. Safe to run again.
-- The admin's email is NOT in this file (the repo is public): add it once in the SQL editor with
--   insert into public.admins (email) values ('you@example.com') on conflict do nothing;
-- =================================================================================================================

-- Approximate location (city level, from the internet connection; never GPS), saved once per account.
alter table public.profiles add column if not exists city text check (char_length(city) <= 80);
alter table public.profiles add column if not exists region text check (char_length(region) <= 80);
alter table public.profiles add column if not exists country text check (char_length(country) <= 2);
alter table public.profiles add column if not exists lat numeric(5, 1) check (lat between -90 and 90);
alter table public.profiles add column if not exists lon numeric(5, 1) check (lon between -180 and 180);
alter table public.profiles add column if not exists located_at timestamptz;

-- Who may open the admin dashboard. No policies: nobody can read or change it through the API.
create table if not exists public.admins (email text primary key check (email = lower(email)));
alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from auth.users u join public.admins a on a.email = lower(u.email)
                 where u.id = auth.uid() and u.email_confirmed_at is not null);
$$;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- Course certificates. Issued only by issue_certificate(), which checks all 20 lessons are complete.
create table if not exists public.certificates (
  id         text primary key check (id ~ '^[A-Z0-9]{12}$'),
  user_id    uuid not null references auth.users (id) on delete cascade,
  course_id  text not null check (course_id ~ '^[a-z0-9-]{1,32}$'),
  name       text not null check (char_length(name) between 1 and 80),
  issued_at  timestamptz not null default now(),
  unique (user_id, course_id)
);
alter table public.certificates enable row level security;
revoke all on public.certificates from anon, authenticated;
grant select on public.certificates to authenticated;
drop policy if exists "own certificates" on public.certificates;
create policy "own certificates" on public.certificates for select using (auth.uid() = user_id);

create or replace function public.issue_certificate(p_course text, p_lessons int default 20) returns public.certificates
language plpgsql volatile security definer set search_path = '' as $$
declare uid uuid := auth.uid(); done int; nm text; c public.certificates;
begin
  if uid is null then raise exception 'sign in first' using errcode = '28000'; end if;
  if p_course !~ '^[a-z0-9-]{1,32}$' then raise exception 'unknown course'; end if;
  select * into c from public.certificates where user_id = uid and course_id = p_course;
  if found then return c; end if;
  select count(*) into done from public.lesson_progress
    where user_id = uid and lesson_id ~ ('^' || p_course || '-[0-9]{2}$') and completed_at is not null;
  if done < greatest(p_lessons, 20) then raise exception 'finish all lessons first (% of %)', done, greatest(p_lessons, 20); end if;
  select coalesce(nullif(trim(display_name), ''), 'Learner') into nm from public.profiles where id = uid;
  insert into public.certificates (id, user_id, course_id, name)
    values (upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)), uid, p_course, left(coalesce(nm, 'Learner'), 80))
    returning * into c;
  return c;
end $$;
revoke all on function public.issue_certificate(text, int) from public, anon;
grant execute on function public.issue_certificate(text, int) to authenticated;

-- Public verification of one certificate by its id (anyone with the link; no listing).
create or replace function public.get_certificate(p_id text)
returns table (id text, name text, course_id text, issued_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select c.id, c.name, c.course_id, c.issued_at from public.certificates c where c.id = upper(p_id) limit 1;
$$;
revoke all on function public.get_certificate(text) from public;
grant execute on function public.get_certificate(text) to anon, authenticated;

-- Encrypted lesson videos: one AES-128 key per lesson. Only video_key() reads them.
create table if not exists public.video_keys (lesson_id text primary key check (lesson_id ~ '^[a-z0-9-]{1,40}$'), key bytea not null check (octet_length(key) = 16));
alter table public.video_keys enable row level security;
revoke all on public.video_keys from anon, authenticated;
create table if not exists public.video_views (id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade, lesson_id text not null, at timestamptz not null default now());
create index if not exists video_views_user_at on public.video_views (user_id, at desc);
alter table public.video_views enable row level security;
revoke all on public.video_views from anon, authenticated;

-- The key for one lesson, for a signed-in learner (the media worker calls this). Logged; 300 per account per day.
create or replace function public.video_key(p_lesson text) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare uid uuid := auth.uid(); k bytea;
begin
  if uid is null then raise exception 'sign in first' using errcode = '28000'; end if;
  if (select count(*) from public.video_views where user_id = uid and at > now() - interval '1 day') >= 300 then
    raise exception 'too many video requests today' using errcode = 'P0001'; end if;
  select key into k from public.video_keys where lesson_id = p_lesson;
  if k is null then return null; end if;
  insert into public.video_views (user_id, lesson_id) values (uid, p_lesson);
  return encode(k, 'base64');
end $$;
revoke all on function public.video_key(text) from public, anon;
grant execute on function public.video_key(text) to authenticated;

-- Everything the admin dashboard shows, one row per account. Admins only.
create or replace function public.admin_overview() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'admins only' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(x order by x->>'last_active' desc nulls last) from (
    select jsonb_build_object(
      'id', u.id, 'email', u.email, 'name', coalesce(p.display_name, split_part(u.email, '@', 1)),
      'joined', u.created_at, 'last_sign_in', u.last_sign_in_at, 'confirmed', u.email_confirmed_at is not null,
      'city', p.city, 'region', p.region, 'country', p.country, 'lat', p.lat, 'lon', p.lon,
      'last_active', s.updated_at,
      'activity', (select jsonb_object_agg(k, v) from jsonb_each(coalesce(s.state -> 'activity', '{}'::jsonb)) as a(k, v)
                   where k >= to_char(now() - interval '30 days', 'YYYY-MM-DD')),
      'completed', (select jsonb_object_agg(d, n) from (select to_char(lp.completed_at, 'YYYY-MM-DD') d, count(*) n
                    from public.lesson_progress lp where lp.user_id = u.id and lp.completed_at > now() - interval '30 days' group by 1) z),
      'lessons_done', (select count(*) from public.lesson_progress lp where lp.user_id = u.id and lp.completed_at is not null),
      'steps', (select jsonb_build_object('video', count(*) filter (where (lp.steps ->> 'video')::boolean),
                  'quiz', count(*) filter (where (lp.steps ->> 'quiz')::boolean),
                  'assignment', count(*) filter (where (lp.steps ->> 'assignment')::boolean),
                  'code', count(*) filter (where (lp.steps ->> 'code')::boolean))
                from public.lesson_progress lp where lp.user_id = u.id),
      'by_course', (select jsonb_object_agg(c, n) from (select split_part(lp.lesson_id, '-', 1) c, count(*) n
                    from public.lesson_progress lp where lp.user_id = u.id and lp.completed_at is not null group by 1) z),
      'courses', (select coalesce(jsonb_agg(e.course_id order by e.enrolled_at), '[]'::jsonb) from public.enrollments e where e.user_id = u.id),
      'certificates', (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'course', c.course_id, 'at', c.issued_at)), '[]'::jsonb)
                       from public.certificates c where c.user_id = u.id),
      'views_7d', (select count(*) from public.video_views v where v.user_id = u.id and v.at > now() - interval '7 days'),
      'solved', (select count(*) from jsonb_each(coalesce(s.state -> 'problems', '{}'::jsonb)) as pr(k, v) where pr.v ? 'solvedAt' and pr.v ->> 'solvedAt' is not null)
    ) x
    from auth.users u left join public.profiles p on p.id = u.id left join public.app_state s on s.user_id = u.id
  ) t), '[]'::jsonb);
end $$;
revoke all on function public.admin_overview() from public, anon;
grant execute on function public.admin_overview() to authenticated;

-- Enrollment is now a choice: let learners drop a course they no longer want.
grant delete on public.enrollments to authenticated;
