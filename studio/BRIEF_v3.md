# Lesson videos v3: one standalone video per lesson (InterviewMax)

Studio root: this folder (`studio/`). The platform is being renamed **InterviewMax**. Until now a lesson's video was a
~25 s slice of a long course film, covering one of the lesson's ~6 points, while the quiz, exercises, assignment and
code problem tested all of them (some even used ideas from later lessons). Learners noticed. Now every lesson gets its
**own video, 2.5–3.2 minutes (150–195 s)**, that teaches **everything that lesson's practice tests**, and nothing in
the practice should need a later video.

**The worked example is `lessons/sql-04/` (DISTINCT). Read its `lines.py` and `scenes.js` first, and look at
`lessons/sql-04/stills/` if present.** Then `BRIEF_v2.md` (looks, shots, pixel effects: still apply) and
`common/lesson.js` (the lesson frame). Do not edit anything in `common/` or `kits/`.

## Sources of truth for a lesson (read these before writing a word)
In `../learning-autopilot/content/`:
- `lessons/<course>.json`: the lesson's `summary`, `keyPoints`, `quiz` (questions, options, answer, `why`) and
  `assignment` (brief, deliverables, rubric).
- `problems/<course>.json`: the lesson's coding problem (`lesson` field = lesson id): statement, examples, hints.
Make a coverage checklist: every key point, every fact a quiz `why` relies on, the core skill the assignment needs, and
the approach the code problem needs (explain the idea and the trap, do not dictate the full solution). If a quiz or
problem uses something from another lesson (e.g. a join in a DISTINCT lesson), the video explains it briefly in plain
words. Every item on the checklist must be said in the narration AND shown on screen.

## Files per lesson: `lessons/<lesson-id>/` (ids as in the JSON, e.g. `dsa-07`)
- `look.js`: copy `films/<course>/look.js` exactly.
- `film.html`: copy `common/film.html` exactly.
- `lines.py`: same format as the films (`l(scene, say, cap, hold)`). Scenes: **0 = intro, 1..k = beats (k = 3–5),
  k+1 = recap.**
  - Intro, 2 lines: `"Lesson <n>. / <Title>."` then `"In this lesson: / <beat 1>, / <beat 2>, / ... ."`
  - Each beat: 3–6 lines; the first line names the idea. One idea per beat, with one concrete example with numbers.
  - Recap, 3–4 lines; the first starts "Recap."; the last ends "Now: the quiz, the exercises, the assignment, and the
    code problem." (caption: "Now: quiz, exercises, assignment and the code problem.")
  - Kokoro rules as before: `/` = short pause; spell numbers and symbols as words in `say` (`"O of n"`, `"sequel"`,
    `"I D"`), digits and code in `cap`. Captions ≤ ~110 characters (they wrap onto two lines at most).
- `scenes.js`: `import { lessonRun } from "../../common/lesson.js"` and your course kit
  `../../kits/<course>/kit.js` (it exports the film's helpers and `SC`, the 20 original concept scenes:
  `SC[n]` is lesson n's original scene). **Beat 1 = `SC[n]` reused as-is, with its 4 original narration lines copied
  verbatim from `films/<course>/lines.py` (scene n)**, so its animation stays in sync. Beats 2..k are new scenes you
  write (`{ group, update(u, lt, s) }`, pure functions of time, keyed to `lt(i)`), built with the kit's helpers and
  `common/lib.js`. Call `lessonRun({ course, n, title, color, takeaway, beats: [{ t, scene }] })`; `course` = the
  short course name (DSA, SQL, APIs, System design, Microservices, Production, AI engineering), `t` = beat title
  ≤ 24 characters, `takeaway` = one sentence ≤ 90 characters for the end card.
  If beat 1's original scene is weak for this lesson you may write your own instead, but say why in a comment.

## Layout rules (1920×1080)
- Code panel (`panel()` in the SQL kit, or `screenLabel(text, 110, 290, "panel ...")`): top-left, ~110–760 px wide.
  While a panel shows, keep 3D objects and labels right of x ≈ 800 px on screen.
- Top-left y < 230: the beat title types on there for the first ~7.5 s of each beat.
- Top-right corner: progress chip + `keyTag()` (one key fact per beat, ≤ 34 characters). Keep labels out of it.
- Bottom ~210 px: captions (centre) and the InterviewMax watermark (right). Nothing important there.
- First/last 0.5 s of each beat: the chapter card wipes across. Scene 0's first ~4.7 s: the title lockup.
- Pixel effects: 1–4 per lesson, only where they mean something (BRIEF_v2 lists the meanings).

## Workflow per lesson (inside `lessons/<id>/`)
1. Write `lines.py`, `scenes.js`; copy `look.js` and `film.html`. `python3 lines.py`.
2. Narrate: `../../common/heavy.sh ../../kvenv/bin/python ../../common/tts.py` (writes voice.wav + timeline.json).
   Check the total in timeline.json: 150–195 s. Too short → the coverage is thin; too long → tighten.
3. Whisper check: `../../common/heavy.sh ../../kvenv/bin/python ../../common/check.py`. Reword real garbles (number
   and spelling differences are fine), re-run 2–3.
4. Stills: `../../common/heavy.sh ../../common/stills.sh .` then LOOK at every `stills/sheet*.jpg`. Also render the
   exact moments that matter: `../../common/heavy.sh node ../../common/render.js . preview t1 t2 ...` (needs
   `FFMPEG` exported as in BRIEF_v2). Check: the animation shows what the narration says at that moment; nothing cut
   off; no label over another label, a panel, the key tag or the caption band; text readable in the course's look; no
   console errors (render.js prints `pageerror`).
5. Fix and repeat 4 until it is right. Then `rm -rf stills clips` (keep `voice.wav`, `timeline.json`, `lines.json`).
6. Mark it ready: `echo <id> >> ../READY.txt`. Do NOT run `lesson_build.sh`: a render queue picks ready lessons up.

Always go through `heavy.sh` for Kokoro, Whisper and Chrome: this is an 8 GB Mac shared by several agents and a render
queue. Never run two heavy steps at once yourself. If a lesson's video is already marked ready and you change it after,
append the id to `../READY.txt` again.

## Quality bar
Interview-grade, accurate, specific. Show the mechanism moving, never a slide of text. Numbers live on objects.
No invented statistics. Plain words. The learner who watches the video should be able to answer every quiz question
and start the code problem without having seen any other video.

## When you finish
Report per lesson: id, duration (s), beats, and anything you could not check. Say plainly if something is not right.
