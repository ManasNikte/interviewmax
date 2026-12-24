// Lesson video sysdesign-04 · Cache strategies. Beat 1 reuses the film's cache-strategies scene; beats 2-4 cover
// read-through / write-through cost / write-around, the write-policy simulator (the code problem), and matching the
// strategy to the data. Every frame is a pure function of (u, lt).
import { THREE, C, S, win, V, clamp, glow, box, at, glassBox, setOpacity, pop, tint, colLerp, cell, dbCyl, server,
  label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, mkPool, flow, legs, place, poly, lineV, hop } from "../../kits/sysdesign/kit.js";

const panel = (text, a, cls = "", y = 290, x = 110) => screenLabel(text, x, y, "panel " + cls, a);

// 2 · Read-through, the cost of write-through, write-around
const B2 = (() => {
  const g = new THREE.Group(); const A = V(-6, 0, 0), CC = V(0, 0.65, 0), D = V(6, 0, 0);
  const app = server(C.glass); app.position.copy(A); g.add(app);
  const cache = glassBox(3.8, 1.3, 1.6, C.amber, 0.1); cache.position.copy(CC); g.add(cache);
  const SX = [-1.35, -0.45, 0.45, 1.35]; const hot = SX.map((x) => { const c = cell(C.teal, 0.68, 0.68, 0.68, 0.5); at(c, x, 0.65, 0); g.add(c); return c; });
  const db = dbCyl(C.blue, 0.95, 1.7); db.position.copy(D); g.add(db);
  const p1 = mkPool(g, 1, C.amber)[0], p2 = mkPool(g, 1, C.amber)[0], ack = mkPool(g, 1, C.teal)[0], logs = mkPool(g, 6, C.grey, 0.3);
  const pA = V(-5.4, 1.2, 0), cL = V(-2.1, 1.0, 0), cR = V(2.1, 1.0, 0), pD = V(5.2, 1.4, 0);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 7.5, 15), V(0, 1.1, 0)]], 0.5);
    // read-through: app → cache (miss) → the cache itself asks the DB → back → app
    const r0 = lt(0) + 2.2; const rd = legs(u, r0, [[0.8, pA, cL], [0.9, cR, pD], [0.9, pD, cR], [0.8, cL, pA]]);
    // write-through: one write to the cache and the DB; the ack waits for the slower DB
    const w0 = lt(1) + 0.6; const wc = legs(u, w0, [[0.8, pA, cL]]), wd = legs(u, w0, [[0.6, pA, V(-3, 2.8, 0)], [2.0, V(-3, 2.8, 0), V(3, 2.8, 0), pD]]);
    const ak = legs(u, w0 + 2.7, [[1.4, pD, V(3, 2.8, 0), V(-3, 2.8, 0), pA]]);
    place(p1, rd || wc); place(p2, wd); place(ack, ak);
    // write-around: logs fly over the cache straight to the DB; hot keys stay put
    const tL = lt(2) + 0.8;
    flow(logs, u, { t0: tL, gap: 0.5, dur: 1.6, t1: lt(3) - 1.6, path: (e, k) => poly([pA, V(-3, 3.2, 0), V(3, 3.2, 0), pD], k) });
    hot.forEach((c, i) => pop(c, S(0.4 + i * 0.15, 0.9 + i * 0.15, u)));
    label("app", V(-6, 2.3, 0), "small", S(0.3, 0.9, u)); label("cache", V(0, 1.75, -0.9), "small amber", S(0.3, 0.9, u)); label("database", V(6, 2.4, 0), "small blue", S(0.3, 0.9, u));
    ["user:42", "feed:7", "top10", "cart:9"].forEach((s, i) => label(s, V(SX[i], -0.15, 1.1), "small", S(0.6, 1.2, u)));
    label("read-through: the cache loads the miss", V(0, 3.6, 0), "code teal", win(r0 - 0.6, lt(1) - 0.1, u));
    label("cache 1 ms", V(-1.4, 2.4, 0), "code teal", win(w0 + 0.6, lt(2), u));
    label("database 10 ms", V(4.6, -0.2, 1.6), "code amber", win(w0 + 2.2, lt(2), u));
    label("ack after both: 10 ms", V(0, 3.6, 0), "tag amber", win(w0 + 3.4, lt(2), u));
    label("write-around: logs → database only", V(0, 4.0, 0), "code violet", win(tL, lt(3), u));
    label("hot keys stay", V(0, -0.8, 1.4), "tag teal", win(tL + 1.6, lt(3), u));
    keyTag("Write-through waits for both", S(w0 + 3.6, w0 + 4.4, u), "amber");
  } };
})();

// 3 · The write-policy simulator: write a=1, a=2, read a, crash, read a; flush and dirty evicts write once
const B3 = (() => {
  const g = new THREE.Group(); const Z = [-2.6, 2.6], CX = 3.8, DX = 7.8;
  const caches = Z.map((z) => { const c = glassBox(2.2, 1.1, 1.4, C.amber, 0.12); at(c, CX, 0.55, z); g.add(c); return c; });
  const keys = Z.map((z) => { const c = cell(C.teal, 0.8, 0.6, 0.8, 0.5); at(c, CX, 0.55, z); g.add(c); return c; });
  const dbs = Z.map((z) => { const d = dbCyl(C.blue, 0.75, 1.3); at(d, DX, 0, z); g.add(d); return d; });
  const wp = Z.map((z) => mkPool(g, 1, C.amber, 0.26)[0]), rp = Z.map(() => mkPool(g, 1, C.teal, 0.26)[0]);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(4.8, 13.5, 12.1), V(4.8, 0.4, 0.6)]], 0.3);
    const W = [lt(0) + 2.6, lt(0) + 3.8], R1 = lt(0) + 5.0, CR = lt(3) + 1.0, R2 = lt(3) + 3.2;
    const F = [lt(4) + 0.4, lt(4) + 0.9, lt(4) + 1.4], FL = lt(4) + 2.6;
    // values
    const cv = (lane) => { if (lane === 1 && u >= F[0]) return u >= F[2] ? 5 : u >= F[1] ? 4 : 3;
      if (u >= CR + 0.2 && u < (lane === 0 ? R2 + 1.6 : 1e9)) return null;
      if (lane === 0 && u >= R2 + 1.6) return 2; return u >= W[1] ? 2 : u >= W[0] ? 1 : null; };
    const dbv = (lane) => lane === 0 ? (u >= W[1] + 0.6 ? 2 : u >= W[0] + 0.6 ? 1 : null) : (u >= FL + 0.8 ? 5 : null);
    const dirty = u >= W[0] && u < CR + 0.2 || (u >= F[0] && u < FL + 0.3);
    const dbW = [(u >= W[0] + 0.6 ? 1 : 0) + (u >= W[1] + 0.6 ? 1 : 0), u >= FL + 0.8 ? 1 : 0];
    keys.forEach((k, i) => { const v = cv(i); pop(k, v === null ? 0 : 1); tint(k, i === 1 && dirty ? C.amber : C.teal, 0.5); });
    const crash = win(CR, CR + 1.4, u, 0.3); caches.forEach((c, i) => tint(c, colLerp(C.amber, C.red, crash), 0.2));
    // write-through sends each write on to the DB; the flush sends one
    place(wp[0], legs(u, W[0], [[0.6, V(CX + 1.1, 0.8, Z[0]), V(DX - 0.8, 1.0, Z[0])]]) || legs(u, W[1], [[0.6, V(CX + 1.1, 0.8, Z[0]), V(DX - 0.8, 1.0, Z[0])]]));
    place(wp[1], legs(u, FL, [[0.8, V(CX + 1.1, 0.8, Z[1]), V(DX - 0.8, 1.0, Z[1])]]));
    // the read after the crash: through → miss → DB has 2; back → miss → DB empty → null
    place(rp[0], legs(u, R2, [[0.8, V(CX + 1.1, 0.8, Z[0]), V(DX - 0.8, 1.0, Z[0])], [0.8, V(DX - 0.8, 1.0, Z[0]), V(CX + 1.1, 0.8, Z[0])]]));
    place(rp[1], legs(u, R2, [[0.8, V(CX + 1.1, 0.8, Z[1]), V(DX - 0.8, 1.0, Z[1])], [0.5, V(DX - 0.8, 1.0, Z[1])]]));
    fx("boom", V(CX, 0.9, Z[1]), u, CR, { size: 1.1 });                       // the cache node crashes with a dirty key
    // labels
    const NM = ["write-through", "write-back"];
    Z.forEach((z, i) => {
      label(NM[i], V(CX, 1.8, z - 0.9), "tag " + (i ? "amber" : "teal"), S(0.4, 1.0, u));
      const v = cv(i); label(v === null ? "" : `a = ${v}${i === 1 && dirty ? " · dirty" : ""}`, V(CX - 0.4, -0.3, z + 1.1), "code " + (i === 1 && dirty ? "amber" : ""), v === null ? 0 : 1);
      const d = dbv(i); label(`DB: ${d === null ? "{ }" : "{ a: " + d + " }"}`, V(DX, 2.0, z - 0.7), "code blue", S(0.6, 1.2, u));
      label(`dbWrites ${dbW[i]}`, V(DX, -0.3, z + 1.1), "small", S(lt(1) - 0.2, lt(1) + 0.4, u));
    });
    label("lost 0", V(CX + 1.7, -0.3, Z[0] + 1.1), "small teal", S(CR + 0.6, CR + 1.0, u));
    label("lost 1", V(CX + 1.7, -0.3, Z[1] + 1.1), "small red", S(CR + 0.6, CR + 1.0, u));
    label("read a → 2 (miss, from DB)", V(CX + 2.0, 1.6, Z[0] + 0.1), "tag teal", win(R2 + 1.6, lt(4), u));
    label("read a → null", V(CX + 2.0, 1.6, Z[1] + 0.1), "tag red", win(R2 + 1.4, lt(4), u));
    label("a = 3, 4, 5 → flush → 1 write", V(CX + 2.0, 1.6, Z[1] + 0.1), "tag amber", S(F[2] + 0.2, F[2] + 0.8, u));
    const ops = ["write a 1", "write a 2", "read a  → 2  hit", "crash", "read a"];
    const tt = [W[0], W[1], R1, CR, R2]; const n = tt.filter((t) => u >= t).length;
    panel("ops\n" + ops.slice(0, n).join("\n") + (u >= R2 + 1.6 ? "\n  through → 2   back → null" : ""), S(lt(0) + 1.8, lt(0) + 2.3, u) * (1 - S(lt(4) - 0.3, lt(4), u)));
    panel("back: write a 3, 4, 5 (dirty)\nflush → 1 db write\nevict dirty key → write it first\n\nstate: cache, dirty set, db", S(lt(4) - 0.2, lt(4) + 0.3, u), "amber");
    keyTag("Write-back: crash loses dirty", S(CR + 1.6, CR + 2.4, u), "amber");
  } };
})();

// 4 · Match the strategy to the data: counter (write-back), profile (cache-aside), wallet (write-through)
const B4 = (() => {
  const g = new THREE.Group(); const X = [-5.0, 0.2, 5.4];
  const caches = X.map((x) => { const c = glassBox(2.0, 0.9, 1.3, C.amber, 0.12); at(c, x, 0.45, -0.6); g.add(c); return c; });
  const dbs = X.map((x) => { const d = dbCyl(C.blue, 0.65, 1.1); at(d, x, 0, 2.3); g.add(d); return d; });
  const ctr = mkPool(g, 10, C.amber, 0.2), fl = mkPool(g, 1, C.violet, 0.3)[0], rd = mkPool(g, 6, C.teal, 0.2), wal = mkPool(g, 1, C.amber, 0.3)[0], wal2 = mkPool(g, 1, C.amber, 0.3)[0];
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 9.5, 15.5), V(0, 0.8, 0.4)]], 0.5);
    const v = (i) => S([0.4, lt(2) - 0.3, lt(3) - 0.3][i], [1.0, lt(2) + 0.3, lt(3) + 0.3][i], u);
    caches.forEach((c, i) => setOpacity(c, v(i))); dbs.forEach((d, i) => pop(d, v(i)));
    // counter: a stream of increments into the cache, one flush to the DB every 1.6 s (stands for 5 s)
    flow(ctr, u, { t0: lt(0) + 1.0, gap: 0.14, dur: 0.6, path: (e, k) => lineV(V(X[0] - 2.8, 0.7, -0.6 + (e % 3 - 1) * 0.3), V(X[0] - 0.9, 0.6, -0.6), k) });
    const fT = lt(1) + 0.6, fk = ((u - fT) / 1.6) % 1; place(fl, u > fT ? { p: lineV(V(X[0], 0.9, 0.2), V(X[0], 1.2, 1.6), fk) } : null);
    // profiles: many reads served by the cache
    flow(rd, u, { t0: lt(2) + 0.2, gap: 0.3, dur: 0.8, path: (e, k) => lineV(V(X[1] + 0.9, 0.6, -0.6), V(X[1] + 2.4, 0.9, -0.6 + (e % 3 - 1) * 0.4), k) });
    // wallet: a write goes to cache and DB together
    const w0 = lt(3) + 1.6; place(wal, legs(u, w0, [[0.8, V(X[2] - 2.6, 0.8, -0.6), V(X[2] - 0.9, 0.7, -0.6)]])); place(wal2, legs(u, w0, [[1.2, V(X[2] - 2.6, 0.8, -0.6), V(X[2] - 0.6, 1.2, 2.3)]]));
    const NM = [["view counter", "1,000 writes/s"], ["profile", "read ≫ write"], ["wallet balance", "money"]];
    X.forEach((x, i) => { label(NM[i][0], V(x, 2.3, -0.6), "tag", v(i)); label(NM[i][1], V(x, 1.65, -0.6), "small", v(i)); });
    label("write-back: 1 flush / 5 s", V(X[0], -0.6, 3.6), "code amber", S(lt(1) + 0.4, lt(1) + 1.0, u));
    label("crash: lose ≤ 5 s of counts", V(X[0], 3.1, -0.6), "tag red", S(lt(1) + (lt(2) - lt(1)) * 0.55, lt(1) + (lt(2) - lt(1)) * 0.55 + 0.6, u));
    label("cache-aside + delete on write", V(X[1], -0.6, 3.6), "code teal", S(lt(2) + 1.0, lt(2) + 1.6, u));
    label("never write-back", V(X[2], 3.1, -0.6), "tag red", S(lt(3) + 0.8, lt(3) + 1.4, u));
    label("write-through · DB is the truth", V(X[2], -0.6, 3.6), "code teal", S(lt(3) + 2.2, lt(3) + 2.8, u));
    keyTag("Counters may lose · money never", S(lt(3) + 3.0, lt(3) + 3.8, u), "amber");
  } };
})();

lessonRun({
  course: "System design", n: 4, title: "Cache strategies", color: C.teal,
  takeaway: "Who writes the database, and when: choose by how much loss and latency the data can take.",
  beats: [
    { t: "Four strategies", scene: FILM[4] },
    { t: "What a write costs", scene: B2 },
    { t: "Simulate write policies", scene: B3 },
    { t: "Match it to the data", scene: B4 },
  ],
});
