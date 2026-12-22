<p align="center"><img src="assets/favicon.svg" width="72" height="72" alt=""></p>

# Learning Auto Pilot

<sub>Built by <a href="https://www.linkedin.com/in/manasnikte">Manas Nikte</a> · the learning sibling of
<a href="https://github.com/ManasNikte/job-autopilot">Job Autopilot</a> ·
<a href="https://github.com/ManasNikte">GitHub</a> · <a href="https://www.linkedin.com/in/manasnikte">LinkedIn</a></sub>

**A personal course platform for seven subjects of software engineering:** DSA, SQL, APIs, system design,
microservices, production engineering and AI engineering. 140 concepts, each taught as a short **narrated 3D film scene**, followed by
**exercises**, a hands-on **assignment** and a **LeetCode-style coding problem** with hidden tests, all on a
**weekly plan** that tells you whether you're on track.

> 🌐 **Open it: [manasnikte.github.io/learning-auto-pilot](https://manasnikte.github.io/learning-auto-pilot/)**. No sign-up:
> it works without an account and keeps progress in your browser; sign in to sync progress across devices.

![Dashboard](docs/screenshots/dashboard.png)

> 📄 **[Project report](docs/REPORT.md)** · 🗺️ **[Flowcharts](docs/FLOWCHARTS.md)** · 🧩 **[Content spec](docs/CONTENT_SPEC.md)** ·
> 🤖 **[CLAUDE.md](CLAUDE.md): how Claude Code builds new courses with this pipeline** · 🎬 **[Studio](studio/README.md)**
>
> Screenshots show demo progress.

---

## What's inside

| | |
| --- | --- |
| 🎬 **7 films, 140 scenes** | Narrated 3D explainers (three.js + Kokoro voice) at 1080p, 60 fps, captions burned in, each course in its own visual style (blueprint, isometric, keynote, hologram) with motion-graphics titles and pixel effects at the moments that matter. A lesson opens at its scene; scrub anywhere in the film. |
| ✅ **560 exercises** | Four questions per lesson, an explanation for every answer, and spaced review after 3, 7 and 21 days. |
| 📝 **140 assignments** | Trace it by hand, design it with numbers, write the runbook. Deliverables, a self-check rubric, and your work saved with the lesson. |
| 💻 **140 coding problems** | JavaScript or Python for 120, SQL (SQLite) for 20. **Run** checks the samples, **Submit** runs the hidden tests. You get LeetCode's verdicts: Accepted, Wrong Answer, Runtime Error, Compile Error, Time Limit Exceeded. |
| 📅 **A weekly plan** | Choose a pace (5–20 lessons a week) and study days. You get this week's goal, overdue lessons, a Monday check-in, and a calendar file for your study sessions. |
| ☁️ **Optional account** | Sign in (Supabase) to keep your profile, courses and progress in the cloud and pick up on any device; two devices merge instead of overwriting. |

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

- **This week**: the next lesson with its film still and its four steps, the week day by day (planned and done,
  rest days, today marked), course progress, reviews due, a 16-week study record with your streak, and a banner when
  lessons from earlier weeks are still open.
- **Courses**: each course page lays its lessons out as a path in four parts, current lesson marked, each lesson's
  steps shown. **Full film** plays the whole course film with a chapter list and resumes where you stopped.

| Course | Full film |
| --- | --- |
| ![Course](docs/screenshots/course.png) | ![Full film](docs/screenshots/film.png) |

## A lesson

Every lesson has four steps, like a Coursera module: **watch, exercises, assignment, code**, with a sticky stepper
that ticks each one off and a short confirmation when the lesson is complete.

| Film | Exercises |
| --- | --- |
| ![Film](docs/screenshots/lesson-film.png) | ![Exercises](docs/screenshots/exercises.png) |

- **Watch**: the lesson opens at its scene of the course film. You can scrub, skip and jump anywhere in the whole film
  (Space or K play, ← → 5 s, J L 10 s, F full screen). The scrubber marks every lesson as a chapter and this lesson's
  scene as a range. "Pause at the end of each lesson" (on by default, in the player and in Settings) stops once when
  the scene ends; play continues into the next scene. A lesson counts as watched after 80% of its scene has actually
  played.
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
- **Backup**: download and restore your progress from Settings.

## Run it locally

```bash
git clone https://github.com/ManasNikte/learning-auto-pilot.git
cd learning-auto-pilot
python3 tools/serve.py          # open http://127.0.0.1:8080
```

No build step and no dependencies. `tools/serve.py` is a tiny static server that supports video seeking (range
requests). The full-quality 1080p60 masters are attached to the
[latest release](https://github.com/ManasNikte/learning-auto-pilot/releases/latest); the site uses 1080p60 web copies in `videos/`.

### Cloud sync (optional)
1. Create a free project at [supabase.com](https://supabase.com), open **SQL editor**, paste [`docs/supabase.sql`](docs/supabase.sql) and run it
   (tables for profiles, enrolments, per-lesson progress and the app state, each with row-level security).
2. In **Authentication → URL configuration**, add your site URL (and `http://127.0.0.1:8080` for local use) as a redirect URL.
3. Put the project URL and the public **anon** key in [`assets/js/config.js`](assets/js/config.js). The anon key is meant to be
   public; the security rules keep each learner's rows private. Leave the values empty to run fully offline.

## Quality checks

```bash
node tools/validate.mjs         # schema + every JavaScript solution against every test
python3 tools/validate.py       # every Python solution + every SQL solution (SQLite)
npm i puppeteer-core && node tools/e2e.mjs   # real Chrome: every page renders, every solution Accepted, no starter passes
node tools/screenshots.mjs                   # regenerate docs/screenshots (demo progress, light, dark and phone)
```

## Make your own course

[`CLAUDE.md`](CLAUDE.md) is written for Claude Code. It explains how to plan 20 concepts, make the narrated 3D film,
generate lessons and tested problems, and register the course. It also lists the checks a course must pass before
it's done. Open this repo in Claude Code and ask, for example, *"Build a Kafka course for Learning Auto Pilot"*.

## Project layout

```
index.html, assets/        the app (ES modules, no build): views, store, runners, styles
content/                   catalog.json (lesson ↔ film scene), lessons/*.json, problems/*.json, posters/
videos/                    1080p60 web films, one per course
studio/                    the film pipeline: three.js scenes, Kokoro narration, Whisper check, renderer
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
