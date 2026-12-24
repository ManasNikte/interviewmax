// Lesson video sql-03 · ORDER BY / LIMIT. Beat 1 reuses the film's ORDER BY scene; beats 2-5 cover ties and
// tie-breakers (pages that repeat a row), where NULLs sort, the cost of a top 3, and OFFSET versus keyset pages.
import { THREE, C, S, V, lerp, clamp, win, glow, cell, glassBox, setOpacity, at, tint, colLerp, label, screenLabel, keyTag, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, makeTable, reset, draw, panel, cpos, tintRow, DEFCAM, rowY, slide, RH, DEP } from "../../kits/sql/kit.js";

// 2 · Ties: salary alone lets Ben and Cara swap between runs, so a page repeats Cara and skips Ben
const B2 = (() => {
  const g = new THREE.Group();
  const T = makeTable([["id", 0.8], ["name", 1.3], ["salary", 1.2]], [[1, "Ada", 150], [2, "Ben", 120], [3, "Cara", 120], [5, "Eve", 90], [4, "Dee", 70]]);
  const X = 6.6; T.g.position.set(X, 6.3, 0); g.add(T.g);
  const A = [0, 2, 1, 3, 4], B = [0, 1, 2, 3, 4];
  return { group: g, update(u, lt) {
    DEFCAM(u, lt, 4.8);
    reset(T, u, 0.3, 0.07);
    const t = lt(1), wob = Math.sin(Math.PI * S(t + 1.4, t + 3.4, u)), p1 = t + 4.6, sw = t + 6.8, p2 = t + 7.6, fix = lt(2) + 1.0;
    const kB = Math.max(S(sw, sw + 0.8, u), 0);
    T.rows.forEach((r, i) => {
      const s = lerp(A[i], B[i], clamp(wob + kB));
      r.g.position.y = rowY(s); r.g.position.z = (i === 1 ? 1 : i === 2 ? -0.7 : 0) * Math.sin(Math.PI * clamp(wob + kB));
    });
    const tie = S(lt(0) + 1.4, lt(0) + 2.0, u);
    [1, 2].forEach((i) => tint(T.rows[i].cells[2], colLerp(C.blue, C.amber, tie)));
    const pg1 = win(p1, sw, u, 0.4), pg2 = win(p2, fix, u, 0.4), ok = S(fix + 0.4, fix + 1.0, u);
    T.rows.forEach((r, i) => {
      if (A[i] < 2 && pg1 > 0) tintRow(r, colLerp(C.blue, C.teal, pg1));
      if (B[i] >= 2 && B[i] < 4 && pg2 > 0) tintRow(r, colLerp(C.blue, C.violet, pg2));
      if (ok > 0) tintRow(r, colLerp(r.cells[0].material.color, C.teal, ok));
    });
    tintRow(T.rows[1], colLerp(T.rows[1].cells[0].material.color, C.red, S(t + 10.6, t + 11.2, u) * (1 - ok)));
    draw(T);
    const rx = X + T.W / 2 + 1.5;
    label("page 1", V(rx, 6.3 + rowY(0.5), 0.4), "tag teal", pg1);
    label("page 2", V(rx, 6.3 + rowY(2.5), 0.4), "tag violet", pg2);
    label("Cara again", V(rx + 0.2, 6.3 + rowY(2), 0.4), "small red", S(p2 + 1.6, p2 + 2.2, u) * (1 - S(fix - 0.4, fix, u)));
    label("Ben: never shown ✗", V(rx + 0.5, 6.3 + rowY(1), 0.4), "tag red", S(t + 10.6, t + 11.2, u) * (1 - ok));
    label("tie → name decides: Ben, Cara", V(rx + 1.3, 6.3 + rowY(1.5), 0.4), "tag teal", S(fix + 1.6, fix + 2.2, u));
    const q = u < p2 - 0.2 ? "SELECT id, name, salary FROM employees\nORDER BY salary DESC\nLIMIT 2 OFFSET 0;   -- page 1" : "SELECT id, name, salary FROM employees\nORDER BY salary DESC\nLIMIT 2 OFFSET 2;   -- page 2";
    panel(u < fix ? q : "SELECT id, name, salary FROM employees\nORDER BY salary DESC, name ASC, id\nLIMIT 2 OFFSET 2;", S(lt(1) - 0.2, lt(1) + 0.4, u), u < fix ? "" : "teal");
    keyTag("End every ORDER BY with a unique key", S(fix + 2.4, fix + 3.2, u), "teal");
  } };
})();

// 3 · Where NULLs sort: SQLite puts them first in ASC, PostgreSQL last; NULLS LAST makes it explicit
const B3 = (() => {
  const g = new THREE.Group();
  const T = makeTable([["name", 1.3], ["bonus", 1.2]], [["Ada", 20], ["Ben", null], ["Cy", 5], ["Dee", null], ["Eve", 10]]);
  const X = 6.6; T.g.position.set(X, 6.3, 0); g.add(T.g);
  const SQ = [4, 0, 2, 1, 3], PG = [2, 3, 0, 4, 1];
  return { group: g, update(u, lt) {
    DEFCAM(u, lt, 4.8);
    reset(T, u, 0.3, 0.07);
    const k1 = S(lt(0) + 4.4, lt(0) + 5.8, u), k2 = S(lt(1) + 0.6, lt(1) + 2.0, u);
    T.rows.forEach((r, i) => {
      const s = lerp(lerp(i, SQ[i], k1), PG[i], k2);
      r.g.position.y = rowY(s); r.g.position.z = Math.sin(Math.PI * k1) * (SQ[i] < i ? 1.2 : -0.8) + Math.sin(Math.PI * k2) * (PG[i] < SQ[i] ? 1.2 : -0.8);
      if (r.vals[1] === "NULL") tint(r.cells[0], colLerp(C.blue, C.amber, S(lt(0) + 1.4, lt(0) + 2.0, u)));
      else tintRow(r, colLerp(C.blue, C.teal, S(lt(1) + 4.6, lt(1) + 5.2, u)));
    });
    draw(T);
    const rx = X + T.W / 2 + 1.9;
    label("SQLite: NULLs first", V(rx, 6.3 + rowY(0.5), 0.4), "tag amber", S(lt(0) + 5.8, lt(0) + 6.4, u) * (1 - S(lt(1) + 0.4, lt(1) + 0.8, u)));
    label("PostgreSQL: NULLs last", V(rx + 0.2, 6.3 + rowY(3.5), 0.4), "tag violet", S(lt(1) + 2.0, lt(1) + 2.6, u) * (1 - S(lt(1) + 4.4, lt(1) + 4.8, u)));
    label("NULLS LAST: same everywhere", V(rx + 0.6, 6.3 + rowY(3.5), 0.4), "tag teal", S(lt(1) + 4.8, lt(1) + 5.4, u));
    panel(u < lt(1) + 4.4 ? "SELECT name, bonus\nFROM employees\nORDER BY bonus ASC;" : "SELECT name, bonus\nFROM employees\nORDER BY bonus ASC NULLS LAST;",
      S(lt(0) + 0.8, lt(0) + 1.4, u), u < lt(1) + 4.4 ? "" : "teal");
    keyTag("Say NULLS FIRST or NULLS LAST", S(lt(1) + 5.6, lt(1) + 6.4, u), "amber");
  } };
})();

// 4 · Top 3 without an index: every row is looked at, but only the best 3 are kept (a bounded heap)
const B4 = (() => {
  const g = new THREE.Group();
  const D = [["Dee", 70], ["Ben", 95], ["Gus", 60], ["Ada", 150], ["Eve", 90], ["Cy", 120], ["Finn", 80]];
  const T = makeTable([["name", 1.3], ["salary", 1.2]], D); const X = 5.4; T.g.position.set(X, 6.3, 0); g.add(T.g);
  const H = makeTable([["best 3", 1.5]], [[""], [""], [""]], { color: C.teal }); const XH = 10.0; H.g.position.set(XH, 6.3 + rowY(1), 0); g.add(H.g);
  // the kept set after each step, and what each step evicted
  const states = [], evicted = []; let cur = [];
  D.forEach(([, s]) => { const nx = [...cur, s].sort((a, b) => b - a); evicted.push(nx.length > 3 ? nx[3] : null); cur = nx.slice(0, 3); states.push(cur); });
  const fly = D.map(() => { const c = cell(C.amber, 1.2, RH - 0.1, DEP); g.add(c); return c; });
  const scan = glassBox(T.W + 0.3, RH, DEP + 0.5, C.amber, 0.16); g.add(scan);
  return { group: g, update(u, lt) {
    DEFCAM(u, lt, 5.2);
    reset(T, u, 0.3, 0.06); reset(H, u, lt(1) - 0.4, 0.1);
    const t0 = lt(1) + 1.0, dt = 1.05, step = Math.floor((u - t0 - 0.7) / dt);
    const st = step >= 0 ? states[Math.min(step, 6)] : [];
    H.rows.forEach((r, j) => { r.cells[0].userData.txt = st[j] !== undefined ? String(st[j]) : "–"; });
    T.rows.forEach((r, i) => {
      const ti = t0 + i * dt, k = S(ti, ti + 0.7, u), kept = states[i].includes(D[i][1]);
      tintRow(r, colLerp(C.blue, kept ? C.teal : C.red, S(ti + 0.6, ti + 0.9, u)));
      const src = cpos(T, r, 1), dst = cpos(H, H.rows[Math.max(0, states[i].indexOf(D[i][1]))], 0);
      const p = src.clone().lerp(kept ? dst : src.clone().add(V(1.6, -0.3, 0.6)), k); p.z += Math.sin(k * Math.PI) * 1.0;
      fly[i].position.copy(p); setOpacity(fly[i], (u > ti ? 1 : 0) * (1 - S(ti + 0.55, ti + 0.8, u)));
      if (u > ti && u < ti + 0.8) label(String(D[i][1]), p.clone().add(V(0, 0, DEP / 2 + 0.05)), "num s", 1);
    });
    const sc = clamp((u - t0) / dt, 0, 7);
    at(scan, X, 6.3 + rowY(sc - 0.5), 0.1); setOpacity(scan, win(t0 - 0.3, t0 + 7 * dt + 0.3, u, 0.3));
    draw(T); draw(H);
    label("looked at: " + clamp(step + 1, 0, 7) + " / 7", V(X, 6.3 + rowY(7) + 0.1, 0.4), "tag amber", S(t0, t0 + 0.4, u));
    label("O(n log 3), not O(n log n)", V(XH, 6.3 + rowY(4.6), 0.4), "tag teal", S(lt(2) + 4.0, lt(2) + 4.6, u));
    panel("SELECT name, salary * 12 AS annual\nFROM employees\nORDER BY annual DESC   -- alias OK\nLIMIT 3;", S(lt(0) + 0.8, lt(0) + 1.4, u));
    D.forEach((_, i) => { if (evicted[i] !== null && evicted[i] !== D[i][1]) fx("poof", V(XH, 6.3 + rowY(3), 0.4), u, t0 + i * dt + 0.6, { size: 1.0 }); });
    keyTag("Top N still reads every row", S(lt(1) + 1.6, lt(1) + 2.4, u), "amber");
  } };
})();

// 5 · Deep pages: OFFSET reads and throws away every skipped row; a keyset jumps through an index
const B5 = (() => {
  const g = new THREE.Group(); const NX = 10, NY = 5, SP = 0.62, X0 = 6.9, Y0 = 6.0;
  const blocks = []; for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const c = cell(C.blue, 0.5, 0.42, 0.5); at(c, X0 + (i - (NX - 1) / 2) * SP, Y0 - j * SP, 0); g.add(c); blocks.push(c);
  }
  const last = blocks[NX * NY - 1];
  return { group: g, update(u, lt) {
    DEFCAM(u, lt, 5.0);
    const ts = lt(0) + 4.2, te = ts + 3.2, kr = S(lt(1) - 0.4, lt(1) + 0.4, u), tz = lt(2) + 2.2;
    blocks.forEach((b, n) => {
      const k = S(ts + n * (te - ts) / 50, ts + n * (te - ts) / 50 + 0.2, u);
      const isLast = n === NX * NY - 1;
      tint(b, colLerp(colLerp(C.blue, isLast ? C.teal : C.red, k * (1 - kr)), isLast ? C.teal : C.blue, kr * S(tz + 0.4, tz + 0.8, u) * (isLast ? 1 : 0)));
      b.position.z = isLast ? 0.4 * Math.max(k * (1 - kr), S(tz + 0.4, tz + 0.8, u)) : -0.3 * k * (1 - kr);
      setOpacity(b, S(0.3 + n * 0.015, 0.8 + n * 0.015, u) * (isLast ? 1 : 1 - 0.55 * k * (1 - kr)));
    });
    label("1 block ≈ 2,000 rows", V(X0, Y0 + 0.75, 0), "small dim", S(lt(0) + 6.4, lt(0) + 7.0, u));
    label("100,000 rows read, then discarded", V(X0, Y0 - NY * SP - 0.1, 0.4), "tag red", S(te, te + 0.6, u) * (1 - kr));
    label("(90, 42) → straight to the page", V(X0, Y0 - NY * SP - 0.1, 0.4), "tag teal", S(tz + 0.6, tz + 1.2, u));
    label("page", last.position.clone().add(V(0, 0.55, 0.4)), "small teal", Math.max(S(te, te + 0.4, u) * (1 - kr), S(tz + 0.6, tz + 1.0, u)));
    panel("SELECT id, name, salary\nFROM employees\nORDER BY salary DESC, id DESC\nLIMIT 20 OFFSET 100000;", S(lt(0) + 0.8, lt(0) + 1.4, u) * (1 - kr), "red");
    panel("SELECT id, name, salary\nFROM employees\nWHERE (salary, id) < (90, 42)\nORDER BY salary DESC, id DESC\nLIMIT 20;", kr, "teal");
    screenLabel("CREATE INDEX ON employees (salary, id);", 110, 540, "code teal", S(lt(2) + 0.4, lt(2) + 1.0, u));
    fx("zap", [700, 420], u, tz, { to: last.position.clone(), size: 1.0 });
    fx("sparkle", last.position.clone().add(V(0, 0, 0.5)), u, tz + 0.6, { pal: "teal", size: 1.1 });
    keyTag(u < lt(1) ? "OFFSET is O(offset)" : "Keyset: no OFFSET, same speed", u < lt(1) ? S(te + 0.4, te + 1.2, u) : S(tz + 1.2, tz + 2.0, u), u < lt(1) ? "red" : "teal");
  } };
})();

lessonRun({
  course: "SQL", n: 3, title: "ORDER BY / LIMIT", color: C.teal,
  takeaway: "Sort with a unique tie-breaker, say where NULLs go, and page with a keyset.",
  beats: [
    { t: "Sort, then cut", scene: FILM[3] },
    { t: "Ties and tie-breakers", scene: B2 },
    { t: "Where NULLs sort", scene: B3 },
    { t: "What a top 3 costs", scene: B4 },
    { t: "Fast deep pages", scene: B5 },
  ],
});
