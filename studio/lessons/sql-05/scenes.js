// Lesson video sql-05 · INSERT. Beat 1 reuses the film's INSERT scene; beats 2-4 cover looking ids up with a scalar
// subquery (plus auto ids, RETURNING and the JOIN check), batching rows, INSERT … SELECT, and idempotent upserts.
import { THREE, C, S, V, lerp, clamp, win, rod, cell, dbCyl, glassBox, setOpacity, at, tint, colLerp, label, screenLabel, keyTag, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, makeTable, emp, reset, draw, panel, cpos, tintRow, DEFCAM, rowY, slide, EMP, DEPT, RH, DEP } from "../../kits/sql/kit.js";

// 2 · Look ids up: a subquery finds Legal's id; the id column fills itself; RETURNING; the JOIN check
const B2 = (() => {
  const g = new THREE.Group();
  const E = makeTable([["id", 0.8], ["name", 1.3], ["dept_id", 1.25]], [[6, "Finn", 3], [7, "Gus", 3], [8, "Kai", 4]]);
  const XE = 5.7; E.g.position.set(XE, 6.3, 0); g.add(E.g);
  const D = makeTable([["id", 0.8], ["name", 1.3]], DEPT, { color: C.violet, head: C.pink }); const XD = 10.2; D.g.position.set(XD, 6.3, 0); g.add(D.g);
  const four = cell(C.teal, 1.2, RH - 0.1, DEP); g.add(four);
  const link = rod(C.teal, 0.04, 0.9); g.add(link);
  return { group: g, update(u, lt) {
    DEFCAM(u, lt, 5.0);
    reset(E, u, 0.3, 0.08); reset(D, u, 0.6, 0.08);
    const kai = E.rows[2], ti = lt(0) + 2.4, ki = S(ti, ti + 1.2, u), land = S(lt(2) + 3.6, lt(2) + 4.6, u);
    kai.g.position.set(0, lerp(rowY(4.2), rowY(2), land) - (1 - ki) * 0.8, lerp(1.2, 0, land)); kai.a = ki;
    tintRow(kai, colLerp(C.amber, C.teal, land));
    // the subquery scans departments by name and returns 4
    const ts = lt(1) + 2.6;
    D.rows.forEach((r, i) => { const k = win(ts + i * 0.5, ts + i * 0.5 + 0.5, u, 0.15); tintRow(r, colLerp(colLerp(C.violet, C.amber, k), C.teal, i === 3 ? S(ts + 1.6, ts + 2.0, u) : 0)); });
    const kf = S(ts + 2.6, ts + 3.8, u), src = cpos(D, D.rows[3], 0), dst = cpos(E, kai, 2);
    const p = src.clone().lerp(dst, kf); p.z += Math.sin(kf * Math.PI) * 1.4; four.position.copy(p);
    setOpacity(four, S(ts + 2.4, ts + 2.6, u) * (1 - S(ts + 3.7, ts + 3.9, u)));
    if (kf > 0 && kf < 0.98) label("4", p.clone().add(V(0, 0, DEP / 2 + 0.05)), "num s", 1);
    kai.cells[2].userData.txt = kf >= 0.98 ? "4" : "?";
    // the id: the engine assigns the next number
    const kid = S(lt(2) + 2.6, lt(2) + 3.4, u), c0 = kai.cells[0];
    c0.rotation.x = kid * Math.PI * 2; c0.userData.txt = kid > 0.5 ? "8" : "–";
    draw(E); draw(D);
    label("Legal → 4", cpos(D, D.rows[3], 1).add(V(0, -0.75, 0.4)), "tag teal", S(ts + 2.0, ts + 2.6, u) * (1 - S(lt(3), lt(3) + 0.5, u)));
    label("next id: 8", cpos(E, kai, 0).add(V(0, -0.75, 0.4)), "tag teal", S(lt(2) + 3.2, lt(2) + 3.8, u) * (1 - S(lt(2) + 6.6, lt(2) + 7.0, u)));
    label("RETURNING → 8", cpos(E, kai, 0).add(V(0, -0.75, 0.4)), "code teal", S(lt(2) + 7.0, lt(2) + 7.6, u) * (1 - S(lt(3), lt(3) + 0.5, u)));
    // the JOIN check: Kai's dept_id meets Legal's id
    const kl = S(lt(3) + 1.6, lt(3) + 2.6, u), a = cpos(E, kai, 2).add(V(0.66, 0, 0)), b = cpos(D, D.rows[3], 0).add(V(-0.44, 0, 0));
    link.userData.set(a, a.clone().lerp(b, kl)); setOpacity(link, kl > 0.01 ? 1 : 0);
    label("Kai · Legal ✓", V((XE + XD) / 2 + 0.6, 6.3 + rowY(4.2), 0.4), "tag teal", S(lt(3) + 2.6, lt(3) + 3.2, u));
    const q1 = "INSERT INTO employees (name, dept_id)\nVALUES ('Kai',\n  (SELECT id FROM departments\n   WHERE name = 'Legal'))\nRETURNING id;";
    const q2 = "SELECT e.name, e.salary\nFROM employees e\nJOIN departments d\n  ON d.id = e.dept_id\nWHERE d.name = 'Legal';";
    panel(u < lt(3) ? q1 : q2, S(lt(0) + 0.8, lt(0) + 1.4, u), u < lt(3) ? "" : "teal");
    fx("sparkle", V((XE + XD) / 2 + 0.6, 6.3 + rowY(2), 0.6), u, lt(3) + 2.5, { pal: "teal", size: 1.2 });
    keyTag("Look ids up · never hard-code", S(ts + 2.6, ts + 3.4, u), "teal");
  } };
})();

// 3 · Many rows at once: one flush per INSERT versus one flush per batch; INSERT … SELECT copies query results
const B3 = (() => {
  const g = new THREE.Group();
  const disk = dbCyl(C.violet, 1.0, 1.8); at(disk, 10.6, 2.6, 0); g.add(disk);
  const N = 5, slabs = []; for (let i = 0; i < N; i++) { const c = cell(C.blue, 1.6, 0.42, 0.6); g.add(c); slabs.push(c); }
  const crate = glassBox(2.0, N * 0.52 + 0.2, 1.0, C.teal, 0.12); g.add(crate);
  const T = emp("id", "name", "dept_id"); const XT = 5.4; T.g.position.set(XT, 6.3, 0); g.add(T.g);
  const A = makeTable([["id", 0.8], ["name", 1.3]], EMP.slice(0, 3).map((e) => [e[0], e[1]]), { color: C.teal }); const XA = 10.0; A.g.position.set(XA, 6.3, 0); g.add(A.g);
  const home = (i) => V(6.0, 5.9 - i * 0.52, 0), DSK = V(10.6, 4.9, 0);
  return { group: g, update(u, lt) {
    DEFCAM(u, lt, 5.0);
    const outA = S(lt(2) - 0.6, lt(2), u);
    const t1 = lt(0) + 2.4, dt = 1.0, tb = lt(1) + 0.8, tf = lt(1) + 6.2;
    let flash = 0;
    slabs.forEach((c, i) => {
      // run 1: one at a time; run 2 (after lt(1)): reset, gather into the crate, fly together
      const k1 = S(t1 + i * dt, t1 + i * dt + 0.7, u), r2 = S(tb - 0.4, tb, u), kg = S(tf, tf + 1.0, u);
      const p1 = home(i).lerp(DSK, k1); p1.y += Math.sin(k1 * Math.PI) * 0.8;
      const p2 = home(i).add(V(lerp(0, 4.6, kg), Math.sin(kg * Math.PI) * 0.8 - kg * 1.0, 0));
      c.position.copy(r2 > 0.5 ? p2 : p1);
      setOpacity(c, S(0.4 + i * 0.1, 0.9 + i * 0.1, u) * (r2 > 0.5 ? 1 - S(tf + 0.8, tf + 1.0, u) : 1 - S(t1 + i * dt + 0.6, t1 + i * dt + 0.75, u) * (1 - r2)) * (1 - outA));
      flash = Math.max(flash, win(t1 + i * dt + 0.6, t1 + i * dt + 1.0, u, 0.15));
      tint(c, r2 > 0.5 ? C.teal : C.blue);
    });
    const kg = S(tf, tf + 1.0, u);
    at(crate, 6.0 + lerp(0, 4.6, kg), 5.9 - 2 * 0.52 + Math.sin(kg * Math.PI) * 0.8 - kg * 1.0, 0); setOpacity(crate, S(tb, tb + 0.6, u) * (1 - S(tf + 0.8, tf + 1.0, u)) * (1 - outA));
    flash = Math.max(flash, win(tf + 0.9, tf + 1.4, u, 0.15));
    tint(disk, colLerp(C.violet, C.amber, flash)); setOpacity(disk, S(0.2, 0.8, u) * (1 - outA));
    const n1 = clamp(Math.floor((u - t1 - 0.6) / dt) + 1, 0, N);
    label(`${n1} rows · ${n1} flushes`, V(10.6, 1.9, 0.6), "tag red", S(t1 + 0.6, t1 + 1.0, u) * (1 - S(tb - 0.4, tb, u)));
    label("5 rows · 1 flush", V(10.6, 1.9, 0.6), "tag teal", S(tf + 1.0, tf + 1.5, u) * (1 - outA));
    label("disk", V(10.6, 4.9 + 0.5, 0.6), "small dim", S(0.8, 1.4, u) * (1 - outA));
    panel("INSERT INTO t (id) VALUES (1);\nINSERT INTO t (id) VALUES (2);\nINSERT INTO t (id) VALUES (3);\n…", S(lt(0) + 0.8, lt(0) + 1.4, u) * (1 - S(lt(1) - 0.2, lt(1) + 0.2, u)), "red");
    panel("BEGIN;\n  INSERT …; INSERT …; INSERT …;\nCOMMIT;\n-- or one statement:\nINSERT INTO t (id) VALUES (1), (2), (3);", S(lt(1), lt(1) + 0.4, u) * (1 - outA), "teal");
    // INSERT … SELECT: the engineers copy into alumni
    reset(T, u, lt(2) - 0.2, 0.05); reset(A, u, lt(2) + 0.4, 0.05);
    const tc = lt(2) + 3.0;
    A.rows.forEach((r, i) => {
      const k = S(tc + i * 0.4, tc + i * 0.4 + 1.0, u);
      r.a = S(tc + i * 0.4, tc + i * 0.4 + 0.1, u);
      r.g.position.set(lerp(XT - XA - 0.5, 0, k), rowY(i), Math.sin(k * Math.PI) * 1.4);
      tintRow(T.rows[i], colLerp(C.blue, C.teal, S(tc - 1.2, tc - 0.6, u)));
    });
    draw(T, outA); draw(A, outA);
    label("alumni", V(XA, 6.3 + rowY(3) - 0.1, 0.4), "tag teal", S(lt(2) + 0.6, lt(2) + 1.2, u) * (1 - S(tc + 1.6, tc + 2.0, u)));
    label("3 rows, 1 statement", V(XA, 6.3 + rowY(3) - 0.1, 0.4), "tag teal", S(tc + 2.0, tc + 2.6, u));
    panel("INSERT INTO alumni (id, name)\nSELECT id, name\nFROM employees\nWHERE dept_id = 1;", S(lt(2) + 0.2, lt(2) + 0.6, u), "teal");
    keyTag("One transaction · one flush", S(tf + 1.4, tf + 2.2, u) * (1 - outA), "teal");
  } };
})();

// 4 · Safe to run twice: UNIQUE email; a plain INSERT fails, DO NOTHING skips, DO UPDATE changes the row
const B4 = (() => {
  const g = new THREE.Group();
  const U = makeTable([["email", 2.0], ["name", 1.2]], [["a@x.io", "Al"], ["b@x.io", "Bo"]]); const X = 7.0; U.g.position.set(X, 6.0, 0); g.add(U.g);
  const N = makeTable([["email", 2.0], ["name", 1.2]], [["a@x.io", "Ann"]], { color: C.amber }); g.add(N.g);
  return { group: g, update(u, lt) {
    DEFCAM(u, lt, 5.0);
    reset(U, u, 0.3, 0.1); reset(N); N.head.a = 0;
    tint(U.rows[0].cells[0], colLerp(C.blue, C.amber, S(lt(0) + 3.0, lt(0) + 3.6, u)));
    // four attempts: plain (bounces), DO NOTHING (fades), DO UPDATE (merges), rerun (fades)
    const TA = [lt(1) + 0.4, lt(1) + 4.2, lt(2) + 0.8, lt(3) + 0.6];
    let x = 20, a = 0, col = C.amber;
    TA.forEach((ta, n) => {
      const k = S(ta, ta + 1.1, u), back = S(ta + 1.2, ta + 2.0, u);
      if (u < ta - 0.3 || u > ta + 2.6) return;
      a = S(ta - 0.3, ta, u) * (1 - S(ta + 2.0, ta + 2.6, u)); x = lerp(X + 6.5, X + 3.4, k);
      if (n === 0) { x += 1.8 * back; col = colLerp(C.amber, C.red, S(ta + 1.0, ta + 1.2, u)); }
      else { col = colLerp(C.amber, n === 2 ? C.teal : C.grey, S(ta + 1.0, ta + 1.4, u)); a *= 1 - 0.7 * back; }
    });
    N.g.position.set(x, 6.0, 0.2); N.rows[0].g.position.set(0, rowY(0), 0.4);
    N.rows[0].a = a; tintRow(N.rows[0], col);
    const upd = S(TA[2] + 1.1, TA[2] + 1.7, u), nm = U.rows[0].cells[1];
    nm.rotation.x = upd * Math.PI * 2; if (upd > 0.5) { nm.userData.txt = "Ann"; tint(nm, C.teal); }
    draw(U); draw(N);
    label("UNIQUE", cpos(U, U.head, 0).add(V(0, 0.65, 0)), "small amber", S(lt(0) + 3.0, lt(0) + 3.6, u));
    const lx = V(X, 6.0 + rowY(2.6), 0.4);
    label("conflict → error", lx, "tag red", win(TA[0] + 1.1, TA[1] - 0.2, u, 0.3));
    label("skipped · no error", lx, "tag dim", win(TA[1] + 1.2, lt(2) + 0.2, u, 0.3));
    label("existing row updated", lx, "tag teal", win(TA[2] + 1.6, lt(3) + 0.2, u, 0.3));
    label("2nd run: 0 rows changed", lx, "tag teal", S(TA[3] + 1.4, TA[3] + 2.0, u));
    const base = "INSERT INTO users (email, name)\nVALUES ('a@x.io', 'Ann')";
    const ph = u < lt(1) ? 0 : u < TA[1] - 0.4 ? 1 : u < lt(2) ? 2 : 3;
    panel(["CREATE TABLE users (\n  email TEXT UNIQUE,\n  name  TEXT\n);", base + ";", base + "\nON CONFLICT (email) DO NOTHING;", base + "\nON CONFLICT (email)\nDO UPDATE SET name = excluded.name;"][ph],
      S(lt(0) + 0.8, lt(0) + 1.4, u), ["", "red", "teal", "teal"][ph]);
    screenLabel("SQLite:  INSERT OR IGNORE INTO users …", 110, 560, "code amber", S(lt(2) + 4.0, lt(2) + 4.6, u));
    fx("boom", V(X + 2.4, 6.0 + rowY(0), 0.6), u, TA[0] + 1.0, { size: 1.0, pal: "smoke" });
    keyTag("ON CONFLICT → safe to rerun", S(TA[3] + 1.6, TA[3] + 2.4, u), "teal");
  } };
})();

lessonRun({
  course: "SQL", n: 5, title: "INSERT", color: C.teal,
  takeaway: "Name the columns, look ids up, batch your rows, and make reruns safe with ON CONFLICT.",
  beats: [
    { t: "Add a row", scene: FILM[5] },
    { t: "Look ids up", scene: B2 },
    { t: "Many rows at once", scene: B3 },
    { t: "Safe to run twice", scene: B4 },
  ],
});
