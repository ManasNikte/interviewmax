# CLAUDE.md: how to build learning content for InterviewMax

You are working in **InterviewMax** (formerly Learning Auto Pilot; repo `ManasNikte/interviewmax`, site
https://manasnikte.github.io/interviewmax/), a course platform (static site, no build step, no server code) built by
Manas Nikte. A course is 20 lessons; every lesson has **its own narrated 3D video** (2.5 to 3 minutes), **exercises**,
an **assignment** and a **tested coding problem**, scheduled into a **weekly plan**. Learners are **local profiles**
on one browser, or **accounts** when Supabase is configured. This file tells you how to add or change a course so it
meets the same bar as the seven that ship (DSA, SQL, APIs, system design, microservices, production, AI engineering).

Read these first, in order: `docs/CONTENT_SPEC.md` (the JSON schemas, including `content/catalog.json`),
`docs/FLOWCHARTS.md` (how the pieces connect), `../studio/BRIEF_v3.md` (how a lesson video is made; summarised
below), then one finished lesson end to end: `../studio/lessons/sql-04/` (`lines.py`, `scenes.js`) with
`content/lessons/sql.json` + `content/problems/sql.json` (lesson `sql-04`).

The studio lives **next to this repo** in `../studio` (shared with other agents rendering videos: don't edit its
`common/` or `kits/`). `studio/` inside this repo is a snapshot of the older one-film-per-course pipeline.

## The definition of done (check all of it before you say a course is finished)

1. `npm run validate` prints `0 errors` (schema + every reference solution, JS and Python, + SQL against SQLite).
2. `npm run e2e` prints `all end-to-end checks passed` (every page renders; every solution is Accepted and every starter
   is not, inside real Chrome using the same Web Worker, Pyodide and sql.js runners learners use).
3. Each lesson video: every narration line re-transcribed by Whisper (`common/check.py`), real garbles reworded; stills
   of every beat inspected (`common/stills.sh`): nothing cut off by the frame, no label over another label, a panel,
   the key tag or the caption band, the animation visible when the narration describes it; length 150–195 s.
4. `python3 tools/build_catalog.py ../studio` run after the videos render; then the new videos encrypted and published
   before the catalog is pushed: `python3 tools/encrypt_lessons.py ../player/lessons <dir outside the repo> <ids>`,
   `gh release upload lessons-v4 <dir>/*.m3u8 <dir>/*.ts --clobber`, and the printed `keys.sql` run once in the
   Supabase SQL editor (then deleted). Plain mp4s are never published.
5. You looked at the course in a browser (`npm run serve`, open http://127.0.0.1:8080) at desktop and phone width:
   a lesson with its video (plays, seeks, chapters), a lesson without one ("Video coming soon").

`npm run e2e` needs puppeteer-core: `export PUPPETEER_CORE="$(cd ../studio/node_modules/puppeteer-core && pwd -P)"`.

Never report a step as done that you did not run. If a check fails, say which and why.

## Building a new course, step by step

Pick a course id (lowercase, no spaces, e.g. `kafka`). Then:

### 1. Plan 20 lessons
Twenty is the unit (`<id>-01` … `<id>-20`). Order them so each builds on the last. For each: the cue (when you'd reach
for it), the mechanism, one concrete example with numbers, the trade-off. Write the content (step 3) before the
videos: a lesson's video must teach everything its practice tests.

### 2. Make one video per lesson (`../studio/lessons/<lesson-id>/`; full rules in `../studio/BRIEF_v3.md`)
- **Coverage first.** From `content/lessons/<course>.json` (summary, keyPoints, every quiz `why`, the assignment) and
  the lesson's problem in `content/problems/<course>.json`, list what the learner must know; every item is said in
  the narration *and* shown on screen. Anything borrowed from another lesson is explained briefly. The learner should
  be able to answer every quiz question and start the code problem from this video alone.
- **Shape: 2.5–3.2 minutes (150–195 s).** Scene 0 = intro (2 lines: "Lesson n. / Title." then "In this lesson: / beat
  1, / beat 2, / …"), scenes 1..k = beats (k = 3–5, one idea each, 3–6 lines, one concrete example with numbers),
  scene k+1 = recap (3–4 lines, first starts "Recap.", last ends "Now: the quiz, the exercises, the assignment, and
  the code problem.").
- **Files per lesson:** `look.js` (copy of `films/<course>/look.js`), `film.html` (copy of `common/film.html`),
  `lines.py` (`l(scene, say, cap, hold)`: `say` is what Kokoro speaks, `/` = a short pause, numbers and symbols spelled
  as words, "sequel" for SQL; `cap` is the burned-in caption, ≤ ~110 characters), `scenes.js`.
- **`scenes.js`:** imports `lessonRun` from `../../common/lesson.js` and the course kit `../../kits/<course>/kit.js`
  (its helpers and `SC`, the 20 original concept scenes). Beat 1 reuses `SC[n]` with its four original narration lines
  copied verbatim (or a new scene, with a comment saying why). Beats 2..k are new scenes `{ group, update(u, lt, s) }`.
  Call `lessonRun({ course, n, title, color, takeaway, beats: [{ t: "Beat title" (≤ 24 chars), scene }, …] })`. **The
  beat titles become the chapter names in the app**, so make them read well on their own.
- **Every frame is a pure function of time** (no state between frames: chunks render in parallel). Key every
  animation to `lt(i)`, the start of narration line i. Show the mechanism moving, never a slide of text; numbers live
  on objects; one key fact per beat in `keyTag()` (≤ 34 chars).
- **Layout (1920×1080):** code panel top-left (x ≈ 110–760; keep 3D right of x ≈ 800 while it shows); top-left
  y < 230 is the beat title for its first ~7.5 s; top-right is the progress chip and key tag; the bottom ~210 px holds
  captions and the InterviewMax watermark; the first/last 0.5 s of each beat is the chapter card; scene 0's first
  ~4.7 s is the title lockup. 1–4 pixel effects per lesson (`fx(kind, …)`, meanings in `../studio/BRIEF_v2.md`), only
  where they mean something. Looks per course stay as in `films/<course>/look.js`.
- **Workflow** (inside the lesson folder, every heavy step through `../../common/heavy.sh`, never two at once: the
  machine is shared with a render queue): `python3 lines.py` → `heavy.sh ../../kvenv/bin/python ../../common/tts.py`
  (voice.wav + timeline.json; check `total` is 150–195) → `heavy.sh ../../kvenv/bin/python ../../common/check.py` →
  `heavy.sh ../../common/stills.sh .` and look at every `stills/sheet*.jpg` (plus `render.js . preview t…` for exact
  moments) → fix and repeat → `rm -rf stills clips` → `echo <id> >> ../READY.txt`. The render queue
  (`common/lesson_queue.sh` → `lesson_build.sh`) mixes, renders 1080p30 and writes `../player/lessons/<id>.mp4`.
  Don't run `lesson_build.sh` yourself; append the id again if you change a lesson after it was marked ready.
- **Into the site:** `python3 tools/build_catalog.py ../studio` picks up every finished `../player/lessons/<id>.mp4`
  with its `timeline.json` and beat titles: duration, chapters (Intro, beats, Recap), transcript (the captions), a
  poster from the middle of beat 1 (960×540, `content/posters/<id>.jpg`), and a local copy in `videos/lessons/`
  (gitignored). Lessons without a finished video stay `video: null` ("Video coming soon"). Then encrypt and publish
  them (definition of done, step 4): the live site streams `<id>.m3u8` / `<id>.ts` from the release `lessons-v4`
  through the media worker; plain mp4s are never uploaded.

### 3. Write the content (`content/`)
- `content/lessons/<id>.json`: 20 lessons (`<id>-01` … `<id>-20`) with summary, keyPoints, 4 quiz questions with
  `why`, and an assignment (brief, deliverables, rubric). See `docs/CONTENT_SPEC.md`.
- `content/problems/<id>.json`: one coding problem per lesson: `function`, `class` (stateful designs: caches, limiters,
  breakers; time is always an argument, never a clock) or `sql`. JS and Python starter + reference solution, 6–12
  tests, 1–3 marked `sample`.
- Generate both files from a script in `tools/content/<id>_build.py` and compute every `expected` value by running the
  reference solution (Python harness or sqlite3); hand-check a few. Starters must fail at least one test.
- Write accurate, specific, interview-grade material. No filler, no invented statistics; trade-offs named.

### 4. Register the course
- Add it to `COURSES` in `assets/js/data.js` (id, title, short, unit, colour, blurb) and a colour variable
  (`--c-<id>`, light and dark) in `assets/css/app.css`.
- Add it to the course list in `tools/build_catalog.py`, `tools/validate.mjs`, `tools/validate.py`, `tools/e2e.mjs`,
  and a kit in `../studio/kits/<course>/` (ask the owner: kits are shared studio code).
- Decide where it goes in the study order in `sequence()` (`assets/js/data.js`).
- `python3 tools/build_catalog.py ../studio` (or wherever the studio lives) whenever videos have finished rendering.

### 5. Verify, then commit
Run the full definition of done above. Videos never go in git (`videos/` is ignored): they live in the GitHub release.
Don't commit or push unless the owner asks.

## How the platform works (so you don't break it)

- `index.html` + ES modules in `assets/js/`: `main.js` (hash router, sidebar), `session.js` (who is learning: the
  "Who's learning?" / sign-in screen, local profiles, accounts), `store.js` (the open learner's progress record),
  `cloud.js` (Supabase auth + sync), `player.js` (the lesson video player), `config.js` (Supabase URL + anon key,
  `VIDEO_BASE`), `data.js` (content loading, weekly plan), `views/*`.
- **Learners.** `config.js` empty → local profiles: index `im.profiles` (names, optional PIN hashes), one record per
  profile `im.p.<id>`. Supabase configured → sign-in screen; the account's record is cached as `im.u.<user id>` and
  synced to its own rows (`docs/supabase.sql`, row-level security). Exactly one record is open at a time
  (`store.openRecord`); views must only read progress through `state()` and never cache it across a profile switch.
  The pre-profiles record `lap.v1` is migrated into the first profile (and left in place). Never put the Supabase
  `service_role` key anywhere; the anon key is public by design.
- **Videos.** `catalog.json` gives each lesson `video` (file name or null), `duration`, `chapters`, `transcript`,
  `poster`. On the live site the player streams AES-128 encrypted HLS (`lessons-v4` release) through the media worker
  (`workers/media.js`, Cloudflare): every request carries the signed-in learner's Supabase token, and the key comes
  from `video_key()` in Supabase (logged in `video_views`, 300 per account per day). hls.js (`assets/vendor/`) decrypts
  in memory; there is no file URL to save. A faint watermark with the learner's email moves over the picture. On
  localhost the player plays the plain local copies in `videos/lessons/` (gitignored). It seeks freely, shows chapter
  ticks, resumes per lesson (`state().pos`) and credits "watched" at 80% of the video actually played
  (`state().seen`). Course pages have Play all (`#/course/<id>/play`).
- **Courses are chosen.** A new learner picks courses (`#/choose`, `state().courses`); the weekly plan
  (`sequence()`) only includes chosen courses, in catalog order; a new course is never added to anyone's plan
  automatically. Chosen courses sync to the `enrollments` table.
- **Admin** (`#/admin`): only for emails in `public.admins` (added in the Supabase SQL editor, never in this repo);
  data from `admin_overview()`, which checks on the server. **Certificates**: `issue_certificate()` checks every lesson
  of the course is complete; anyone can verify one at `?cert=<id>` (`get_certificate()`). **Location**: once per
  account, city level from the worker's `/geo` (Cloudflare edge, no GPS, no IP stored), disclosed on the sign-up form.
- A lesson is complete when its 4 steps are: video watched (auto at 80%, or the button; the button also covers
  lessons whose video is not out yet), quiz all right, assignment submitted (deliverables ticked + work written),
  code Accepted.
- The weekly plan chunks the study sequence by the chosen pace; earlier weeks' unfinished lessons are "overdue"; each
  new week opens a check-in; finished lessons come back for quiz review after 3, 7 and 21 days.
- Runners (`assets/js/runner/`): `harness.js` / `harness.py` are the single source of truth for running tests and
  comparing answers, used by the browser and the validators alike. Change them only together, then run validate + e2e.
- Security: `index.html` carries a Content-Security-Policy. Never add inline event handlers (`onclick=`, `onerror=`) or
  new outside origins without updating it; after editing the inline `<script>`, `python3 tools/csp_hash.py` gives the
  new hash. Sign-up password rules in `session.js` (`PW_RULES`) must match the Supabase project's policy.
- Design system: the same tokens, sidebar and brand block as Job Autopilot (`assets/css/app.css`). Keep the
  "Built by Manas Nikte" tag in the sidebar, top bar and footer.

## Style

- UI text: sentence case, plain words, no jargon the learner hasn't met yet.
- Never put secrets, personal data or anyone's email in content or code.
