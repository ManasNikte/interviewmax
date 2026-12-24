// One standalone lesson video: intro (scene 0) → beats (scenes 1..k, one idea each) → recap (scene k+1) with end card.
// A lesson folder (studio/lessons/<id>/) holds look.js, film.html (copy of common/film.html), lines.py and scenes.js;
// scenes.js imports its course kit and calls lessonRun(). Every frame stays a pure function of time.
import { THREE, C, S, V, ease, cell, at, pop, label, screenLabel, camKeys, run, BRAND, tint, colLerp } from "./lib.js";

const PRACTICE = ["Quiz", "Exercises", "Assignment", "Code"];

// Intro: one chip per beat rises as the intro narration runs (lines 1.. of scene 0 share the reveal), titles above them.
function introScene(beats, color) {
  const g = new THREE.Group(); const n = beats.length; const gap = Math.min(3.4, 15 / Math.max(1, n));
  const chips = beats.map((b, i) => { const c = cell(color, gap * 0.78, 0.5, 1.2, 0.45); at(c, (i - (n - 1) / 2) * gap, 0, 0); g.add(c); return c; });
  return { group: g, update(u, lt, s) {
    camKeys(u, [[0, V(0, 7.5, 11.5), V(0, 0.4, 0)], [s.dur, V(0, 7.0, 10.2), V(0, 0.4, 0), 3]], 0.6);
    const a = Math.max(lt(1), 4.8), b = Math.max(a + 1.5, s.dur - 1.8), dt = (b - a) / n;
    chips.forEach((c, i) => {
      const k = S(a + i * dt, a + i * dt + 0.5, u); pop(c, k); c.position.y = Math.sin(u * 1.2 + i) * 0.05;
      label(`${i + 1}  ${beats[i].t}`, c.position.clone().add(V(0, 0.75, 0.4)), "tag teal", S(a + i * dt + 0.1, a + i * dt + 0.6, u));
    });
  } };
}

// Recap: the same chips, each lighting up in turn across the recap narration; then the four practice steps.
function recapScene(beats, color) {
  const g = new THREE.Group(); const n = beats.length; const gap = Math.min(3.4, 15 / Math.max(1, n));
  const chips = beats.map((b, i) => { const c = cell(color, gap * 0.78, 0.5, 1.2, 0.45); at(c, (i - (n - 1) / 2) * gap, 0, 1.2); g.add(c); return c; });
  const steps = PRACTICE.map((p, j) => { const c = cell(C.amber, 2.6, 0.45, 1.0, 0.5); at(c, (j - 1.5) * 3.3, 0, -2.4); g.add(c); return c; });
  return { group: g, update(u, lt, s) {
    camKeys(u, [[0, V(0, 9.5, 11.5), V(0, 0, -0.4)], [s.dur, V(0, 9.0, 10.5), V(0, 0, -0.4), 3]], 0.5);
    const lastLine = s.le(s.nl - 1), a = 0.4, b = Math.max(a + 1, Math.min(lastLine, s.dur - 7) - 0.5), dt = (b - a) / n;
    chips.forEach((c, i) => {
      pop(c, S(0, 0.5, u)); const on = S(a + i * dt, a + i * dt + 0.4, u);
      tint(c, colLerp(C.dim, color, on)); c.position.y = on * 0.18;
      label(`✓ ${beats[i].t}`, c.position.clone().add(V(0, 0.75, 0.4)), on > 0.5 ? "tag teal" : "tag dim", S(0.2, 0.7, u));
    });
    const p0 = b + 0.2;
    steps.forEach((c, j) => { const k = S(p0 + j * 0.25, p0 + j * 0.25 + 0.4, u); pop(c, k); label(`${j + 1}  ${PRACTICE[j]}`, c.position.clone().add(V(0, 0.65, 0.3)), "tag amber", k); });
  } };
}

// beats: [{ t: "short title", scene: { group, update(u, lt, s) } }]; takeaway: one sentence for the end card.
export function lessonRun({ course, n, title, beats, takeaway = "", color = C.teal }) {
  const SC = [introScene(beats, color), ...beats.map((b) => b.scene), recapScene(beats, color)];
  const TITLES = [{ k: "", t: "" }, ...beats.map((b, i) => ({ k: `${course} · Lesson ${n}`, t: b.t, i: i + 1 })), { k: course, t: "Recap" }];
  run({ SC, TITLES, total: beats.length, openTitle: title, openSub: `${BRAND} · ${course} · Lesson ${n} of 20`,
    endTitle: title, endSub: takeaway, endFoot: `${BRAND} · ${course} · built by Manas Nikte` });
}
