// Lesson video sql-09 · Constraints. Beat 1 reuses the film's constraints scene; beats 2-5 cover CHECK and NULL,
// UNIQUE with NULLs and composite UNIQUE (INSERT OR IGNORE), the check-then-insert race, and SQLite's key quirks.
import { THREE, C, S, V, lerp, clamp, win, glassBox, packet, setOpacity, at, tint, colLerp, label, screenLabel, keyTag, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, makeTable, reset, draw, panel, cpos, tintRow, DEFCAM, rowY, RH, DEP } from "../../kits/sql/kit.js";

// a one-row candidate table flying in from the right: lands at (xLand, slot) if ok, else stops at the gate and falls
function arrive(c, u, ta, o) {
  reset(c); c.head.a = 0; const r = c.rows[0];
  const k1 = S(ta, ta + 1.0, u), k2 = S(ta + 1.2, ta + 2.2, u);
  let x = lerp(o.x0, o.ok ? o.xLand : o.xGate, k1), y = o.y, a = S(ta - 0.3, ta, u);
  if (!o.ok) { x += 1.4 * k2; y -= 6 * k2 * k2; a *= 1 - S(ta + 1.6, ta + 2.2, u); }
  c.g.position.set(x, y, 0); r.g.position.set(0, 0, 0.1 + Math.sin(k1 * Math.PI) * 0.6); r.a = a;
  tintRow(r, colLerp(C.amber, o.ok ? (o.warn ? C.amber : C.teal) : C.red, S(ta + 0.8, ta + 1.1, u)));
  if (o.bad !== undefined && !o.ok) tint(r.cells[o.bad], colLerp(C.amber, C.red, S(ta + 0.7, ta + 0.9, u)));
  return { k1, k2, landed: k1 > 0.99 };
}
const COLS = [["employee_id", 1.6], ["skill", 1.2], ["level", 1.0]];

// 2 · CHECK and NULL: 7 fails, NULL slips through, NOT NULL closes the gap
const B2 = (() => {
  const g = new THREE.Group();
  const T = makeTable(COLS, [[2, "sql", 4], [2, "python", 5]]); const X = 6.6, Y = 6.3; T.g.position.set(X, Y, 0); g.add(T.g);
  const c7 = makeTable(COLS, [[3, "go", 7]], { color: C.amber }); g.add(c7.g);
  const cN = makeTable(COLS, [[3, "go", null]], { color: C.amber }); g.add(cN.g);
  const gx = X + T.W / 2 + 0.35; const gate = glassBox(0.2, 1.4, 1.6, C.teal, 0.3); at(gate, gx, Y + rowY(2), 0); g.add(gate);
  return { group: g, update(u, lt) {
    DEFCAM(u, lt, 5.2);
    reset(T, u, 0.3, 0.1);
    const xg = gx + 0.15 + T.W / 2, ta = lt(1) + 0.2, tn = lt(2) + 0.6, tx = lt(3) + 0.8;
    arrive(c7, u, ta, { x0: xg + 3.5, xGate: xg, y: Y + rowY(2), ok: false, bad: 2 });
    const a = arrive(cN, u, tn, { x0: xg + 3.5, xLand: X, y: Y + rowY(2), ok: true, warn: true });
    // NOT NULL: the NULL row is pushed back out through the gate and falls
    const kx = S(tx, tx + 1.0, u), kf = S(tx + 1.0, tx + 2.0, u);
    if (kx > 0) { cN.g.position.x = lerp(X, xg, kx) + 1.4 * kf; cN.g.position.y -= 6 * kf * kf; cN.rows[0].a *= 1 - S(tx + 1.4, tx + 2.0, u); tintRow(cN.rows[0], colLerp(C.amber, C.red, S(tx - 0.2, tx + 0.3, u))); }
    tint(gate, colLerp(C.teal, C.red, Math.max(win(ta + 0.9, ta + 1.8, u, 0.2), win(tx + 0.6, tx + 1.5, u, 0.2))));
    draw(T); draw(c7); draw(cN);
    const lx = V(X, Y + rowY(4), 0.4);
    label("7 BETWEEN 1 AND 5 → FALSE ✗", lx, "tag red", win(ta + 0.9, tn - 0.2, u, 0.4));
    label("NULL BETWEEN 1 AND 5 → NULL → let in", lx, "tag amber", win(tn + 1.2, tx, u, 0.4));
    label("NOT NULL → rejected ✓", lx, "tag teal", S(tx + 1.0, tx + 1.6, u));
    panel(u < tx - 0.4 ? "CREATE TABLE skills (\n  employee_id INTEGER,\n  skill TEXT,\n  level INTEGER\n    CHECK (level BETWEEN 1 AND 5)\n);"
      : "CREATE TABLE skills (\n  employee_id INTEGER,\n  skill TEXT,\n  level INTEGER NOT NULL\n    CHECK (level BETWEEN 1 AND 5)\n);", S(lt(0) + 0.8, lt(0) + 1.4, u), u < tx - 0.4 ? "" : "teal");
    fx("boom", V(gx, Y + rowY(2), 0.5), u, ta + 0.9, { size: 1.0, pal: "smoke" });
    keyTag("CHECK only fails on FALSE", S(tn + 2.4, tn + 3.2, u), "amber");
  } };
})();

// 3 · UNIQUE allows many NULLs; UNIQUE (employee_id, skill) guards the pair; INSERT OR IGNORE skips bad rows
const B3 = (() => {
  const g = new THREE.Group();
  const U = makeTable([["email UNIQUE", 2.2]], [["a@x.io"], [null], [null], [null]]); const X = 6.6, Y = 6.3; U.g.position.set(X, Y, 0); g.add(U.g);
  const K = makeTable(COLS, []); K.g.position.set(X, Y, 0); g.add(K.g);
  const R = [[2, "sql", 4], [2, "python", 5], [2, "sql", 3], [3, "sql", 3], [3, "go", 9], [4, null, 2]];
  const OK = [true, true, false, true, false, false], BAD = [0, 0, 1, 0, 2, 1], SLOT = [0, 1, -1, 2, -1, -1];
  const WHY = ["", "", "(2, sql) exists ✗", "", "level 9 ✗ CHECK", "skill NULL ✗"];
  const cand = R.map((d) => { const c = makeTable(COLS, [d], { color: C.amber }); g.add(c.g); return c; });
  const gate = glassBox(0.2, 3 * RH + 0.2, 1.6, C.teal, 0.3); g.add(gate);
  return { group: g, update(u, lt) {
    DEFCAM(u, lt, 5.2);
    const outU = S(lt(1) - 0.6, lt(1) - 0.1, u);
    reset(U, u, 0.3, 0.6);
    U.rows.forEach((r, i) => { if (i > 0) tintRow(r, C.teal); r.g.position.z = (1 - S(0.3 + i * 0.6, 0.8 + i * 0.6, u)) * 1.2; });
    draw(U, 1 - outU);
    label("NULL ≠ NULL → no clash", V(X, Y + rowY(4.4), 0.4), "tag teal", S(lt(0) + 4.4, lt(0) + 5.0, u) * (1 - outU));
    // composite UNIQUE: staging rows stream in through the gate
    reset(K, u, lt(1) - 0.2); draw(K, S(lt(1) - 0.2, lt(1) + 0.4, u));
    const gx = X + K.W / 2 + 0.35, xg = gx + 0.15 + K.W / 2, t0 = lt(1) + 3.6, dt = 1.7;
    at(gate, gx, Y + rowY(1), 0); setOpacity(gate, S(lt(1), lt(1) + 0.6, u));
    tint(gate, colLerp(C.teal, C.red, [2, 4, 5].reduce((m, n) => Math.max(m, win(t0 + n * dt + 0.9, t0 + n * dt + 1.7, u, 0.2)), 0)));
    cand.forEach((c, n) => {
      const ta = t0 + n * dt;
      if (u < ta - 0.3) { reset(c); c.head.a = 0; c.rows[0].a = 0; draw(c); return; }
      arrive(c, u, ta, { x0: xg + 3.5, xGate: xg, xLand: X, y: Y + rowY(OK[n] ? SLOT[n] : 1), ok: OK[n], bad: BAD[n] });
      draw(c);
      if (!OK[n]) label(WHY[n], V(xg, Y + rowY(1) + 0.85, 0.4), "small red", win(ta + 0.8, ta + 2.0, u, 0.2));
    });
    label("3 rows kept · 3 skipped, no errors", V(X, Y + rowY(4.4), 0.4), "tag teal", S(t0 + 6 * dt, t0 + 6 * dt + 0.6, u));
    panel(u < lt(1) - 0.3 ? "CREATE TABLE users (\n  email TEXT UNIQUE\n);" : "CREATE TABLE skills (\n  …,\n  UNIQUE (employee_id, skill)\n);\nINSERT OR IGNORE INTO skills (…)\n  SELECT … FROM staging_skills;",
      S(lt(0) + 0.8, lt(0) + 1.4, u), u < lt(1) - 0.3 ? "" : "teal");
    keyTag(u < lt(1) ? "UNIQUE allows many NULLs" : "UNIQUE (a, b) guards the pair", u < lt(1) ? S(lt(0) + 5.0, lt(0) + 5.8, u) * (1 - outU) : S(t0 + 2 * dt + 1.2, t0 + 2 * dt + 2.0, u), "teal");
  } };
})();

// 4 · The signup race: both requests pass the app's check and insert; a UNIQUE constraint rejects the second
const B4 = (() => {
  const g = new THREE.Group();
  const T = makeTable([["email", 2.0]], [["a@x.io"], ["a@x.io"]]); const XT = 10.8, Y = 6.0; T.g.position.set(XT, Y, 0); g.add(T.g);
  const chk = glassBox(1.6, 3.0, 1.2, C.violet, 0.12); at(chk, 7.6, 4.3, 0); g.add(chk);
  const pa = packet(C.amber, 0.5), pb = packet(C.violet, 0.5); g.add(pa, pb);
  return { group: g, update(u, lt) {
    DEFCAM(u, lt, 5.6);
    reset(T, u, 0.3, 0.1);
    const ph2 = S(lt(2) - 0.4, lt(2) + 0.2, u) > 0.5, tc = lt(0) + 2.4, ti = lt(1) + 0.3, t2 = lt(2) + 0.6;
    const lane = [5.0, 3.6], P = [pa, pb];
    const sinkA = win(lt(2) - 0.6, lt(2) + 0.3, u, 0.4);
    P.forEach((p, n) => {
      let x, y = lane[n], a = 1;
      if (!ph2) {
        const k1 = S(tc + n * 0.25, tc + n * 0.25 + 1.0, u), k2 = S(ti + n * 0.3, ti + n * 0.3 + 1.0, u);
        x = lerp(lerp(4.6, 7.6, k1), XT - 1.4, k2); y = lerp(lane[n], Y + rowY(n), k2); a = 1 - S(ti + n * 0.3 + 0.9, ti + n * 0.3 + 1.1, u);
      } else {
        const k = S(t2 + n * 0.5, t2 + n * 0.5 + 1.2, u), kb = n === 1 ? S(t2 + 1.8, t2 + 2.6, u) : 0;
        x = lerp(4.6, XT - 1.4, k) - 2.0 * kb; y = lerp(lane[n], Y + rowY(0), k) - 3 * kb * kb; a = n === 0 ? 1 - S(t2 + 1.1, t2 + 1.3, u) : 1 - S(t2 + 2.2, t2 + 2.6, u);
        if (n === 1) tint(p, colLerp(C.violet, C.red, S(t2 + 1.4, t2 + 1.7, u)));
      }
      if (!ph2 || n === 0) tint(p, n ? C.violet : C.amber);
      at(p, x, y, 0.3); setOpacity(p, a * S(0.4, 0.9, u) * (1 - sinkA));
      label(n ? "B" : "A", V(x, y + 0.45, 0.3), "small " + (n ? "violet" : "amber"), a * S(0.4, 0.9, u) * (1 - sinkA));
    });
    setOpacity(chk, S(0.5, 1.0, u) * (1 - S(lt(2) - 0.6, lt(2), u)));
    T.rows.forEach((r, i) => {
      if (!ph2) { r.a = S(ti + i * 0.3 + 0.9, ti + i * 0.3 + 1.1, u); tintRow(r, colLerp(C.blue, C.red, S(lt(1) + 2.6, lt(1) + 3.2, u))); }
      else { r.a = i === 0 ? S(t2 + 1.1, t2 + 1.3, u) : 0; tintRow(r, C.teal); }
    });
    draw(T);
    label("exists? no", V(7.6, 5.0 + 0.6, 0.6), "small amber", win(tc + 1.0, ti + 0.4, u, 0.3));
    label("exists? no", V(7.6, 3.6 + 0.6, 0.6), "small violet", win(tc + 1.3, ti + 0.6, u, 0.3));
    label("duplicate ✗", V(XT, Y + rowY(2.4), 0.4), "tag red", S(lt(1) + 2.8, lt(1) + 3.4, u) * (1 - S(lt(2) - 0.6, lt(2) - 0.1, u)));
    label("UNIQUE: 2nd INSERT fails ✓", V(XT, Y + rowY(2.4), 0.4), "tag teal", S(t2 + 2.0, t2 + 2.6, u));
    label("cost: one index", V(XT, Y + rowY(3.4), 0.4), "small dim", S(lt(2) + 5.4, lt(2) + 6.0, u));
    label("UNIQUE", cpos(T, T.head, 0).add(V(0, 0.65, 0)), "small teal", S(t2 - 0.4, t2, u));
    panel(u < lt(2) ? "-- app code, two requests at once\nif not exists(email):\n    INSERT INTO users …" : "CREATE TABLE users (\n  email TEXT NOT NULL UNIQUE\n);",
      S(lt(0) + 0.8, lt(0) + 1.4, u), u < lt(2) ? "red" : "teal");
    fx("boom", V(XT - 1.4, Y + rowY(0), 0.4), u, t2 + 1.5, { size: 1.0, pal: "smoke" });
    keyTag("Check-then-insert races · UNIQUE doesn't", S(t2 + 2.4, t2 + 3.2, u), "teal");
  } };
})();

// 5 · Keys in SQLite: a non-INTEGER PRIMARY KEY can hold NULL; foreign keys need the pragma
const B5 = (() => {
  const g = new THREE.Group();
  const K = makeTable([["code TEXT PRIMARY KEY", 3.0]], [["E1"], ["E2"]]); const X = 6.8, Y = 6.3; K.g.position.set(X, Y, 0); g.add(K.g);
  const cN = makeTable([["code TEXT PRIMARY KEY", 3.0]], [[null]], { color: C.amber }); g.add(cN.g);
  const E = makeTable([["name", 1.3], ["dept_id", 1.25]], [["Ada", 1], ["Ben", 1]]); E.g.position.set(X, Y, 0); g.add(E.g);
  const cZ = makeTable([["name", 1.3], ["dept_id", 1.25]], [["Zed", 9]], { color: C.amber }); g.add(cZ.g);
  return { group: g, update(u, lt) {
    DEFCAM(u, lt, 5.2);
    const outA = S(lt(1) - 0.6, lt(1) - 0.1, u);
    reset(K, u, 0.3, 0.1);
    const tn = lt(0) + 3.0, tx = lt(0) + 7.6;
    arrive(cN, u, tn, { x0: X + 6, xLand: X, y: Y + rowY(2), ok: true, warn: true });
    const kx = S(tx, tx + 1.0, u), kf = S(tx + 1.0, tx + 2.0, u);
    if (kx > 0) { cN.g.position.x = lerp(X, X + 3.4, kx) + 1.4 * kf; cN.g.position.y -= 6 * kf * kf; cN.rows[0].a *= 1 - S(tx + 1.4, tx + 2.0, u); tintRow(cN.rows[0], C.red); }
    draw(K, 1 - outA); draw(cN, 1 - outA);
    label("NULL key accepted ✗", V(X, Y + rowY(3.6), 0.4), "tag amber", win(tn + 1.2, tx, u, 0.3) * (1 - outA));
    label("+ NOT NULL → rejected ✓", V(X, Y + rowY(3.6), 0.4), "tag teal", S(tx + 0.6, tx + 1.2, u) * (1 - outA));
    // foreign key: pragma off lets dept 9 in; pragma on rejects it
    const inB = S(lt(1) - 0.2, lt(1) + 0.4, u), t1 = lt(1) + 2.6, on = lt(1) + 6.0;
    reset(E, u, lt(1) - 0.2, 0.1);
    const run2 = u > on;
    arrive(cZ, u, run2 ? on + 0.4 : t1, { x0: X + 6, xLand: X, xGate: X + 2.9, y: Y + rowY(2), ok: !run2, warn: true, bad: 1 });
    if (!run2) cZ.rows[0].a *= 1 - S(on - 0.5, on, u);
    draw(E, inB); draw(cZ, inB);
    label("pragma off: dept 9 let in ✗", V(X, Y + rowY(3.6), 0.4), "tag amber", win(t1 + 1.2, on, u, 0.3) * inB);
    label("pragma on: rejected ✓", V(X, Y + rowY(3.6), 0.4), "tag teal", S(on + 1.4, on + 2.0, u));
    panel(u < lt(1) - 0.3 ? (u < tx - 0.4 ? "CREATE TABLE codes (\n  code TEXT PRIMARY KEY\n);" : "CREATE TABLE codes (\n  code TEXT NOT NULL PRIMARY KEY\n);")
      : (u < on ? "dept_id INTEGER\n  REFERENCES departments(id)\n-- departments: 1, 2, 3" : "PRAGMA foreign_keys = ON;\n-- per connection"),
      S(lt(0) + 0.8, lt(0) + 1.4, u), u < lt(1) - 0.3 ? (u < tx - 0.4 ? "" : "teal") : (u < on ? "amber" : "teal"));
    keyTag(u < lt(1) ? "Only INTEGER PRIMARY KEY is NOT NULL" : "FOREIGN KEY needs the pragma", u < lt(1) ? S(tx + 1.0, tx + 1.8, u) * (1 - outA) : S(on + 1.8, on + 2.6, u), "amber");
  } };
})();

lessonRun({
  course: "SQL", n: 9, title: "Constraints", color: C.teal,
  takeaway: "Pair CHECK with NOT NULL, guard pairs with UNIQUE, and let the database win the race.",
  beats: [
    { t: "Rules at the door", scene: FILM[9] },
    { t: "CHECK and NULL", scene: B2 },
    { t: "UNIQUE and pairs", scene: B3 },
    { t: "The signup race", scene: B4 },
    { t: "Keys in SQLite", scene: B5 },
  ],
});
