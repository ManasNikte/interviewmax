// Lesson video sql-20 · Indexes and transactions. Beat 1 reuses the film's index + transaction scene; beats 2-5 cover
// the leftmost-prefix rule on a composite index, reading EXPLAIN QUERY PLAN (expression trap, covering index, write
// cost), atomicity + ACID on a transfer, and concurrency (one writer, WAL, isolation levels).
// Every frame is a pure function of (u, lt).
import { THREE, C, S, V, lerp, clamp, colLerp, label, screenLabel, keyTag, fx, tint, glassBox, setOpacity, packet, dbCyl, pop, at as place } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, makeTable, reset, draw, panel, tintRow, DEFCAM, rowY, RH, DEP } from "../../kits/sql/kit.js";

const at = (lt, s, i, x) => lt(i) + x * (s.le(i) - lt(i));
const DC = [C.teal, C.violet, C.amber];

// 2 · Leftmost prefix: (dept_id, salary) is sorted by dept_id first
const B2 = (() => {
  const g = new THREE.Group();
  const IX = [[1, 95], [1, 120], [1, 150], [2, 70], [2, 90], [3, 60], [3, 80]];
  const I = makeTable([["dept_id", 1.25], ["salary", 1.2]], IX, { color: C.violet, head: C.pink }); I.g.position.set(7.4, 6.8, 0); g.add(I.g);
  const scan = glassBox(I.W + 0.3, RH, DEP + 0.5, C.red, 0.16); g.add(scan);
  return { group: g, update(u, lt, s) {
    DEFCAM(u, lt, 6.6);
    reset(I, u, lt(1) + 0.2, 0.1);
    const grp = S(at(lt, s, 1, 0.4), at(lt, s, 1, 0.55), u) * (1 - S(lt(2), lt(2) + 0.4, u));
    const q1 = S(at(lt, s, 2, 0.4), at(lt, s, 2, 0.5), u) * (1 - S(lt(3), lt(3) + 0.4, u));
    const t3 = at(lt, s, 3, 0.2), sc = clamp((u - t3) / 0.4, 0, 6.99), on3 = S(t3, t3 + 0.3, u) * (1 - S(lt(4), lt(4) + 0.4, u));
    const q4 = S(at(lt, s, 4, 0.15), at(lt, s, 4, 0.25), u);
    I.rows.forEach((r, i) => {
      let c = colLerp(C.violet, DC[IX[i][0] - 1], grp);
      if (i === 1 || i === 2) c = colLerp(c, C.teal, q1);
      if (IX[i][1] > 75) c = colLerp(c, C.amber, on3 * S(t3 + i * 0.4, t3 + i * 0.4 + 0.2, u));
      if (IX[i][0] === 2) c = colLerp(c, C.teal, q4);
      tintRow(r, c);
    });
    place(scan, 7.4, 6.8 + rowY(sc), 0.1); setOpacity(scan, on3 * (u > t3 ? 1 : 0) * (1 - S(t3 + 2.9, t3 + 3.2, u)));
    draw(I);
    panel("CREATE INDEX idx_dept_salary\n  ON employees(dept_id, salary);", S(lt(1) - 0.4, lt(1) + 0.2, u) * (1 - S(lt(2) - 0.3, lt(2), u)), "violet");
    panel("WHERE dept_id = 1\n  AND salary > 100", S(lt(2) - 0.2, lt(2) + 0.3, u) * (1 - S(lt(3) - 0.3, lt(3), u)), "teal");
    panel("WHERE salary > 75", S(lt(3) - 0.2, lt(3) + 0.3, u) * (1 - S(lt(4) - 0.3, lt(4), u)), "red");
    panel("WHERE dept_id = 2\nORDER BY salary", S(lt(4) - 0.2, lt(4) + 0.3, u), "teal");
    label("sorted by dept_id, then salary", V(10.9, 6.8 + rowY(1), 0.4), "tag violet", grp);
    label("one sorted stretch: seek ✓", V(10.6, 6.8 + rowY(1.5), 0.4), "tag teal", q1);
    label("scattered: scan ✗", V(10.4, 6.8 + rowY(3.5), 0.4), "tag red", S(t3 + 2.8, t3 + 3.2, u) * on3);
    label("already in salary order ✓", V(10.6, 6.8 + rowY(3.5), 0.4), "tag teal", S(at(lt, s, 4, 0.6), at(lt, s, 4, 0.7), u));
    fx("zap", V(4.6, 6.8 + rowY(1.5), 0.4), u, at(lt, s, 2, 0.4), { to: V(6.0, 6.8 + rowY(1.5), 0.4), pal: "teal" });
    keyTag("Leftmost columns first", S(at(lt, s, 3, 0.85), at(lt, s, 3, 0.85) + 0.8, u), "amber");
  } };
})();

// 3 · Reading the query plan: SEARCH vs SCAN, the expression trap, covering indexes, write cost
const B3 = (() => {
  const g = new THREE.Group();
  const EMPS = [[1, "Ada", 1, 150], [2, "Ben", 1, 95], [3, "Cy", 1, 120], [4, "Dee", 2, 70], [5, "Eve", 2, 90], [6, "Finn", 3, 80], [7, "Gus", 3, 60]];
  const T = makeTable([["id", 0.8], ["name", 1.3], ["dept_id", 1.25], ["salary", 1.2]], EMPS); T.g.position.set(9.8, 6.8, 0); g.add(T.g);
  const I = makeTable([["dept_id", 1.25], ["salary", 1.2]], [[1, 95], [1, 120], [1, 150], [2, 70], [2, 90], [3, 60], [3, 80]], { color: C.violet, head: C.pink });
  I.g.position.set(5.9, 6.8, 0); g.add(I.g);
  const NEW = makeTable([["id", 0.8], ["name", 1.3], ["dept_id", 1.25], ["salary", 1.2]], [[8, "Hal", 3, 85]], { color: C.amber }); NEW.g.position.set(9.8, 6.8 + rowY(6) , 0); g.add(NEW.g);
  const scan = glassBox(T.W + 0.3, RH, DEP + 0.5, C.red, 0.16); g.add(scan);
  return { group: g, update(u, lt, s) {
    DEFCAM(u, lt, 7.4);
    reset(T, u, 0.6, 0.06); reset(I, u, 0.9, 0.06); reset(NEW, u, at(lt, s, 4, 0.3), 0.05);
    NEW.head.a = 0;
    const s1 = S(at(lt, s, 1, 0.35), at(lt, s, 1, 0.45), u) * (1 - S(lt(2), lt(2) + 0.3, u));
    [0, 1, 2].forEach((i) => tintRow(I.rows[i], colLerp(C.violet, C.teal, s1)));
    const t2 = at(lt, s, 2, 0.15), sc = clamp((u - t2) / 0.3, 0, 6.99), on2 = S(t2, t2 + 0.3, u) * (1 - S(at(lt, s, 2, 0.8), at(lt, s, 2, 0.9), u));
    place(scan, 9.8, 6.8 + rowY(sc), 0.1); setOpacity(scan, on2);
    const cov = S(lt(3) + 0.2, lt(3) + 0.8, u) * (1 - S(lt(4), lt(4) + 0.4, u));
    [0, 1, 2].forEach((i) => tint(I.rows[i].cells[1], colLerp(C.violet, C.teal, cov)));
    const wr = S(at(lt, s, 4, 0.45), at(lt, s, 4, 0.55), u) * (1 - S(s.le(4) + 0.5, s.le(4) + 1.0, u));
    tintRow(I.rows[6], colLerp(C.violet, C.amber, wr));
    draw(T, 1 - 0.7 * cov); draw(I, 1 - 0.5 * on2); draw(NEW);
    panel("EXPLAIN QUERY PLAN\nSELECT * FROM employees\nWHERE dept_id = 1;", S(lt(1) - 0.4, lt(1) + 0.2, u) * (1 - S(lt(2) - 0.3, lt(2), u)));
    panel("EXPLAIN QUERY PLAN\nSELECT * FROM employees\nWHERE lower(name) = 'ava';\n-- fix:\nCREATE INDEX idx_lname\n  ON employees(lower(name));", S(lt(2) - 0.2, lt(2) + 0.3, u) * (1 - S(lt(3) - 0.3, lt(3), u)), "red");
    panel("SELECT salary\nFROM employees\nWHERE dept_id = 1;", S(lt(3) - 0.2, lt(3) + 0.3, u) * (1 - S(lt(4) - 0.3, lt(4), u)), "teal");
    panel("INSERT INTO employees\nVALUES (8, 'Hal', 3, 85);", S(lt(4) - 0.2, lt(4) + 0.3, u), "amber");
    label("SEARCH employees USING INDEX idx_dept_salary (dept_id=?)", V(7.8, 0.95, 0.6), "code teal", S(at(lt, s, 1, 0.5), at(lt, s, 1, 0.6), u) * (1 - S(lt(2), lt(2) + 0.3, u)));
    label("SCAN employees", V(7.8, 0.95, 0.6), "code red", S(t2 + 0.6, t2 + 1.0, u) * (1 - S(lt(3), lt(3) + 0.3, u)));
    label("index has salary: table never read", V(7.8, 0.95, 0.6), "tag teal", cov);
    label("+ every index updated too", V(5.9, 0.95, 0.6), "tag amber", S(at(lt, s, 4, 0.5), at(lt, s, 4, 0.6), u));
    label("index", V(5.9, 7.6, 0), "tag violet", S(1.0, 1.5, u)); label("table", V(9.8, 7.6, 0), "tag blue", S(1.0, 1.5, u));
    fx("spawn", V(9.8, 6.8 + rowY(7), 0.6), u, at(lt, s, 4, 0.3), { size: 1.2 });
    keyTag("SEARCH = seek · SCAN = every row", S(at(lt, s, 1, 0.8), at(lt, s, 1, 0.8) + 0.8, u), "teal");
  } };
})();

// 4 · All or nothing: a transfer, a crash between the two UPDATEs, recovery rolls it back
const B4 = (() => {
  const g = new THREE.Group();
  const A = makeTable([["owner", 1.3], ["balance", 1.3]], [["Ada", 500], ["Ben", 200]]); A.g.position.set(8.2, 6.2, 0); g.add(A.g);
  const capB = glassBox(A.W + 0.8, 3 * RH + 0.7, DEP + 0.8, C.amber, 0.1); place(capB, 8.2, 6.2 + rowY(0.5), 0); g.add(capB);
  return { group: g, update(u, lt, s) {
    DEFCAM(u, lt, 7.2);
    reset(A, u, 0.6, 0.15);
    const on = S(at(lt, s, 1, 0.5), at(lt, s, 1, 0.6), u), deb = S(at(lt, s, 1, 0.75), at(lt, s, 1, 0.85), u);
    const crash = S(at(lt, s, 2, 0.1), at(lt, s, 2, 0.2), u), back = S(at(lt, s, 2, 0.55), at(lt, s, 2, 0.65), u);
    const c = A.rows[0].cells[1]; c.userData.txt = deb > 0.5 && back < 0.5 ? "400" : undefined;
    c.rotation.x = deb * Math.PI * 2 * (1 - back) + back * Math.PI * 2;
    tint(c, colLerp(colLerp(C.blue, C.amber, deb), C.blue, back));
    tint(capB, colLerp(C.amber, C.red, crash)); setOpacity(capB, on * (1 - S(at(lt, s, 2, 0.7), at(lt, s, 2, 0.8), u)));
    draw(A, 1 - 0.75 * S(lt(3) - 0.3, lt(3) + 0.3, u));
    panel("BEGIN;\nUPDATE accounts\n  SET balance = balance - 100\n  WHERE owner = 'Ada';\nUPDATE accounts\n  SET balance = balance + 100\n  WHERE owner = 'Ben';\nCOMMIT;", S(lt(1) - 0.4, lt(1) + 0.2, u) * (1 - S(lt(3) - 0.3, lt(3), u)));
    label("BEGIN", V(8.2, 7.25, 0), "tag amber", on * (1 - crash));
    label("crash before the 2nd UPDATE", V(8.2, 7.25, 0), "tag red", crash * (1 - back));
    label("restart: rolled back, Ada 500, Ben 200", V(8.2, 7.25, 0), "tag teal", back * (1 - S(lt(3), lt(3) + 0.4, u)));
    const P = [["Atomic: all or nothing", "teal"], ["Consistent: constraints hold", "violet"], ["Isolated: no half-done work seen", "amber"], ["Durable: commits survive crashes", "blue"]];
    P.forEach(([t, cl], j) => screenLabel(t, 960, 470 + j * 62, "tag cx " + cl, S(at(lt, s, 3, 0.2 + j * 0.2), at(lt, s, 3, 0.28 + j * 0.2), u)));
    fx("boom", V(8.2, 6.2 + rowY(1), 0.8), u, at(lt, s, 2, 0.1), { size: 1.3 });
    keyTag("Uncommitted = never happened", S(at(lt, s, 2, 0.7), at(lt, s, 2, 0.7) + 0.8, u), "teal");
  } };
})();

// 5 · Concurrency: one writer at a time, WAL lets readers through, isolation levels
const B5 = (() => {
  const g = new THREE.Group();
  const db = dbCyl(C.blue, 0.9, 1.6); place(db, 4.4, 3.6, 0); g.add(db);
  const w1 = packet(C.amber, 0.4), w2 = packet(C.amber, 0.4); g.add(w1, w2);
  const rs = [0, 1, 2, 3].map(() => { const p = packet(C.teal, 0.3); g.add(p); return p; });
  const LV = [["READ UNCOMMITTED: allows them all", "dim"], ["READ COMMITTED: no dirty reads", "violet"], ["REPEATABLE READ: + no non-repeatable", "amber"], ["SERIALIZABLE: + no phantoms, no skew", "teal"]];
  return { group: g, update(u, lt, s) {
    DEFCAM(u, lt, 7.0);
    const t1 = lt(1) + 0.4, fade = S(lt(2) - 0.2, lt(2) + 0.5, u);
    setOpacity(db, S(0.5, 1.0, u) * (1 - fade));
    const k1 = S(t1, t1 + 1.2, u), k2 = S(at(lt, s, 1, 0.75), at(lt, s, 1, 0.75) + 1.2, u);
    w1.position.copy(V(1.6, 5.6, 0).lerp(V(4.4, 4.6, 0), k1)); pop(w1, S(t1 - 0.3, t1, u) * (1 - k2) * (1 - fade));
    w2.position.copy(V(1.6, 4.6, 0).lerp(V(4.4, 4.6, 0), k2)); pop(w2, S(t1 - 0.3, t1, u) * (1 - fade));
    const wal = S(at(lt, s, 1, 0.45), at(lt, s, 1, 0.55), u);
    rs.forEach((p, i) => {
      const ph = ((u - at(lt, s, 1, 0.45)) * 0.6 + i / 4) % 1;
      p.position.copy(V(4.4, 4.2, 0.6).lerp(V(7.8, 4.6 + (i - 1.5) * 0.4, 0.6), ph)); pop(p, wal * (1 - fade) * (ph > 0.05 && ph < 0.95 ? 1 : 0));
    });
    label("SQLite", V(4.4, 2.9, 0.6), "tag blue", S(0.6, 1.1, u) * (1 - fade));
    label("writer 1: writing", V(2.4, 6.25, 0), "tag amber", S(t1 + 0.4, t1 + 0.8, u) * (1 - S(at(lt, s, 1, 0.7), at(lt, s, 1, 0.75), u)) * (1 - fade));
    label("writer 2 waits its turn", V(1.6, 4.0, 0.4), "tag red", S(t1 + 0.8, t1 + 1.2, u) * (1 - k2) * (1 - fade));
    label("WAL: readers keep reading", V(7.8, 5.6, 0.4), "tag teal", wal * (1 - fade));
    LV.forEach(([t, c], j) => label(t, V(7.0, 6.4 - j * 0.9, 0.4), "tag " + c, S(at(lt, s, 2, 0.15 + j * 0.2), at(lt, s, 2, 0.22 + j * 0.2), u)));
    label("← PostgreSQL default", V(11.6, 6.4 - 0.9, 0.4), "tag violet", S(at(lt, s, 3, 0.1), at(lt, s, 3, 0.2), u));
    label("← SQLite", V(11.2, 6.4 - 2.7, 0.4), "tag teal", S(at(lt, s, 3, 0.55), at(lt, s, 3, 0.65), u));
    keyTag("Stronger isolation, less concurrency", S(at(lt, s, 2, 0.9), at(lt, s, 2, 0.9) + 0.8, u), "amber");
  } };
})();

lessonRun({
  course: "SQL", n: 20, title: "Indexes and transactions", color: C.teal,
  takeaway: "Index the leftmost columns you filter on, check the plan, and wrap changes in a transaction.",
  beats: [
    { t: "Seek, don't scan", scene: FILM[20] },
    { t: "Leftmost prefix", scene: B2 },
    { t: "Reading the plan", scene: B3 },
    { t: "All or nothing", scene: B4 },
    { t: "Concurrent transactions", scene: B5 },
  ],
});
