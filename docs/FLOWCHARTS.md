# Flowcharts

GitHub draws these diagrams from the Mermaid source below.

## 1. How a course is made

From 20 lessons to a published course. Every lesson gets its own video; every arrow into **Publish** is a gate.

```mermaid
flowchart LR
  A[20 lessons in order] --> D[build script<br/>lessons + problems JSON]
  D --> L{validate<br/>schema + JS + Python + SQL solutions}
  L -- errors --> D
  D --> COV[coverage checklist per lesson<br/>key points, quiz whys, assignment, problem]
  COV --> B[lines.py<br/>intro, 3–5 beats, recap]
  COV --> C[scenes.js<br/>lessonRun: beat 1 = the kit's concept scene, beats 2..k new]
  B --> E[Kokoro TTS am_michael<br/>voice.wav + timeline.json, 150–195 s]
  E --> F{Whisper check<br/>every line heard right?}
  F -- garbled --> B
  E --> G[stills.sh + render.js previews]
  C --> G
  G --> H{Every beat readable?<br/>nothing cut off or overlapping}
  H -- no --> C
  F -- ok --> R[READY.txt]
  H -- ok --> R
  R --> Q[render queue: lesson_build.sh<br/>mix, render 1080p30 → player/lessons/id.mp4]
  Q --> K[build_catalog.py<br/>duration, chapters, transcript, poster, videos/lessons/]
  K --> UP[encrypt_lessons.py + gh release upload lessons-v4]
  L -- 0 errors --> N{e2e in Chrome<br/>profiles, pages, videos, runners}
  K --> N
  N -- pass --> P[Publish]
  UP --> P
```

## 2. One lesson, as the learner sees it

```mermaid
flowchart TD
  S([Open lesson]) --> HV{Video finished?}
  HV -- yes --> V[1 · Watch the lesson's video<br/>chapters per beat, transcript, resume]
  HV -- not yet --> VS[1 · Video coming soon: key points<br/>mark as watched by hand]
  V -->|80% of the video played, or marked| Q[2 · Exercises: 4 questions]
  VS --> Q
  Q -->|any wrong| QW[Read why each answer is right] --> Q
  Q -->|all right| A[3 · Assignment: produce the deliverables, write the work, self-check the rubric]
  A -->|deliverables ticked + work written| C[4 · Code challenge]
  C -->|Run| R[Sample tests] --> C
  C -->|Submit| U{All hidden tests pass?}
  U -->|Wrong Answer / Runtime Error / Time Limit| C
  U -->|Accepted| D([Lesson complete])
  D --> RV[Comes back for review after 3, 7 and 21 days]
```

## 3. Running code safely in the browser

Learner code never runs on the page itself: each language has its own sandboxed worker, and a timer stops runaway code.

```mermaid
sequenceDiagram
  participant UI as Workspace (page)
  participant RN as runner.js
  participant W as Worker (JS / Pyodide / sql.js)
  participant H as harness (js or py)
  UI->>RN: run(problem, lang, code, "submit")
  RN->>W: postMessage(code, tests)
  Note over RN: timer: 5 s JS/SQL, 10 s Python
  W->>H: compile + call each test
  H-->>W: results [ok, got, expected, error]
  W-->>RN: results
  RN-->>UI: verdict: Accepted / Wrong Answer / Runtime Error / Compile Error
  alt runaway code
    RN->>W: terminate()
    RN-->>UI: Time Limit Exceeded
  end
```

## 4. Staying on track each week

```mermaid
flowchart TD
  P[Plan: start date, pace 5–20 lessons/week, study days] --> SEQ[Study order: DSA + SQL side by side, then APIs, system design, microservices, production, AI engineering]
  SEQ --> W[Weeks = order split by pace]
  W --> T{Today}
  T --> CW[This week's lessons on the dashboard + weekly goal ring]
  T --> OD{Earlier weeks' lessons unfinished?}
  OD -->|yes| B[Overdue badge + Catch up banner]
  OD -->|no| OK[On track]
  T --> NW{New week started?}
  NW -->|yes, no check-in yet| CI[Check-in: what went well, what was hard, confidence 1–5]
  P --> ICS[.ics file: repeating study sessions in your calendar]
```

## 5. Who's learning

One progress record is open at a time; switching closes it first, so two learners never mix.

```mermaid
flowchart TD
  O([Open the site]) --> CFG{config.js has a Supabase URL + anon key?}
  CFG -- no --> LP{A remembered profile?<br/>no PIN: this browser · PIN: this tab only}
  LP -- yes --> OPEN1[open im.p.PROFILE-ID]
  LP -- no --> WHO[Who's learning?<br/>pick, add, or manage profiles]
  WHO -->|PIN set| PIN{PIN right?} -- no --> WHO
  PIN -- yes --> OPEN1
  WHO -->|no PIN| OPEN1
  MIG[old lap.v1 record] -.first run.-> WHO
  CFG -- yes --> SES{Signed in?}
  SES -- no --> AUTH[Sign in / create account<br/>email + password or magic link]
  AUTH --> SES
  SES -- yes --> OPEN2[open cache im.u.USER-ID] --> SYNC[pull + merge, push changes<br/>app_state, lesson_progress, enrollments<br/>RLS: auth.uid = user_id]
  OPEN1 --> APP[The app]
  SYNC --> APP
  APP -->|Switch profile| WHO
  APP -->|Sign out: push, clear the cache| AUTH
```

## 6. Where things live

```mermaid
flowchart LR
  subgraph Browser
    IDX[index.html] --> MAIN[main.js router]
    MAIN --> SESS[session.js<br/>profiles or accounts]
    SESS --> STORE[(localStorage<br/>im.p.PROFILE-ID or im.u.USER-ID)]
    MAIN --> VIEWS[views: home, courses, play all, lesson, practice, planner, settings]
    VIEWS --> STORE
    VIEWS --> PLAYER[player.js<br/>one lesson video]
    VIEWS --> RUN[runner.js → workers]
  end
  subgraph Static files
    CAT[content/catalog.json] --> MAIN
    LES[content/lessons/*.json] --> MAIN
    PRB[content/problems/*.json] --> MAIN
    POS[content/posters/*.jpg] --> VIEWS
  end
  subgraph GitHub release lessons-v4
    VID[LESSON-ID.mp4] --> PLAYER
  end
  subgraph Supabase optional
    AU[Auth] --> SESS
    DB[(Postgres + RLS)] <--> SESS
  end
  subgraph CDNs
    CM[CodeMirror 5] --> VIEWS
    PY[Pyodide 0.26] --> RUN
    SQ[sql.js 1.10] --> RUN
  end
```
