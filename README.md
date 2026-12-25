<p align="center"><a href="https://manasnikte.github.io/interviewmax/"><img src="assets/og.png" width="840" alt="InterviewMax: interview prep with a 3D video for every lesson"></a></p>

# InterviewMax

**[Open the live site](https://manasnikte.github.io/interviewmax/)** (free account)

<sub>Built by <a href="https://www.linkedin.com/in/manasnikte">Manas Nikte</a> · the learning sibling of
<a href="https://github.com/ManasNikte/job-autopilot">Job Autopilot</a> ·
<a href="https://github.com/ManasNikte">GitHub</a> · <a href="https://www.linkedin.com/in/manasnikte">LinkedIn</a></sub>

**Interview prep for seven subjects of software engineering:** DSA, SQL, APIs, system design, microservices,
production engineering and AI engineering. 140 lessons, each with its **own 2.5 to 3 minute narrated 3D video**,
followed by **exercises**, a hands-on **assignment** and a **LeetCode-style coding problem** with hidden tests, all on
a **weekly plan** that tells you whether you're on track. Several people can learn on one browser, each with their own
progress, with accounts: sign in with email and password (or a magic link) and your progress follows you to any device.

> 🌐 **Open it: [manasnikte.github.io/interviewmax](https://manasnikte.github.io/interviewmax/)**. Pick or create a
> profile on the "Who's learning?" screen; your progress stays in your browser.

![Dashboard](docs/screenshots/dashboard.png)

> 📄 **[Project report](docs/REPORT.md)** · 🗺️ **[Flowcharts](docs/FLOWCHARTS.md)** · 🧩 **[Content spec](docs/CONTENT_SPEC.md)** ·
> 🤖 **[CLAUDE.md](CLAUDE.md): how Claude Code builds new courses with this pipeline** · 🎬 **[Studio (v2 films)](studio/README.md)**
>
> Screenshots show demo progress.

---

## What's inside

| | |
| --- | --- |
| 🎬 **A video per lesson** | Each lesson's own narrated 3D video (three.js + Kokoro voice, 1080p, captions burned in): an intro, 3 to 5 beats that teach everything the lesson's practice tests, and a recap. Each course has its own visual style (blueprint, isometric, keynote, hologram). Chapters for every beat, a clickable transcript, resume where you stopped, and Play all per course. Videos are rolling out lesson by lesson; the rest say "Video coming soon". |
| ✅ **560 exercises** | Four questions per lesson, an explanation for every answer, and spaced review after 3, 7 and 21 days. |
| 📝 **140 assignments** | Trace it by hand, design it with numbers, write the runbook. Deliverables, a self-check rubric, and your work saved with the lesson. |
| 💻 **140 coding problems** | JavaScript or Python for 120, SQL (SQLite) for 20. **Run** checks the samples, **Submit** runs the hidden tests. You get LeetCode's verdicts: Accepted, Wrong Answer, Runtime Error, Compile Error, Time Limit Exceeded. |
| 📅 **A weekly plan** | Choose a pace (5–20 lessons a week) and study days. You get this week's goal, overdue lessons, a Monday check-in, and a calendar file for your study sessions. |
| 👥 **Profiles or accounts** | Out of the box: local profiles on this browser (a name and an optional 4-digit PIN), each with its own progress. With a free Supabase project: email and password (or a magic link) accounts, each learner's progress in their own rows, synced across devices. |

| Course | Lessons |
| --- | --- |
| **DSA: 20 patterns** | Two pointers · Sliding window · Fast and slow pointers · Prefix sums · Hashing · Binary search · Merge intervals · Cyclic sort · Linked list reversal · Monotonic stack · Tree BFS · Tree DFS · Graph traversal · Topological sort · Union-Find · Heap / top K · K-way merge · Backtracking · Dynamic programming · Greedy |
| **SQL: 20 commands** | SELECT / FROM · WHERE · ORDER BY / LIMIT · DISTINCT · INSERT · UPDATE · DELETE · CREATE / ALTER / DROP · Constraints · INNER JOIN · LEFT / RIGHT / FULL JOIN · Self join · Aggregates · GROUP BY · HAVING · Subqueries · CTEs · Window functions · CASE / COALESCE · Indexes and transactions |
| **APIs: 20 concepts** | What an API is · Request lifecycle · HTTP methods · Status codes · Headers · REST · Idempotency · Statelessness · JSON · Authentication · OAuth 2.0 · HTTPS / TLS · CORS · Pagination · Filtering and sorting · Versioning · Rate limiting · REST vs GraphQL vs gRPC · Webhooks · Error design |
| **System design: 20 concepts** | Scaling · Load balancing · Caching · Cache strategies · CDN · SQL vs NoSQL · Indexing · Replication · Sharding · Consistent hashing · CAP · Consistency models · Message queues · Pub/sub · Rate limiting · Proxies and gateways · Availability · Latency vs throughput · Estimation · Observability |
| **Microservices: 20 concepts** | Monolith vs microservices · Service boundaries · Database per service · Sync and async communication · API gateway · Service discovery · Load balancing · Circuit breaker · Retries and backoff · Saga · Event sourcing · CQRS · Outbox · Docker · Kubernetes · Config and secrets · Tracing · Logging and monitoring · CI/CD |
| **Production engineering: 20 concepts** | Authentication · Authorization · API integration · Webhooks · Rate limiting in practice · State management on the front end · Redis · Caching in practice · Database indexing in practice · Background jobs and queues · WebSockets · Load balancing in practice · The testing pyramid · Writing good tests · Docker images · Docker Compose and config · Kubernetes basics · Kubernetes in production · CI/CD pipeline · Monitoring |
| **AI engineering: 20 concepts** | How an LLM works · Sampling · Prompting · Embeddings · Vector databases · Approximate nearest neighbour search · Chunking · RAG · Hybrid search and reranking · Evaluating RAG · Tool use and function calling · AI agents · Agent memory and planning · MCP servers · Multi-agent systems · Guardrails and prompt injection · Evals · Fine-tuning · Cost and latency · Shipping an AI feature |

## The interface

A calm app in light and dark (or matching your system), with a collapsible sidebar on desktop and a bottom tab bar
on phones. Everything is reachable from the keyboard: **⌘K / Ctrl K** opens a command palette that jumps to any
lesson, problem, course or page, and **?** lists every shortcut.

| This week (light) | This week (dark) |
| --- | --- |
| ![This week](docs/screenshots/dashboard.png) | ![This week, dark](docs/screenshots/dashboard-dark.png) |

- **This week**: the next lesson with its video still and its four steps, the week day by day (planned and done,
  rest days, today marked), course progress, reviews due, a 16-week study record with your streak, and a banner when
  lessons from earlier weeks are still open.
- **Courses**: each course page lays its lessons out as a path in four parts, current lesson marked, each lesson's
  steps shown. **Play all** plays the course's finished lesson videos as a playlist, going on to the next one
  (a setting).
- **Who's learning?**: pick your profile (or add one) when the site opens; switch from the sidebar or Settings.

| Course | Play all |
| --- | --- |
| ![Course](docs/screenshots/course.png) | ![Play all](docs/screenshots/play-all.png) |

![Who's learning?](docs/screenshots/profiles.png)

## A lesson

Every lesson has four steps, like a Coursera module: **watch, exercises, assignment, code**, with a sticky stepper
that ticks each one off and a short confirmation when the lesson is complete.

| Video | Exercises |
| --- | --- |
| ![Video](docs/screenshots/lesson-video.png) | ![Exercises](docs/screenshots/exercises.png) |

- **Watch**: the lesson's own video. Seek anywhere (Space or K play, ← → 5 s, J L 10 s, F full screen); the scrubber
  marks each beat as a chapter, the chapter buttons and the transcript lines jump to their moment, and the video
  resumes where you stopped. It counts as watched once 80% of it has actually played (over one or more sittings).
  Lessons whose video is not finished yet say "Video coming soon" and show the key points; the other steps work.
- **Exercises**: one question at a time, with right or wrong feedback and the reason, then a results summary.
- **Assignment**: the brief and checklists on one side, your work (autosaved, with a word count) on the other.

The code step is a LeetCode-style workspace: problem on the left, editor on the right (drag the dividers to resize),
a console with **Test cases** and **Result** tabs, and a verdict (Accepted, Wrong Answer, Runtime Error, Compile
Error, Time Limit Exceeded) with the pass count and runtime. Your code runs in your browser: JavaScript in a Web
Worker, Python in [Pyodide](https://pyodide.org), SQL in [sql.js](https://sql.js.org), each in its own sandbox with a
time limit.

![Code workspace](docs/screenshots/code.png)

| Problems | On a phone |
| --- | --- |
| ![Problems](docs/screenshots/problems.png) | <img src="docs/screenshots/phone-dashboard.png" width="300" alt="Phone"> |

## Staying on track each week

![Weekly plan](docs/screenshots/planner.png)

- **This week** on the dashboard, day by day, with a goal ring and a banner for anything overdue from earlier weeks.
- **Monday check-in**: what went well, what was hard, and how confident you feel (1 to 5).
- **Spaced review**: finished lessons come back for a quiz after 3, 7 and 21 days.
- **Calendar**: one click downloads an `.ics` file with repeating study sessions until the plan ends.
- **Backup**: download and restore your progress from Settings (per profile).

## Run it locally

```bash
git clone https://github.com/ManasNikte/interviewmax.git
cd interviewmax
python3 tools/serve.py          # open http://127.0.0.1:8080
```

No build step and no dependencies. `tools/serve.py` is a tiny static server that supports video seeking (range
requests).

### Lesson videos
One video per lesson. They are **not in git** and **never published as plain files**: the live site streams each one
as AES-128 encrypted HLS from the GitHub release `lessons-v4`, through the media worker ([`workers/media.js`](workers/media.js)),
to signed-in learners only, with the key handed out by Supabase. On `localhost` / `127.0.0.1` the app plays the plain
local copies in `videos/lessons/`.

```bash
python3 tools/build_catalog.py ../studio      # catalog.json (durations, chapters, transcripts), posters, videos/lessons/
python3 tools/encrypt_lessons.py ../player/lessons ~/im-enc sql-21   # encrypt new lessons (outside the repo)
gh release upload lessons-v4 ~/im-enc/*.m3u8 ~/im-enc/*.ts --clobber # publish the encrypted files
# then run ~/im-enc/keys.sql once in the Supabase SQL editor and delete it
```

The catalog lists a video only when its file is finished, so build the catalog, upload the new files to the release,
then commit `content/` (catalog and posters). A lesson whose video isn't uploaded yet would show "This video didn't
load", so upload before you push.

### Who's learning: local profiles or accounts
**Without any setup** (`SUPABASE_URL` empty in `assets/js/config.js`), the site opens on **Who's learning?**: each
person makes a profile (a name, optionally a 4-digit PIN) and gets their own progress, saved only in that browser.
A PIN only stops someone opening a profile by accident; it is not security (anyone with the browser can read its
storage). Progress from before profiles (the old `lap.v1` record) becomes the first profile automatically.

**Accounts (on for the live site).** The live site uses a free Supabase project (`jcptyvztkmrpkwudajtf`), so it opens on a sign-in screen instead (email and
password, or a magic link), and each account's progress is stored in its own rows and synced across devices. To point a fork at your own project:
1. Create a free project at [supabase.com](https://supabase.com). Open **SQL editor**, paste
   [`docs/supabase.sql`](docs/supabase.sql) and **Run** it (tables for profiles, enrolments, per-lesson progress and the
   app state, each with row-level security so a user can only read and write their own rows).
2. **Authentication → Sign In / Providers → Email**: keep Email enabled. "Confirm email" on means new users click a
   link before their first sign-in (recommended).
3. **Authentication → URL configuration**: set **Site URL** to `https://manasnikte.github.io/interviewmax/` and add
   it to **Redirect URLs**, plus `http://127.0.0.1:8080/` and `http://localhost:8080/` for local use. Magic links and
   confirmation links only go to these addresses.
4. **Project settings → API keys**: copy the **Project URL** and the **publishable** key (or the legacy **anon** key) into `SUPABASE_URL` and
   `SUPABASE_ANON_KEY` in [`assets/js/config.js`](assets/js/config.js), commit and push.

### Security
- **Accounts:** email + password (10+ characters with lowercase, uppercase and a number, enforced by Supabase and
  checked live on the sign-up form) or a magic link; email confirmation on; changing the email needs confirming on
  both addresses; changing the password needs the current one and a recent sign-in; magic links expire after 15 min.
- **Bot check:** Cloudflare Turnstile on sign-in, sign-up and magic links (`assets/js/captcha.js`, site key in
  `config.js`), verified by Supabase (Authentication → Attack Protection, with the Turnstile secret key; the secret
  never goes in the repo). Most people never see it; it asks for a click only when it is unsure.
- **Abuse limits:** 30 sign-in attempts per 5 minutes per IP, 30 sign-ups / magic links / resets per 5 minutes per
  IP; reused refresh tokens are detected and the session revoked. **Sign out everywhere** (Settings) ends every
  session of the account.
- **Data:** row-level security on every table: a signed-in learner reaches only their own rows, signed-out visitors
  reach nothing (the `anon` role has no table access). Only the public publishable key is in the site.
- **Browser:** a strict Content-Security-Policy (only this site, its Supabase project and the listed CDNs may run
  code or receive data; no inline handlers), `strict-origin-when-cross-origin` referrers, and the page refuses to
  run inside another site's frame. `python3 tools/csp_hash.py` (part of `npm run validate`) checks the inline script's
  hash after edits.
- **Videos:** encrypted (AES-128 HLS, a random key per lesson) and streamed only to signed-in learners through a
  Cloudflare Worker that verifies their Supabase token; keys come from Supabase, per account, logged and capped at
  300 a day. The player decrypts in memory (no file address to save), blocks the save/copy menu and picture-in-picture,
  and shows a faint moving watermark with the learner's email so a screen recording can be traced. Nothing in a
  browser can stop screen recording itself; that needs paid DRM (Widevine/FairPlay).
- **What stays public:** the site is static on GitHub Pages, so course content (lessons, problems, videos) can be
  fetched by anyone who knows the URLs, like any open course (the video files are encrypted). What is private is each learner's progress, code,
  answers and account.

The anon key is public by design: row-level security is what protects the data. **Never put the `service_role`
key in this repo or in the site**: it bypasses row-level security. Local profiles are not used when accounts are on;
on a learner's first sign-in the app offers to add progress from before accounts (`lap.v1`) to their account, and
signing out removes that account's synced progress from the browser.

## Quality checks

```bash
node tools/validate.mjs         # schema + every JavaScript solution against every test
python3 tools/validate.py       # every Python solution + every SQL solution (SQLite)
npm i puppeteer-core && node tools/e2e.mjs   # real Chrome: profiles kept apart, every page renders, lesson videos load and seek, every solution Accepted, no starter passes
node tools/e2e-accounts.mjs                  # accounts mode against a fake Supabase: sign up/in/out, accounts never see each other's progress
npm run e2e                                  # both of the above
node tools/screenshots.mjs                   # regenerate docs/screenshots (demo progress, light, dark and phone)
```

## Make your own course

[`CLAUDE.md`](CLAUDE.md) is written for Claude Code. It explains how to plan 20 lessons, make each lesson's narrated
3D video, generate lessons and tested problems, and register the course. It also lists the checks a course must pass before
it's done. Open this repo in Claude Code and ask, for example, *"Build a Kafka course for InterviewMax"*.

## Project layout

```
index.html, assets/        the app (ES modules, no build): views, store, session (profiles/accounts), player, runners, styles
content/                   catalog.json (each lesson's video, chapters, transcript), lessons/*.json, problems/*.json, posters/
videos/lessons/            local copies of the lesson videos (not in git; the site streams them from the release)
studio/                    snapshot of the v2 course-film pipeline (the live studio is ../studio, next to this repo)
tools/                     validators, e2e test, catalog builder, content build scripts, local server
docs/                      report, flowcharts, content spec, screenshots
```

## Design credits

The interface follows the rules of three open design skills, applied by hand (nothing from them is installed):
**[unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky (@heydamir)**, CC BY 4.0 (no "AI look": no
gradients or glows, hairline borders, one accent, a fixed type scale, quiet motion);
[hallmark](https://github.com/nutlope/hallmark) by nutlope, MIT (tokens for every colour and font, focus
states, reduced motion, checked at 320 to 1920 px); and the line-drawn isometric empty-state figures follow the style
of [hairline](https://github.com/lucasmarkes/hairline) by lucasmarkes, MIT.

## License

Copyright (c) 2026 Manas Nikte. All rights reserved. You can read the code here and learn on the live site; copying,
re-hosting or reusing any part of it (code, course content, videos) needs written permission. See [LICENSE](LICENSE).
