# Content spec

Every course is two JSON files. `npm run validate` checks both and runs every reference solution; content is not
done until it prints `0 errors`.

- `content/lessons/<course>.json`: an array of exactly 20 lessons, in study order.
- `content/problems/<course>.json`: an array of coding problems, one per lesson (more is fine).

Course ids: `dsa`, `sql`, `apis`, `sysdesign`, `micro`, `prod`, `ai`. A lesson id is `<course>-NN` (`dsa-01` …
`dsa-20`). Every lesson has its own 2.5 to 3 minute video, made in the studio from these files (see the catalog
section at the end): the video must teach everything the lesson's quiz, assignment and problem rely on.

## Lesson

```json
{
  "id": "dsa-01",
  "title": "Two pointers",
  "summary": "Two to four sentences: what it is, the cue that tells you to use it, and what it costs.",
  "keyPoints": ["3 to 6 short, specific bullets a learner should remember"],
  "quiz": [
    { "q": "A question that tests understanding, not recall of a word",
      "options": ["3 to 5 plausible options"], "answer": 1,
      "why": "One or two sentences on why the answer is right (and the trap in the others)." }
  ],
  "assignment": {
    "title": "Short imperative title",
    "brief": "A realistic task, 3 to 6 sentences: design, analyse, explain, or build something by hand.",
    "deliverables": ["2 to 5 concrete things to produce"],
    "rubric": ["2 to 5 checks the learner ticks to self-grade"],
    "steps": ["optional: numbered instructions, one action each, with every rule and convention the learner needs"],
    "minutes": 25,
    "template": "optional: starter text the learner can drop into the answer box (a table skeleton, headings)"
  },
  "problem": "dsa-01-pair-sum"
}
```

Assignment: `brief` sets the scene in 1 to 3 sentences; `steps` say exactly what to do (state any algorithm rules,
return formats and counting conventions, so two learners can't read a step two ways); every deliverable maps to a
step; every rubric item checks a deliverable. Rubric items may give the answers away: the page hides them under
"Check your work" until the learner opens it.

Quiz: 3 to 5 questions per lesson; mix concept, scenario and "what is the complexity / trade-off" questions; vary
the position of the right answer.

## Problem: function or class (JavaScript and Python)

```json
{
  "id": "dsa-01-pair-sum",
  "lesson": "dsa-01",
  "title": "Pair with target sum",
  "difficulty": "Easy",
  "kind": "function",
  "function": { "javascript": "pairSum", "python": "pair_sum" },
  "params": ["numbers", "target"],
  "statement": "Plain text with blank lines between paragraphs. `code` in backticks is shown as code. Lines starting with '- ' become bullets.",
  "examples": [ { "input": "numbers = [1,2,4,6,8], target = 10", "output": "[1, 4]", "explain": "optional" } ],
  "constraints": ["2 <= numbers.length <= 10^4", "numbers is sorted ascending"],
  "hints": ["1 to 3 hints, from gentle to strong"],
  "starter":  { "javascript": "function pairSum(numbers, target) {\n  // your code\n}\n", "python": "def pair_sum(numbers, target):\n    # your code\n    pass\n" },
  "solution": { "javascript": "...", "python": "..." },
  "compare": "exact",
  "tests": [ { "args": [[1,2,4,6,8], 10], "expected": [1, 4], "sample": true } ]
}
```

- `compare`: `exact` (default), `unordered` (top-level list order does not matter), `nested-unordered` (lists of
  lists, order ignored at every level), `float` (numbers within 1e-6).
- Values are JSON. Return lists, not tuples or sets, unless `compare` makes order irrelevant. `null` for "none".
- 6 to 12 tests: 1 to 3 with `"sample": true` (shown and run by **Run**), the rest hidden (run by **Submit**). Cover
  edge cases: empty, one element, duplicates, negatives, large values. Keep inputs small enough to run in well under a
  second in Pyodide.
- No imports beyond the standard library in Python; no Node or browser APIs in JavaScript.

`"kind": "class"` (design problems such as an LRU cache or a rate limiter):

```json
{ "kind": "class", "class": { "javascript": "LRUCache", "python": "LRUCache" },
  "tests": [ { "ops": [["LRUCache", 2], ["put", 1, 1], ["get", 1], ["get", 3]], "expected": [null, null, 1, -1], "sample": true } ] }
```

The first op constructs the class (its expected value is `null`); each later op calls a method. Method names must be
the same in both languages (use short lowercase names like `get`, `put`, `allow`, `record`). Time is always passed in
as an argument (`allow(t)`), never read from a clock, so tests are deterministic.

## Problem: SQL (SQL course)

```json
{
  "id": "sql-14-dept-headcount", "lesson": "sql-14", "title": "Headcount by department", "difficulty": "Easy",
  "kind": "sql",
  "statement": "...", "examples": [], "hints": [],
  "setup": "CREATE TABLE ...; INSERT INTO ...;",
  "starter": { "sql": "SELECT\n  -- your query\n  1;" },
  "solution": { "sql": "SELECT d.name, COUNT(e.id) ..." },
  "ordered": false,
  "tests": [ { "sample": true, "expected": { "columns": ["name", "headcount"], "rows": [["Data", 3]] } },
             { "setup": "INSERT INTO employees VALUES (...);", "expected": { "columns": [...], "rows": [...] } } ]
}
```

SQL runs in SQLite (sql.js 1.10.3 = SQLite 3.45 in the browser, sqlite3 in the validator): use SQLite syntax.
Window functions, CTEs, `||`, RIGHT JOIN and FULL JOIN are all supported; avoid functions newer than SQLite 3.45. A test's
own `setup` runs after the problem's `setup`, so hidden tests can add rows to catch wrong answers. `ordered: true`
only when the statement asks for an order.

## Catalog (`content/catalog.json`, generated)

Never edit it by hand: `python3 tools/build_catalog.py [path/to/studio]` (default `../studio`) writes it from the
lesson files and the studio's lesson folders. `npm run validate` checks it.

```json
{ "version": 3, "release": "lessons-v3", "courses": [ { "id": "sql", "lessons": [
  { "id": "sql-04", "n": 4, "title": "DISTINCT", "video": "sql-04.mp4", "duration": 182.73,
    "chapters": [ { "t": 0, "title": "Intro" }, { "t": 16.553, "title": "Remove duplicates" }, "…", { "t": 150.297, "title": "Recap" } ],
    "transcript": [ { "t": 2.4, "text": "Lesson 4: DISTINCT." }, "…" ],
    "poster": "content/posters/sql-04.jpg" },
  { "id": "sql-05", "n": 5, "title": "INSERT", "video": null, "duration": 0, "chapters": [], "transcript": [],
    "poster": "content/posters/sql-05.jpg" } ] } ] }
```

- `video` is a file name; the app plays `VIDEO_BASE + video` (`assets/js/config.js`: `videos/lessons/` on
  localhost, the GitHub release `lessons-v3` on the live site). `null` = not finished yet: the app shows "Video coming
  soon" and the learner can still do the other steps.
- `chapters`: Intro (scene 0), one per beat with the beat title from the lesson's `scenes.js`, Recap (last scene).
- `transcript`: the burned-in captions with their start times; the Watch step shows them grouped by chapter.
- `poster`: a 960×540 frame from the middle of beat 1 once the video exists.
