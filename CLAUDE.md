# CLAUDE.md: how to build learning content for Learning Auto Pilot

You are working in **Learning Auto Pilot**, a single-user course platform (static site, no build step, no server code)
built by Manas Nikte. A course here is a **narrated 3D film** cut into lessons, plus, for every lesson, **exercises**,
an **assignment** and a **tested coding problem**, scheduled into a **weekly plan**. This file tells you how to add or
change a course so it meets the same bar as the five that ship (DSA, SQL, APIs, system design, microservices).

Read these first, in order: `docs/CONTENT_SPEC.md` (the JSON schema), `docs/FLOWCHARTS.md` (how the pieces connect),
`studio/README.md` (the film pipeline), then one finished course end to end, e.g. `studio/films/dsa/` and
`content/lessons/dsa.json` + `content/problems/dsa.json`.

## The definition of done (check all of it before you say a course is finished)

1. `npm run validate` prints `0 errors` (schema + every reference solution, JS and Python, + SQL against SQLite).
2. `npm run e2e` prints `all end-to-end checks passed` (every page renders; every solution is Accepted and every starter
   is not, inside real Chrome using the same Web Worker, Pyodide and sql.js runners learners use).
3. The film: every narration line re-transcribed by Whisper (`studio/common/check.py`), real garbles reworded; stills
   of every scene inspected (`studio/common/stills.sh`): nothing cut off by the frame, no label over another label or
   the caption band, the animation visible when the narration describes it.
4. You looked at the course in a browser (`npm run serve`, open http://127.0.0.1:8080) at desktop and phone width.

Never report a step as done that you did not run. If a check fails, say which and why.

## Building a new course, step by step

Pick a course id (lowercase, no spaces, e.g. `kafka`). Then:

### 1. Plan 20 concepts
Twenty is the unit: lesson N is scene N of the film (scene 0 = intro, scene 21 = recap). Order them so each builds on
the last. For each: the cue (when you'd reach for it), the mechanism, one concrete example with numbers, the trade-off.

### 2. Make the film (`studio/`)
- Copy `studio/films/dsa/` to `studio/films/<id>/` and replace `lines.py` and `scenes.js`.
- `lines.py`: 3–4 short lines per scene. `say` is what Kokoro speaks (`/` = a short pause; spell numbers and symbols
  as words: "O of n", "sequel" for SQL); `cap` is the burned-in caption (digits and symbols). `hold` adds seconds
  after a line when an animation needs time.
- `scenes.js`: one `SC[n] = { group, update(u, lt) }` per scene, using `studio/common/lib.js` (cells, servers,
  databases, packets, arrows, glass boxes, labels, `camKeys`, `keyTag`). **Every frame must be a pure function of
  time** (no state carried between frames): chunks render in parallel and must match the narration exactly. Key
  every animation to `lt(i)`, the start of narration line i, so it moves when the voice says it.
- Visual rules: one idea per shot; show the mechanism moving (packets flow, rows drop, pointers step), never a slide of
  text; numbers live on objects as labels; the scene's key fact (complexity, trade-off) goes in `keyTag(...)`
  (top-right); keep 3D labels out of the bottom ~170 px (captions) and the top-right corner (progress chip, key tag).
- **Look** (one visual style per course, after the Lemo-Opuscar style library): `films/<id>/look.js` exports
  `{ look, accent, title }`. Looks: `blueprint` (white outlines on blue drafting paper), `iso` (light paper, long-lens
  near-orthographic camera, matte pastels, dark ink labels), `keynote` (dark stage, glossy, soft shadows, bloom), `holo`
  (cyan wireframe, additive glow, scanlines). `common/lib.js` adapts every material, light and label to the look, so
  scenes need nothing per look. Pick the look that suits the subject; don't give two neighbouring courses the same one
  without a reason. Text on a light cell needs the `ink` label class.
- **Shots** (after Video ShotCraft's grammar) are automatic in `run()`: an opening wordmark lockup (scene 0, first ~4.7 s),
  a kinetic concept title (top-left, first ~7.5 s of each scene), a chapter card that slides across the last/first 0.5 s
  of each scene, a light sweep and sparkle on the key tag, an end-card lockup. Keep important motion out of those windows.
- **Pixel effects** (after PixelFX: seeded, low-res, pure function of time; `common/fx.js`): call
  `fx(kind, at, u, t0, opts)` in `update()` at moments that carry meaning: `spark` impact, `boom` failure, `zap` fast
  path/push (`opts.to`), `sparkle` success, `ring` broadcast/fan-out, `poof` removal, `spawn` creation, `fire` overload
  (`opts.until`). 4–10 per film, never decoration. Details: `studio/BRIEF_v2.md`.
- Rendering: physical materials, 4× MSAA, ACES, 60 fps, BT.709; `films/<id>/film.html` is a copy of
  `common/film.html`: copy it again whenever the common one changes.
- Pipeline (run inside `studio/films/<id>/`, heavy steps through `../../common/heavy.sh` on small machines):
  `python3 lines.py` → `../../kvenv/bin/python ../../common/tts.py` (voice.wav + timeline.json) →
  `../../kvenv/bin/python ../../common/check.py` → `../../common/stills.sh .` (look at `stills/sheet*.jpg`) →
  mix (`../../common/mix.py`) → `../../common/build.sh .` (film.mp4, 1080p) → `../../common/web.sh <id>` (1080p60 web copy).
- Voice: Kokoro `am_michael`, speed 0.95. Target 8–10 minutes per film.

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
- Add it to the course list in `tools/build_catalog.py`, `tools/validate.mjs`, `tools/validate.py`, `tools/e2e.mjs`.
- Decide where it goes in the study order in `sequence()` (`assets/js/data.js`).
- `python3 tools/build_catalog.py ../studio` (or wherever the studio lives) to cut lessons from the film, make poster
  frames and copy the web film into `videos/`.

### 5. Verify, then commit
Run the full definition of done above. Keep each web film under 50 MB (GitHub's warning size); full-quality films go
in a GitHub Release, not the repo.

## How the platform works (so you don't break it)

- `index.html` + ES modules in `assets/js/`: `main.js` (hash router, sidebar), `store.js` (all progress in one
  localStorage record `lap.v1`; single user, no accounts), `data.js` (content loading, weekly plan), `views/*`.
- A lesson is complete when its 4 steps are: film watched (auto at 80% of the scene, or the button), quiz all right,
  assignment submitted (deliverables ticked + work written), code Accepted.
- The weekly plan chunks the study sequence by the chosen pace; earlier weeks' unfinished lessons are "overdue"; each
  new week opens a check-in; finished lessons come back for quiz review after 3, 7 and 21 days.
- Runners (`assets/js/runner/`): `harness.js` / `harness.py` are the single source of truth for running tests and
  comparing answers, used by the browser and the validators alike. Change them only together, then run validate + e2e.
- Design system: the same tokens, sidebar and brand block as Job Autopilot (`assets/css/app.css`). Keep the
  "Built by Manas Nikte" tag in the sidebar, top bar and footer.

## Style

- UI text: sentence case, plain words, no jargon the learner hasn't met yet.
- Never put secrets, personal data or anyone's email in content or code.
