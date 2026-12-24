// Lesson video sysdesign-06 · SQL vs NoSQL. Beat 1 reuses the film's SQL vs NoSQL scene; beats 2-5 cover transactions,
// the rows-to-documents code problem, the cost of denormalised copies, and write-heavy key + range stores.
// Every frame is a pure function of (u, lt).
import { THREE, C, S, win, V, clamp, glow, box, sph, at, glassBox, setOpacity, pop, tint, colLerp, cell, dbCyl, server, rod,
  label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, mkPool, flow, legs, place, poly, lineV, hop } from "../../kits/sysdesign/kit.js";

const panel = (text, a, cls = "", y = 290, x = 110) => screenLabel(text, x, y, "panel " + cls, a);

// 2 · Transactions: a transfer half-applied by a crash, then all-or-nothing; SQL scales with replicas
const B2 = (() => {
  const g = new THREE.Group(); const RY = [1.6, 0.6], X = 3.4;
  const rows = RY.map((y) => { const c = cell(C.blue, 3.2, 0.7, 1.0, 0.35); at(c, X, y, 0); g.add(c); return c; });
  const prim = dbCyl(C.violet, 0.8, 1.4); at(prim, 8.0, 0, -0.4); g.add(prim);
  const reps = [V(9.8, 0, -2.2), V(9.8, 0, 1.6)].map((p) => { const d = dbCyl(C.blue, 0.5, 0.9); d.position.copy(p); g.add(d); return d; });
  const mv = mkPool(g, 1, C.amber, 0.34)[0];
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(4.6, 7.5, 15), V(4.6, 1.2, 0)]], 0.4);
    rows.forEach((c, i) => pop(c, S(0.4 + i * 0.2, 0.9 + i * 0.2, u)));
    // attempt 1 (no transaction): debit lands, server dies before the credit
    const d1 = lt(1) + 0.3, cr = lt(1) + 1.6;
    // attempt 2 (transaction): debit, credit, commit; or rollback on a crash
    const t2 = lt(1) + (lt(2) - lt(1)) * 0.62;
    place(mv, legs(u, lt(0) + 2.2, [[1.2, V(X + 1.9, RY[0], 0.4), V(X + 1.9, RY[1], 0.4)]]) || legs(u, t2 + 0.4, [[1.0, V(X + 1.9, RY[0], 0.4), V(X + 1.9, RY[1], 0.4)]]));
    const lostK = S(cr, cr + 0.3, u) * (1 - S(t2 - 0.3, t2, u));
    tint(rows[0], colLerp(C.blue, C.red, lostK), 0.4);
    const ana = u < d1 ? 500 : u < t2 ? 400 : u < t2 + 0.4 ? 500 : 400;
    const raj = u < t2 + 1.4 ? 200 : 300;
    const txn = S(t2 - 0.3, t2, u);
    const rp = S(lt(2) + 3.2, lt(2) + 3.8, u); pop(prim, S(lt(2) + 2.0, lt(2) + 2.5, u)); reps.forEach((d, i) => pop(d, S(lt(2) + 3.2 + i * 0.3, lt(2) + 3.6 + i * 0.3, u)));
    fx("boom", V(X, 1.1, 0.8), u, cr, { size: 1.2 });                      // the server dies mid-transfer
    label(`Ana  $${ana}`, V(X, RY[0], 0.7), "num s", S(0.4, 0.9, u));
    label(`Raj  $${raj}`, V(X, RY[1], 0.7), "num s", S(0.6, 1.1, u));
    label("−100", V(X + 2.6, RY[0] + 0.1, 0.4), "code amber", win(lt(0) + 2.0, lt(0) + 4.0, u));
    label("+100", V(X + 2.6, RY[1] - 0.1, 0.4), "code teal", win(lt(0) + 3.0, lt(0) + 4.4, u));
    label("crash before the credit: $100 gone", V(X, 3.0, 0), "tag red", win(cr + 0.2, t2 - 0.2, u));
    label("BEGIN · debit · credit · COMMIT", V(X, 3.0, 0), "code teal", txn * (1 - S(lt(2) + 1.6, lt(2) + 2.0, u)));
    label("both, or neither", V(X, -0.5, 1.0), "tag teal", S(t2 + 1.6, t2 + 2.2, u) * (1 - S(lt(2) + 1.6, lt(2) + 2.0, u)));
    label("SQL primary", V(8.0, 2.1, -0.4), "small violet", S(lt(2) + 2.2, lt(2) + 2.7, u));
    label("read replicas · partitions", V(9.4, -0.6, 2.6), "small blue", rp);
    keyTag("Money → ACID transactions", S(lt(2) + 0.6, lt(2) + 1.4, u), "teal");
  } };
})();

// 3 · Rows to documents (the code problem): group orders by userId in one pass, sort by id, sum, drop orphans
const B3 = (() => {
  const g = new THREE.Group();
  const U = [[1, "Ada"], [2, "Lin"]], O = [[11, 1, 30], [10, 1, 5], [12, 2, 7], [13, 9, 4]];
  const ux = 4.6, ox = 7.8, dx = 11.7; const DY = [2.8, 0.3];
  const urows = U.map((_, i) => { const c = cell(C.violet, 2.2, 0.55, 0.9, 0.35); at(c, ux, 2.4 - i * 0.7, 0); g.add(c); return c; });
  const orows = O.map((_, i) => { const c = cell(C.blue, 2.6, 0.55, 0.9, 0.35); at(c, ox, 2.4 - i * 0.7, 0); g.add(c); return c; });
  const docs = U.map((_, i) => { const c = glassBox(2.8, 1.9, 1.2, C.teal, 0.12); at(c, dx, DY[i], 0); g.add(c); return c; });
  const slot = (d, j) => V(dx, DY[d] + 0.2 - j * 0.55, 0.15);
  const fly = O.map(() => { const c = cell(C.blue, 1.9, 0.42, 0.7, 0.4); g.add(c); return c; });
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(5.6, 6.5, 15.5), V(5.6, 1.2, 0)]], 0.4);
    const join = win(lt(0) + 2.6, lt(1) - 0.2, u);
    urows.forEach((c, i) => pop(c, S(0.4 + i * 0.15, 0.9 + i * 0.15, u))); orows.forEach((c, i) => pop(c, S(0.6 + i * 0.15, 1.1 + i * 0.15, u)));
    docs.forEach((c, i) => setOpacity(c, S(lt(1) + 0.2 + i * 0.3, lt(1) + 0.8 + i * 0.3, u)));
    // one pass over the orders: each drops into its user's document, sorted by order id
    const tP = lt(2) + 1.4; const order = [10, 11];
    O.forEach(([id, uid], j) => { const c = fly[j]; const t = tP + j * 0.9; const k = S(t, t + 0.8, u);
      const d = uid === 1 ? 0 : uid === 2 ? 1 : -1;
      const from = V(ox, 2.4 - j * 0.7, 0.2);
      let to; if (d === 0) to = slot(0, order.indexOf(id) + (u > lt(3) + 0.8 ? 0 : 0)); else if (d === 1) to = slot(1, 0); else to = V(ox + 2.0, 2.4 - j * 0.7, 1.2);
      // Ada's orders land in arrival order (11 then 10), then get sorted on line 3
      if (d === 0) { const arr = j === 0 ? 0 : 1; const sorted = order.indexOf(id); const sk = S(lt(3) + 0.8, lt(3) + 1.6, u); to = slot(0, arr).lerp(slot(0, sorted), sk); }
      c.position.copy(from.clone().lerp(to, k)); if (k > 0 && k < 1) c.position.y += Math.sin(Math.PI * k) * 0.8;
      pop(c, S(t - 0.2, t, u) * (d < 0 ? 1 - S(lt(4) + 0.8, lt(4) + 1.1, u) : 1)); tint(c, d < 0 ? colLerp(C.blue, C.red, S(t + 0.8, t + 1.0, u)) : C.blue, 0.4);
      label(`#${id}  $${O[j][2]}`, c.position.clone().add(V(0, 0, 0.5)), "small", k > 0 ? (d < 0 ? 1 - S(lt(4) + 0.8, lt(4) + 1.1, u) : 1) : 0); });
    fx("poof", V(ox + 2.0, 2.4 - 3 * 0.7, 1.2), u, lt(4) + 0.8, { size: 1.0 });   // the orphan order is dropped
    U.forEach(([id, n], i) => label(`id ${id} · ${n}`, V(ux, 2.4 - i * 0.7, 0.6), "small", S(0.4, 1.0, u)));
    O.forEach(([id, uid, t], i) => label(`#${id} · user ${uid} · $${t}`, V(ox, 2.4 - i * 0.7, 0.6), "small" + (uid === 9 ? " red" : ""), S(0.6, 1.2, u)));
    label("users", V(ux, 3.15, 0), "tag violet", S(0.4, 1.0, u)); label("orders", V(ox, 3.15, 0), "tag blue", S(0.6, 1.2, u));
    label("JOIN on every read", V((ux + ox) / 2, 0.0, 1.2), "code amber", join);
    U.forEach(([id, n], i) => label(`{ id: ${id}, name: "${n}"${u > lt(3) + 2.0 + i * 0.4 ? ", spent: " + [35, 7][i] : ""} }`, V(dx, DY[i] + 1.25, 0), "code teal", S(lt(1) + 0.4 + i * 0.3, lt(1) + 1.0 + i * 0.3, u)));
    label("one lookup", V(dx, -1.2, 0.8), "tag teal", S(lt(1) + 1.2, lt(1) + 1.8, u) * (1 - S(lt(2) + 0.4, lt(2) + 0.8, u)));
    label("user 9 doesn't exist → orphan", V(ox + 1.2, -0.6, 1.4), "tag red", S(lt(4) + 0.2, lt(4) + 0.7, u));
    panel("byUser = { 1: [], 2: [] }   from users\nfor o in orders:\n    if o.userId in byUser: append\nsort each list by order id\nspent = sum of totals", S(lt(2) - 0.2, lt(2) + 0.4, u), "teal");
    keyTag("Group in one pass with a hash map", S(lt(2) + 3.0, lt(2) + 3.8, u), "teal");
  } };
})();

// 4 · The cost of copies: a rename fans out to every comment; a missed copy drifts
const B4 = (() => {
  const g = new THREE.Group(); const N = 5; const cx = (i) => -4.8 + i * 2.4;
  const userRow = cell(C.violet, 2.6, 0.7, 1.0, 0.4); at(userRow, 0.4, 3.0, -1.0); g.add(userRow);
  const cm = Array.from({ length: N }, (_, i) => { const c = cell(C.blue, 1.7, 0.6, 1.0, 0.35); at(c, cx(i), 0.4, 1.0); g.add(c); return c; });
  const up = mkPool(g, N, C.amber, 0.24);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 7.8, 15), V(0, 1.4, 0)]], 0.5);
    pop(userRow, S(0.4, 0.9, u)); cm.forEach((c, i) => pop(c, S(0.8 + i * 0.15, 1.3 + i * 0.15, u)));
    const tR = lt(1) + 0.6, renamed = u > tR;
    up.forEach((p, i) => { if (i === 3) { p.visible = false; return; } place(p, legs(u, tR + 0.4 + i * 0.25, [[0.9, V(0.4, 2.6, -0.6), V(cx(i), 0.9, 1.0)]])); });
    const drift = S(lt(1) + 3.0, lt(1) + 3.4, u); tint(cm[3], colLerp(C.blue, C.red, drift), 0.4);
    label(renamed ? "user 1 · Ada L." : "user 1 · Ada", V(0.4, 3.0, -0.4), "small", S(0.4, 0.9, u));
    cm.forEach((c, i) => { const done = i !== 3 && u > tR + 1.3 + i * 0.25; label(`c${i + 1} · ${done ? "Ada L." : "Ada"}`, V(cx(i), 0.4, 1.6), "small" + (i === 3 && drift > 0.5 ? " red" : ""), S(0.8 + i * 0.15, 1.3 + i * 0.15, u)); });
    label("reads: no join", V(0, -0.6, 2.4), "tag teal", win(lt(0) + 2.6, lt(1) + 0.2, u));
    label("rename → update every copy", V(3.4, 2.6, -0.6), "code amber", S(tR, tR + 0.6, u));
    label("one missed → copies drift", V(cx(3), -0.6, 2.4), "tag red", S(lt(1) + 3.2, lt(1) + 3.8, u));
    label("copy what's read ≫ changed · update copies from one event", V(0.4, 4.7, -1.0), "code teal", S(lt(2) + 0.6, lt(2) + 1.2, u));
    keyTag("Copies: fast reads, harder writes", S(lt(1) + 4.0, lt(1) + 4.8, u), "amber");
  } };
})();

// 5 · Huge write rates: readings appended per device partition, a time-range read; the courier arithmetic
const B5 = (() => {
  const g = new THREE.Group(); const PZ = [-2.6, 0, 2.6], X0 = 2.4, DX = 0.62, NC = 10;
  const parts = PZ.map((z) => { const b = box(NC * DX + 0.4, 0.12, 1.2, glow(C.dim, 0.1), 0.04); at(b, X0 + (NC - 1) * DX / 2, -0.06, z); g.add(b); return b; });
  const cells = PZ.map((z) => Array.from({ length: NC }, (_, i) => { const c = cell(C.teal, 0.5, 0.5, 0.9, 0.4); at(c, X0 + i * DX, 0.3, z); g.add(c); return c; }));
  const sensors = PZ.map((z) => { const s = sph(0.3, glow(C.amber, 0.8)); at(s, -1.8, 0.6, z); g.add(s); return s; });
  const pk = mkPool(g, 12, C.amber, 0.2);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(3.0, 8.5, 15), V(3.0, 0.8, 0)]], 0.4);
    const t0 = lt(0) + 1.0, rate = 0.55;
    sensors.forEach((s, i) => pop(s, S(0.4 + i * 0.1, 0.9 + i * 0.1, u)));
    cells.forEach((row, p) => row.forEach((c, i) => { const t = t0 + (i * 3 + p) * rate / 3 + 1.0; pop(c, S(t, t + 0.2, u)); }));
    flow(pk, u, { t0, gap: rate / 3, dur: 1.0, path: (e, k) => { const p = e % 3, i = Math.floor(e / 3); return lineV(V(-1.4, 0.6, PZ[p]), V(X0 + Math.min(i, NC - 1) * DX, 0.5, PZ[p]), k); },
      each: (p, e) => { if (Math.floor(e / 3) >= NC) p.visible = false; } });
    // range read: device 2, readings 3..6
    const rr = S(lt(1) + 2.6, lt(1) + 3.2, u);
    cells[1].forEach((c, i) => tint(c, colLerp(C.teal, C.amber, i >= 3 && i <= 6 ? rr : 0), 0.45));
    parts.forEach((b, i) => setOpacity(b, S(0.3, 0.8, u)));
    PZ.forEach((z, i) => label(`device ${i + 1}`, V(-1.8, 1.3, z), "small", S(0.4, 1.0, u)));
    label("partition = device · append by time →", V(X0 + 2.8, 1.5, -2.6), "code teal", S(lt(1) + 0.4, lt(1) + 1.0, u));
    label("device 2, 10:03–10:06: one place", V(X0 + 3 * DX + 0.9, 1.3, 0.4), "tag amber", S(lt(1) + 3.0, lt(1) + 3.6, u));
    label("1,000,000 readings / s", V(-0.4, 2.6, -1.6), "code amber", S(lt(0) + 2.0, lt(0) + 2.6, u) * (1 - S(lt(2) - 0.2, lt(2) + 0.2, u)));
    panel("100,000 couriers\n÷ 5 s between pings\n= 20,000 writes / s", S(lt(2) - 0.2, lt(2) + 0.4, u), "amber");
    label("orders → SQL · pings → wide-column · menus → documents", V(5.0, 3.0, -1.0), "tag teal", S(lt(2) + (lt(3) - lt(2)) * 0.65, lt(2) + (lt(3) - lt(2)) * 0.65 + 0.6, u));
    keyTag("Key + time range → wide-column", S(lt(1) + 3.8, lt(1) + 4.6, u), "teal");
  } };
})();

lessonRun({
  course: "System design", n: 6, title: "SQL vs NoSQL", color: C.teal,
  takeaway: "Choose the store by access pattern: transactions, aggregates, or huge keyed writes.",
  beats: [
    { t: "Tables vs four shapes", scene: FILM[6] },
    { t: "Transactions", scene: B2 },
    { t: "Documents, in code", scene: B3 },
    { t: "The cost of copies", scene: B4 },
    { t: "Huge write rates", scene: B5 },
  ],
});
