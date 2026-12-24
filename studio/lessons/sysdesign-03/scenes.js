// Lesson video sysdesign-03 · Caching. Beat 1 reuses the film's caching scene; beats 2-5 cover hit ratio and sizing,
// cache-aside with delete-on-write, the LRU code problem, and the thundering herd. Every frame is a pure function of (u, lt).
import { THREE, C, S, win, V, clamp, glow, box, at, glassBox, setOpacity, pop, tint, colLerp, cell, dbCyl, server,
  label, screenLabel, keyTag, camKeys, fx, setSeed, rnd } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, user, mkPool, flow, legs, place, poly, lineV, hop } from "../../kits/sysdesign/kit.js";

const panel = (text, a, cls = "", y = 290, x = 110) => screenLabel(text, x, y, "panel " + cls, a);

// 2 · Hit ratio: 1,000 reads as a 10 × 10 wall (one block = 10 reads); misses fall through to the database
const B2 = (() => {
  const g = new THREE.Group(); const X0 = 1.6, Y0 = 0.55, D = 0.36;
  const slab = glassBox(4.2, 0.3, 1.4, C.amber, 0.18); at(slab, X0 + 1.62, 0.15, 0); g.add(slab);
  const wall = Array.from({ length: 100 }, (_, i) => { const c = cell(C.teal, 0.3, 0.3, 0.3, 0.45); at(c, X0 + (i % 10) * D, Y0 + Math.floor(i / 10) * D, 0); g.add(c); return c; });
  const db = dbCyl(C.blue, 0.85, 1.5); at(db, 7.6, 0, 0.4); g.add(db);
  const M90 = Array.from({ length: 10 }, (_, i) => i * 10 + ((i * 7) % 10)), M99 = [M90[4]];
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(3.2, 7.5, 15.5), V(3.2, 1.6, 0)]], 0.4);
    const tIn = 0.6, t90 = lt(0) + 2.4, t99 = lt(1) + 0.4, tCh = lt(3) + 1.4;
    const fall = (i, t) => S(t + (i % 10) * 0.05, t + 0.9 + (i % 10) * 0.05, u);
    wall.forEach((c, i) => {
      pop(c, S(tIn + i * 0.012, tIn + 0.3 + i * 0.012, u));
      const p = V(X0 + (i % 10) * D, Y0 + Math.floor(i / 10) * D, 0);
      const m90 = M90.includes(i) ? fall(i, t90) * (1 - S(t99, t99 + 0.6, u)) : 0;
      const m99 = M99.includes(i) ? fall(i, t99 + 0.4) : 0; const m = Math.max(m90, m99);
      c.position.copy(m > 0 ? hop(p, V(7.6, 1.7, 0.4), m, 1.2) : p);
      if (m > 0.97) c.visible = false;
      // churn: a write-heavy log replaces blocks nobody reads again
      const ch = win(tCh + (i % 10) * 0.08 + Math.floor(i / 10) * 0.02, tCh + 1.0 + (i % 10) * 0.08 + Math.floor(i / 10) * 0.02, u, 0.3);
      tint(c, colLerp(colLerp(C.teal, C.red, Math.max(M90.includes(i) ? S(t90 - 0.3, t90, u) * (1 - S(t99, t99 + 0.4, u)) : 0, M99.includes(i) ? S(t99, t99 + 0.3, u) : 0)), C.amber, ch), 0.45);
    });
    setOpacity(slab, S(0.4, 1.0, u));
    const n = u < t99 ? (u > t90 + 0.9 ? 100 : 0) : (u > t99 + 1.3 ? 10 : 0);
    label("1,000 reads · 1 block = 10", V(X0 + 1.62, Y0 + 3.85, 0), "small", S(0.8, 1.4, u) * (1 - S(lt(2) - 0.3, lt(2), u)));
    label("cache", V(X0 + 1.62, -0.3, 1.0), "small amber", S(0.4, 1.0, u));
    label("database", V(7.6, -0.3, 1.4), "small blue", S(0.4, 1.0, u));
    label(u < t99 ? "90% hits" : "99% hits", V(X0 - 1.0, 2.2, 0), "tag " + (u < t99 ? "amber" : "teal"), S(t90 - 0.6, t90, u) * (1 - S(lt(2) - 0.3, lt(2), u)));
    label(`${n} reads reach the DB`, V(7.6, 2.6, 0.4), "code " + (n === 10 ? "teal" : "red"), (n ? 1 : 0) * (1 - S(lt(2) - 0.3, lt(2), u)));
    label("10× fewer", V(7.6, 3.3, 0.4), "tag teal", S(t99 + 1.8, t99 + 2.4, u) * (1 - S(lt(2) - 0.3, lt(2), u)));
    panel("reads      20,000 / s\nDB limit    2,000 / s\nmisses ≤ 2,000 / 20,000 = 10%\nhit ratio ≥ 90%\n\nmemory: the hot set, not all", S(lt(2) - 0.2, lt(2) + 0.4, u) * (1 - S(lt(3) - 0.3, lt(3), u)));
    label("write-heavy, rarely read → churn", V(X0 + 1.62, Y0 + 3.85, 0), "tag amber", S(tCh, tCh + 0.6, u));
    keyTag("Misses 10% → 1%: 10× fewer", S(t99 + 2.6, t99 + 3.4, u), "teal");
  } };
})();

// 3 · Cache-aside and invalidation: read path, write path with delete, the set-race, TTL
const B3 = (() => {
  const g = new THREE.Group();
  const A1 = V(-5.6, 0, -1.4), A2 = V(-5.6, 0, 2.0), CC = V(0, 0.6, -0.4), DB = V(5.4, 0, 0.6);
  const a1 = server(C.glass, 1, 1.6, 1); a1.position.copy(A1); g.add(a1);
  const a2 = server(C.glass, 1, 1.6, 1); a2.position.copy(A2); g.add(a2);
  const cache = glassBox(2.6, 1.2, 1.6, C.amber, 0.12); cache.position.copy(CC); g.add(cache);
  const key = cell(C.teal, 0.8, 0.6, 0.8, 0.5); at(key, CC.x, CC.y, CC.z); g.add(key);
  const db = dbCyl(C.blue, 0.9, 1.6); db.position.copy(DB); g.add(db);
  const p1 = mkPool(g, 1, C.amber)[0], p2 = mkPool(g, 1, C.violet)[0], p3 = mkPool(g, 1, C.teal)[0];
  const pa = V(-5.0, 1.2, -1.4), pb = V(-5.0, 1.2, 2.0), pc = V(-1.4, 1.0, -0.4), pd = V(4.6, 1.4, 0.6);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 13.5, 11.5), V(0, 0.6, 0)]], 0.5);
    // read path (line 0): cache miss → DB → app → store in cache
    const r0 = lt(0) + 1.8;
    const rd = legs(u, r0, [[0.8, pa, pc], [0.6, pc, pa], [1.2, pa, pd], [1.2, pd, pa], [0.9, pa, pc]]);
    // write path (line 1): update DB, then delete the key
    const w0 = lt(1) + 0.8; const wr = legs(u, w0, [[1.2, pa, pd], [1.0, pd, pa], [0.9, pa, pc]]);
    // race (line 2): W2 (new, $15) sets first, W1 (old, $12) sets last
    const q0 = lt(2) + 1.6; const s2 = legs(u, q0, [[1.0, pb, pc]]), s1 = legs(u, q0 + 1.6, [[1.4, pa, pc]]);
    // delete version (line 3): next read reloads $15
    const d0 = lt(3) + 1.0; const rr = legs(u, d0, [[0.7, pa, pc], [0.5, pc, pa], [1.0, pa, pd], [1.0, pd, pa], [0.8, pa, pc]]);
    place(p1, rd || wr || s1 || rr); place(p2, s2); place(p3, null);
    // key state over time
    const stored = S(r0 + 4.6, r0 + 4.8, u), delW = S(w0 + 3.0, w0 + 3.2, u);
    const set15 = S(q0 + 1.0, q0 + 1.1, u), set12 = S(q0 + 3.0, q0 + 3.1, u), clean = S(lt(3) - 0.3, lt(3), u), re15 = S(d0 + 4.0, d0 + 4.2, u);
    let kv = 0, val = "", col = C.teal;
    if (u < lt(1)) { kv = stored; val = "price $12"; }
    else if (u < lt(2)) { kv = 1 - delW; val = "price $12"; }
    else if (u < lt(3)) { kv = set15; val = set12 > 0.5 ? "price $12" : "price $15"; col = set12 > 0.5 ? C.red : C.teal; }
    else { kv = re15; val = "price $15"; }
    pop(key, kv * S(0.2, 0.6, u)); tint(key, col, 0.5);
    const dbv = u < w0 + 1.2 ? "$12" : "$15";
    label("app", V(-5.6, 2.3, -1.4), "small", S(0.3, 0.9, u)); label("cache", V(CC.x - 1.9, 0.4, CC.z + 0.4), "small amber", S(0.3, 0.9, u));
    label(`database · ${dbv}`, V(DB.x, 2.4, DB.z), "small blue", S(0.3, 0.9, u));
    label(val, V(CC.x, CC.y - 0.9, CC.z + 1.2), "code " + (col === C.red ? "red" : "teal"), kv > 0.5 ? 1 : 0);
    const step = (t, a, b) => win(t, b, u, 0.3) * (u >= t ? 1 : 0);
    label("1 · read cache: miss", V(-2.8, 2.6, -0.4), "small", step(r0 + 0.6, 0, lt(1)));
    label("2 · load from DB", V(0.8, 2.9, 0.4), "small", step(r0 + 2.2, 0, lt(1)));
    label("3 · store a copy", V(CC.x, 3.2, CC.z), "small teal", step(r0 + 4.4, 0, lt(1)));
    label("1 · update DB", V(0.8, 2.9, 0.4), "small", step(w0 + 0.3, 0, lt(2)));
    label("2 · delete the key", V(CC.x, 3.2, CC.z), "small amber", step(w0 + 2.4, 0, lt(2)));
    label("app 2", V(-5.6, 2.3, 2.0), "small", S(lt(2), lt(2) + 0.5, u));
    label("W2 (new) SET $15", V(-2.9, 0.2, 2.0), "code violet", win(q0, q0 + 2.2, u));
    label("W1 (old) SET $12 lands last", V(-2.6, 2.6, -1.4), "code red", win(q0 + 1.6, lt(3), u));
    label("cache $12 ≠ DB $15 · stuck until TTL", V(CC.x + 1.4, -0.6, 1.8), "tag red", win(q0 + 3.2, lt(3), u));
    label("both DELETE → next read loads $15", V(-1.4, 3.0, 0), "tag teal", S(d0 + 0.2, d0 + 0.8, u));
    label("TTL 60 s: staleness has a limit", V(CC.x + 1.4, -0.6, 1.8), "tag violet", S(lt(3) + (lt(4) - lt(3)) * 0.6, lt(3) + (lt(4) - lt(3)) * 0.6 + 0.6, u));
    keyTag("Write: update DB, delete key", S(w0 + 3.4, w0 + 4.2, u), "amber");
  } };
})();

// 4 · LRU in code: capacity 2, put 1, put 2, get 1 (hit), put 3 evicts 2, get 2 miss; then the data structures
const B4 = (() => {
  const g = new THREE.Group(); const SX = [3.6, 5.8], OUT = V(8.4, 0.5, 0), IN = V(1.4, 0.5, 0);
  const tray = box(5.2, 0.14, 1.7, glow(C.dim, 0.1), 0.05); at(tray, 4.7, -0.07, 0); g.add(tray);
  const K = [1, 2, 3].map((k) => { const c = cell([C.teal, C.blue, C.violet][k - 1], 1.2, 0.9, 1.2, 0.45); g.add(c); return c; });
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(3.4, 6.0, 11), V(3.4, 0.8, 0)]], 0.3);
    const T = [lt(1) + 1.4, lt(1) + 2.6, lt(1) + 4.0, lt(2) + 0.6, lt(2) + 3.8, lt(2) + 5.0, lt(3) + 4.4];
    // ops: put1, put2, get1, put3, get2(miss), get3, put(1, 9) (update)
    const pos = (u2) => {               // order list (front = most recent) after the ops done by time u2
      let o = []; const ops = [["put", 1], ["put", 2], ["get", 1], ["put", 3], ["get", 2], ["get", 3], ["put", 1]];
      ops.forEach(([op, k], j) => { if (u2 < T[j] + 0.5) return;
        const has = o.includes(k);
        if (op === "get") { if (has) o = [k, ...o.filter((x) => x !== k)]; }
        else { if (has) o = [k, ...o.filter((x) => x !== k)]; else { if (o.length >= 2) o.pop(); o = [k, ...o]; } } });
      return o;
    };
    const now = pos(u), before = pos(u - 0.6);
    K.forEach((c, j) => { const k = j + 1; const i1 = now.indexOf(k), i0 = before.indexOf(k);
      const p0 = i0 < 0 ? (now.includes(k) ? IN : OUT) : V(SX[i0], 0.5, 0), p1 = i1 < 0 ? (before.includes(k) ? OUT : IN) : V(SX[i1], 0.5, 0);
      // blend over the 0.6 s after the last op that touched it
      const last = T.filter((t) => u >= t + 0.5 && u < t + 1.1).at(-1); const k2 = last ? S(last + 0.5, last + 1.1, u) : 1;
      c.position.copy(p0.clone().lerp(p1, k2)); if (k2 < 1 && p0 !== p1) c.position.y += Math.sin(Math.PI * k2) * 0.6;
      const vis = (i1 >= 0 || (i0 >= 0 && k2 < 1)) ? 1 : 0; pop(c, vis * (i1 < 0 ? 1 - k2 : 1));
      label(String(k), c.position.clone().add(V(0, 0, 0.7)), "num s", vis * (i1 < 0 ? 1 - k2 : 1));
    });
    const hits = [2, 5].filter((j) => u >= T[j]).length, miss = u >= T[4] ? 1 : 0;
    fx("poof", V(SX[1] + 1.0, 0.8, 0), u, T[3] + 0.6, { size: 1.1 });              // put(3) evicts key 2
    setOpacity(tray, S(0.3, 0.9, u));
    label("most recent", V(SX[0], -0.6, 1.2), "small teal", S(lt(1), lt(1) + 0.6, u));
    label("least recent", V(SX[1], -0.6, 1.2), "small amber", S(lt(1), lt(1) + 0.6, u));
    label("LRU: out goes the least recently used", V(4.7, 2.6, 0), "code teal", win(lt(0) + 1.6, lt(1) + 0.2, u));
    label("LFU: out goes the least frequently used", V(4.7, 1.8, 0), "code violet", win(lt(0) + 3.6, lt(1) + 0.2, u));
    label("full → evict 2", V(SX[1] + 0.6, 2.0, 0), "tag red", win(T[3], T[3] + 2.4, u));
    label("get(2) → -1 · miss", V(4.7, 2.0, 0), "tag amber", win(T[4] + 0.3, T[5] + 0.6, u));
    label("update: no eviction", V(4.7, 2.0, 0), "tag teal", S(T[6] + 0.4, T[6] + 1.0, u));
    const ops = ["put(1, 1)", "put(2, 2)", "get(1) → 1    hit", "put(3, 3)     evicts 2", "get(2) → -1   miss", "get(3) → 3    hit", "put(1, 9)     update"];
    const n = T.filter((t) => u >= t).length;
    panel(`LRUCache(2)\n${ops.slice(0, n).join("\n")}\nstats() → [${hits}, ${miss}]`, S(lt(1) + 0.8, lt(1) + 1.3, u) * (1 - S(lt(3) - 0.2, lt(3) + 0.2, u)));
    panel("hash map: key → node        O(1)\norder: move to front,\n       drop from the back   O(1)\nJS Map / Python OrderedDict\nupdate an existing key: no eviction", S(lt(3) - 0.2, lt(3) + 0.3, u), "teal");
    keyTag("get and put in O(1)", S(lt(3) + 2.0, lt(3) + 2.8, u), "teal");
  } };
})();

// 5 · Thundering herd: a hot key expires, every request hits the DB; one refills while the rest wait
const B5 = (() => {
  const g = new THREE.Group(); const CC = V(0.4, 0.6, 0), DB = V(6.0, 0, 0);
  const crowd = Array.from({ length: 14 }, (_, i) => { const m = user(i % 3 ? C.blue : C.pink); m.scale.setScalar(0.6); at(m, -7.6 + (i % 2) * 1.0, 0, -3.2 + i * 0.48); g.add(m); return m; });
  const cache = glassBox(2.4, 1.2, 1.6, C.amber, 0.12); cache.position.copy(CC); g.add(cache);
  const key = cell(C.teal, 0.8, 0.6, 0.8, 0.5); key.position.copy(CC); g.add(key);
  const db = dbCyl(C.blue, 0.95, 1.7); db.position.copy(DB); g.add(db);
  const pk = mkPool(g, 26, C.amber, 0.22), one = mkPool(g, 1, C.violet, 0.3)[0];
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(-0.4, 9.0, 15.5), V(-0.4, 1.0, 0)]], 0.5);
    const tExp = lt(0) + 2.6, tFix = lt(2) + 0.6, tRef = tFix + 2.2;
    const ttl = clamp(Math.ceil((tExp - u) / 0.5), 0, 5);
    pop(key, (1 - S(tExp, tExp + 0.3, u)) + S(tRef, tRef + 0.3, u));
    // the stampede: requests from the crowd; before expiry they hit; after, until the fix, they all go to the DB
    flow(pk, u, { t0: 0.6, gap: 0.12, dur: 1.6, path: (e, k) => {
      const te = 0.6 + e * 0.12; const from = V(-7.2, 0.8, -3.2 + (e % 14) * 0.48);
      if (te < tExp - 1.0 || te > tRef - 0.3) return poly([from, V(CC.x - 1.2, 0.8, CC.z + (e % 5 - 2) * 0.2), from], k);
      if (te < tFix - 1.0) return poly([from, V(CC.x - 1.2, 0.8, (e % 5 - 2) * 0.2), V(DB.x - 0.9, 1.0, (e % 5 - 2) * 0.25)], k);
      return poly([from, V(CC.x - 1.3, 0.8 + (e % 4) * 0.3, (e % 5 - 2) * 0.3)], Math.min(k * 1.6, 1));   // waiting at the cache
    }, color: (e) => { const te = 0.6 + e * 0.12; return te < tExp - 1.0 || te > tRef - 0.3 ? C.teal : te < tFix - 1.0 ? C.red : C.amber; } });
    place(one, legs(u, tFix + 0.2, [[1.0, V(CC.x + 1.2, 1.0, 0), V(DB.x - 0.9, 1.0, 0)], [1.0, V(DB.x - 0.9, 1.0, 0), V(CC.x + 1.2, 1.0, 0)]]));
    const hot = S(tExp + 1.2, tExp + 1.6, u) * (1 - S(tFix, tFix + 0.6, u)); tint(db, colLerp(C.blue, C.red, hot), 0.5);
    fx("fire", V(DB.x, 0.2, 0.9), u, tExp + 1.2, { until: tFix + 0.2, w: 26 });           // the database is overloaded
    fx("sparkle", V(CC.x, 1.4, 0.4), u, tRef, { pal: "teal", size: 1.3 });               // refilled once, everyone served
    label("celebrity profile", V(CC.x, 2.1, -0.4), "small amber", S(0.4, 1.0, u));
    label(ttl > 0 ? `TTL ${ttl}…` : "expired", V(CC.x, -0.5, 1.2), "code " + (ttl > 0 ? "" : "red"), S(0.6, 1.2, u) * (1 - S(tRef, tRef + 0.3, u)));
    label("50,000 misses at once", V(-3.4, 2.6, 0), "tag red", win(tExp + 0.4, tFix, u));
    label("DB: 50,000 queries for one row", V(DB.x, 2.7, 0), "code red", win(lt(1), tFix + 0.4, u));
    label("lock / coalesce: one refills", V(3.2, -0.4, 1.4), "code violet", S(tFix + 0.2, tFix + 0.8, u));
    label("others wait or get the stale copy", V(-3.4, 2.6, 0), "tag amber", S(tFix + 0.6, tFix + 1.2, u) * (1 - S(tRef + 0.4, tRef + 1, u)));
    label("DB queries: 1", V(DB.x, 2.7, 0), "code teal", S(tRef - 0.4, tRef + 0.2, u));
    keyTag("One refill, not 50,000", S(tRef + 0.6, tRef + 1.4, u), "amber");
  } };
})();

lessonRun({
  course: "System design", n: 3, title: "Caching", color: C.teal,
  takeaway: "Hit ratio first; cache-aside; delete on write; evict with LRU; one refill per hot key.",
  beats: [
    { t: "Hot data in memory", scene: FILM[3] },
    { t: "Hit ratio", scene: B2 },
    { t: "Cache-aside and deletes", scene: B3 },
    { t: "LRU, in code", scene: B4 },
    { t: "The thundering herd", scene: B5 },
  ],
});
