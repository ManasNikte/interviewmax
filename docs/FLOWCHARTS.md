# Flowcharts

GitHub draws these diagrams from the Mermaid source below.

## 1. How a course is made

From a list of 20 concepts to a published course. Every arrow into **Publish** is a gate that must pass.

```mermaid
flowchart LR
  A[20 concepts in order] --> B[lines.py<br/>narration per scene]
  A --> C[scenes.js<br/>one 3D scene per concept]
  A --> D[build script<br/>lessons + problems JSON]
  B --> E[Kokoro TTS am_michael<br/>voice.wav + timeline.json]
  E --> F{Whisper check<br/>every line heard right?}
  F -- garbled --> B
  E --> G[stills.sh<br/>contact sheets]
  C --> G
  G --> H{Every scene readable?<br/>nothing cut off or overlapping}
  H -- no --> C
  F -- ok --> I[mix.py<br/>ambient pad, ducked]
  H -- ok --> J[build.sh<br/>headless Chrome renders frames → ffmpeg 1080p]
  I --> J
  J --> K[web.sh<br/>720p web copy]
  D --> L{validate<br/>schema + JS + Python + SQL solutions}
  L -- errors --> D
  K --> M[build_catalog.py<br/>lessons cut from the film, posters, videos/]
  L -- 0 errors --> N{e2e in Chrome<br/>pages + runners}
  M --> N
  N -- pass --> P[Publish]
```

## 2. One lesson, as the learner sees it

```mermaid
flowchart TD
  S([Open lesson]) --> V[1 · Watch the film scene]
  V -->|80% watched or marked| Q[2 · Exercises: 4 questions]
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
  P[Plan: start date, pace 5–20 lessons/week, study days] --> SEQ[Study order: DSA + SQL side by side, then APIs, system design, microservices]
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

## 5. Where things live

```mermaid
flowchart LR
  subgraph Browser
    IDX[index.html] --> MAIN[main.js router]
    MAIN --> VIEWS[views: home, courses, lesson, practice, planner, settings]
    VIEWS --> STORE[(localStorage lap.v1<br/>single user)]
    VIEWS --> RUN[runner.js → workers]
  end
  subgraph Static files
    CAT[content/catalog.json] --> MAIN
    LES[content/lessons/*.json] --> MAIN
    PRB[content/problems/*.json] --> MAIN
    VID[videos/*.mp4] --> VIEWS
    POS[content/posters/*.jpg] --> VIEWS
  end
  subgraph CDNs
    CM[CodeMirror 5] --> VIEWS
    PY[Pyodide 0.26] --> RUN
    SQ[sql.js 1.10] --> RUN
  end
```
