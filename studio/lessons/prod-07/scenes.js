// Lesson video prod-07 · Redis. Beat 1 reuses the film's Redis scene; beats 2-4 cover sorted-set semantics (the code
// problem), atomic commands / locks / hashes / eviction, and the single command thread plus persistence trade-offs.
import { THREE, C, S, win, V, clamp, lerp, glow, box, at, glassBox, setOpacity, pop, tint, colLerp, cell, server, packet, pad,
  label, screenLabel, keyTag, camKeys, fx, rod, dbCyl } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, fly, orb, conveyor } from "../../kits/prod/kit.js";

const CAM = (u, x = 5.2, y = 1.7) => camKeys(u, [[0, V(x, y + 4.7, 15.5), V(x, y, 0)]], 0.35);
const panel = (text, a, cls = "") => screenLabel(text, 110, 290, "panel " + cls, a);
function hbar(color, h = 0.42) { const b = box(1, h, 0.3, glow(color, 0.7), 0.04); b.userData.set = (x0, y, len) => { b.scale.x = Math.max(0.01, len); b.position.set(x0 + len / 2, y, 0); }; return b; }

// 2 · Sorted-set leaderboard: ZADD, ZREVRANGE (ties reverse by name), ZREVRANK, ZADD existing → 0, ZINCRBY
const B2 = (() => {
  const g = new THREE.Group();
  const M = ["ana", "raj", "li"], MC = { ana: C.teal, raj: C.violet, li: C.amber };
  const bars = Object.fromEntries(M.map((m) => { const b = hbar(MC[m]); g.add(b); return [m, b]; }));
  return { group: g, update(u, lt) {
    CAM(u, 5.6);
    const add = [lt(0) + 2.2, lt(0) + 3.6, lt(0) + 5.0];
    const up = S(lt(3) + 0.6, lt(3) + 1.6, u), inc = S(lt(4) + 1.0, lt(4) + 1.8, u);
    const sc = { ana: 120 + 380 * up, raj: 300, li: 120 + 30 * inc };
    const live = M.filter((m, i) => u > add[i]);
    // Redis order for ZREVRANGE: score desc, then member name desc
    const order = [...live].sort((a, b) => sc[b] - sc[a] || (a < b ? 1 : -1));
    const X0 = 4.4, PER = 0.0105;
    M.forEach((m, i) => {
      const r = order.indexOf(m), k = S(add[i], add[i] + 0.5, u);
      const y = 1.9 - Math.max(0, r) * 0.95;
      bars[m].userData.set(X0, y, sc[m] * PER * k); bars[m].visible = r >= 0;
      if (r >= 0) {
        label(m, V(X0 - 0.7, y, 0.3), "num s", k);
        label(String(Math.round(sc[m])), V(X0 + sc[m] * PER + 0.6, y, 0.3), "small", k);
        label(String(r), V(X0 - 1.6, y, 0.3), "num s violet", S(lt(1) + 0.2, lt(1) + 0.7, u));
        label(String(r - order.length), V(X0 - 2.6, y, 0.3), "small dim", win(lt(2) + 2.6, lt(3) - 0.2, u, 0.3));
      }
    });
    label("rank", V(X0 - 1.6, 2.7, 0.3), "small violet", S(lt(1) + 0.2, lt(1) + 0.7, u));
    label("−1 = last", V(X0 - 2.6, 2.7, 0.3), "small dim", win(lt(2) + 2.6, lt(3) - 0.2, u, 0.3));
    label("tie at 120: li before ana (names in reverse)", V(8.4, -0.9, 0.6), "tag amber", win(lt(1) + 3.4, lt(3) - 0.2, u, 0.3));
    fx("spark", V(X0 + 1.3, 1.9 - 2 * 0.95, 0.4), u, lt(2) + 0.8, { pal: "elec", size: 0.8 });
    // command log (panel): grows with the narration
    const P = [[add[0], "ZADD lb 120 ana      → 1"], [add[1], "ZADD lb 300 raj      → 1"], [add[2], "ZADD lb 120 li       → 1"],
      [lt(1) + 0.4, "ZREVRANGE lb 0 -1    → raj, li, ana"], [lt(2) + 0.4, "ZREVRANK lb ana      → 2"],
      [lt(3) + 0.4, "ZADD lb 500 ana      → 0 (existed)"], [lt(3) + 2.6, "ZREVRANGE lb 0 1     → ana, raj"], [lt(4) + 0.6, "ZINCRBY lb 30 li     → 150"]];
    const shown = P.filter(([t]) => u > t).map(([, s]) => s);
    panel(shown.length ? shown.slice(-4).join("\n") : "ZADD lb …", S(lt(0) + 1.6, lt(0) + 2.2, u));
    label("top 2", V(X0 + 6.4, 1.45, 0.3), "tag teal", S(lt(3) + 2.6, lt(3) + 3.1, u) * (1 - S(lt(4) - 0.3, lt(4), u)));
    fx("sparkle", V(X0 + 5.6, 1.9, 0.4), u, lt(3) + 1.5, { pal: "teal", size: 0.9 });
    label("O(log n) per update or rank", V(8.4, -0.9, 0.6), "tag violet", S(lt(4) + 2.4, lt(4) + 2.9, u));
    keyTag("Sorted set = leaderboard", S(lt(1) + 4.6, lt(1) + 5.4, u), "violet");
  } };
})();

// 3 · Atomic commands: GET+SET loses an update, INCR doesn't; SET NX EX lock; HSET one field; maxmemory + LRU
const B3 = (() => {
  const g = new THREE.Group();
  const rd = dbCyl(C.red, 0.8, 1.4); at(rd, 8.4, 0, 0); g.add(rd);
  const sa = server(C.glass, 0.9, 1.4, 0.9), sb = server(C.glass, 0.9, 1.4, 0.9); at(sa, 2.4, 0, -1.0); at(sb, 2.4, 0, 1.4); g.add(sa, sb);
  const pk = Array.from({ length: 8 }, () => { const p = packet(C.amber, 0.28); g.add(p); return p; });
  const lock = cell(C.amber, 2.4, 0.6, 0.5, 0.45); g.add(lock);
  const fields = [0, 1, 2].map(() => { const c = cell(C.blue, 2.6, 0.5, 0.4, 0.35); g.add(c); return c; });
  const mem = cell(C.teal, 0.6, 1, 0.6, 0.5), keys = [0, 1, 2, 3].map(() => { const c = cell(C.violet, 0.5, 0.4, 0.5, 0.4); g.add(c); return c; }); g.add(mem);
  return { group: g, update(u, lt) {
    CAM(u, 5.4);
    const RP = V(8.0, 1.0, 0.4), AP = V(2.8, 1.0, -0.6), BP = V(2.8, 1.0, 1.4);
    const A = 1 - S(lt(2) - 0.3, lt(2) + 0.2, u);
    [rd, sa, sb].forEach((o) => setOpacity(o, A * 0.85 + 0.15));
    // GET, GET, SET 42, SET 42
    const g0 = lt(0) + 2.4;
    fly(pk[0], [AP, RP, AP], (u - g0) / 1.4); fly(pk[1], [BP, RP, BP], (u - g0 - 0.2) / 1.4);
    fly(pk[2], [AP, RP], (u - g0 - 2.6) / 0.7); fly(pk[3], [BP, RP], (u - g0 - 2.9) / 0.7);
    // INCR, INCR (line 1)
    const i0 = lt(1) + 1.8; fly(pk[4], [AP, RP], (u - i0) / 0.7); fly(pk[5], [BP, RP], (u - i0 - 0.5) / 0.7);
    [4, 5].forEach((i) => tint(pk[i], C.teal, 1.1));
    const incr = u > i0 - 1.0;   // the INCR replay starts again from 41
    const val = incr ? 41 + (u > i0 + 0.7 ? 1 : 0) + (u > i0 + 1.2 ? 1 : 0) : u > g0 + 3.3 ? 42 : 41;
    label(`counter = ${val}${incr && val === 43 ? " ✓" : !incr && val === 42 ? " ✗" : ""}`, V(8.4, 2.1, 0.3), "num s " + (incr && val === 43 ? "teal" : !incr && val === 42 ? "red" : ""), S(0.8, 1.2, u) * A);
    label("A: GET → 41", V(2.4, 2.5, -1.0), "code", win(g0 + 0.8, lt(1) + 0.8, u, 0.3) * A);
    label("B: GET → 41", V(2.4, -0.5, 1.6), "code", win(g0 + 1.0, lt(1) + 0.8, u, 0.3) * A);
    label("both SET 42: one update lost ✗", V(5.4, 3.3, 0), "tag red", win(g0 + 3.4, i0 - 0.3, u, 0.3) * A);
    label("INCR · INCR → 43", V(5.4, 3.3, 0), "tag teal", S(i0 + 1.2, i0 + 1.6, u) * A);
    fx("boom", RP, u, g0 + 3.3, { pal: "fire", size: 0.8 });
    // lock (line 2)
    const l0 = lt(2) + 0.3, lA = S(l0, l0 + 0.4, u) * (1 - S(lt(3) - 0.3, lt(3), u));
    at(lock, 5.4, 2.4, 0); pop(lock, lA);
    const ttl = Math.max(0, 30 - Math.floor(clamp((u - l0 - 0.6) / 6) * 30));
    label(`lock:job42 · TTL ${ttl} s`, V(5.4, 2.4, 0.35), "num s", lA);
    label("SET lock:job42 1 NX EX 30 → OK", V(5.4, 3.5, 0), "code teal", S(l0 + 0.2, l0 + 0.6, u) * lA);
    label("second SET … NX → nil (already held)", V(5.4, 1.2, 0.4), "code amber", S(l0 + 2.6, l0 + 3.0, u) * lA);
    fx("spark", V(5.4, 1.8, 0.3), u, l0 + 2.6, { pal: "fire", size: 0.7 });
    // hash (line 3): one field changes
    const h0 = lt(3) + 0.2, hA = S(h0, h0 + 0.4, u) * (1 - S(lt(4) - 0.3, lt(4), u));
    const F = ["name: Ada", u > h0 + 1.4 ? "email: ada@new.io" : "email: ada@old.io", "plan: pro"];
    fields.forEach((c, i) => { at(c, 5.4, 3.0 - i * 0.6, 0); pop(c, hA); tint(c, i === 1 ? colLerp(C.blue, C.teal, S(h0 + 1.2, h0 + 1.5, u)) : C.blue, 0.35); label(F[i], V(5.4, 3.0 - i * 0.6, 0.3), "small", hA); });
    label("HSET user:42 email ada@new.io", V(5.4, 4.1, 0), "code teal", hA);
    // eviction (line 4): memory fills to maxmemory, the least recently used key goes
    const e0 = lt(4) + 0.2, eA = S(e0, e0 + 0.4, u), fill = S(e0 + 0.4, e0 + 2.2, u);
    mem.scale.y = 0.01 + 2.6 * fill; at(mem, 9.6, mem.scale.y / 2, 1.2); pop(mem, eA); mem.scale.y = 0.01 + 2.6 * fill; tint(mem, fill > 0.95 ? C.amber : C.teal, 0.5);
    keys.forEach((c, i) => { at(c, 4.4 + i * 0.9, 1.4, 1.0); pop(c, eA * (i === 0 ? 1 - S(e0 + 2.6, e0 + 3.0, u) : 1)); });
    label("maxmemory", V(9.6, 3.0, 1.2), "small amber", eA);
    label("allkeys-lru: least recently used goes", V(5.8, 2.3, 1.0), "tag amber", S(e0 + 2.4, e0 + 2.9, u));
    fx("poof", V(4.4, 1.4, 1.0), u, e0 + 2.6, { size: 0.9 });
    keyTag("INCR, not GET + SET", S(lt(1) + 3.4, lt(1) + 4.2, u), "teal");
  } };
})();

// 4 · One thread, one queue: KEYS * blocks everyone, SCAN takes turns; RDB vs AOF loss; async replication
const B4 = (() => {
  const g = new THREE.Group();
  const core = glassBox(1.2, 1.2, 1.2, C.red, 0.14); at(core, 8.4, 1.0, 0); g.add(core);
  const belt = conveyor(1.0, 7.6, 0, C.violet); g.add(belt.g);
  const cmds = Array.from({ length: 10 }, () => { const p = packet(C.amber, 0.3); g.add(p); return p; });
  const big = box(3.2, 0.5, 0.8, glow(C.red, 0.7), 0.04); g.add(big);
  const axis = rod(C.grey, 0.025, 0.4); g.add(axis);
  const snaps = [0, 1, 2].map(() => { const c = cell(C.blue, 0.18, 0.7, 0.18, 0.6); g.add(c); return c; });
  const lostR = box(1, 0.3, 0.3, glow(C.red, 0.7, 0.5), 0.02), lostA = box(1, 0.3, 0.3, glow(C.amber, 0.7, 0.5), 0.02); g.add(lostR, lostA);
  return { group: g, update(u, lt) {
    CAM(u, 5.2);
    const A = 1 - S(lt(2) - 0.3, lt(2) + 0.2, u);
    belt.set(u); setOpacity(belt.g, A); setOpacity(core, A);
    // line 0: small commands flow; KEYS * occupies the thread for a long time and the queue backs up
    const k0 = lt(0) + 3.0, k1 = k0 + 4.0;     // KEYS * runs from k0 to k1
    big.position.set(lerp(2.0, 8.4, S(k0 - 1.2, k0, u)), 0.55, 0); big.visible = u > k0 - 1.2 && u < k1 && A > 0.01; setOpacity(big, A);
    big.scale.x = u > k0 ? Math.max(0.05, 1 - (u - k0) / 4.0) : 1;
    cmds.forEach((p, i) => {
      const t = 1.0 + i * 0.7; let x;
      const free = u < k0 - 0.4 || u > k1;
      const xRun = 1.0 + (u - t) * 3.2;
      const wait = Math.min(xRun, 6.8 - (i - 3) * 0.45);
      x = u < k0 - 0.4 ? xRun : u < k1 ? Math.min(xRun, wait) : 1.0 + (u - t) * 3.2 - 0 ;
      if (u > k1) x = Math.min(xRun, 6.8 - (i - 3) * 0.45 + (u - k1) * 5);
      p.visible = u > t && x < 8.0 && A > 0.01; p.position.set(x, 0.6, 0); tint(p, u > k0 && u < k1 && x > 4 ? C.red : C.amber, 1.1);
    });
    label("KEYS *", big.position.clone().add(V(0, 0.6, 0)), "code red", big.visible ? 1 : 0);
    label("one command thread", V(8.4, 2.2, 0), "tag red", S(0.8, 1.4, u) * A);
    label("everyone else waits…", V(4.4, 1.8, 0.4), "tag amber", win(k0 + 0.6, k1, u, 0.3) * A);
    fx("fire", V(6.0, 0.9, 0), u, k0 + 0.8, { until: k1, w: 1.6, size: 0.9 });
    label("SCAN 0 COUNT 100 → small batches, others run between", V(4.6, 3.2, 0), "code teal", S(lt(1) + 0.2, lt(1) + 0.7, u) * A);
    // line 2: persistence on a 10-minute crash timeline
    const p0 = lt(2) + 0.2, pA = S(p0, p0 + 0.4, u) * (1 - S(lt(3) - 0.3, lt(3), u));
    const X = (m) => 1.6 + m * 0.75;   // minutes → x
    axis.userData.set(V(X(0), 1.2, 0), V(X(10), 1.2, 0)); setOpacity(axis, pA);
    snaps.forEach((c, i) => { at(c, X(i * 5) + (i === 2 ? -0.01 : 0), 1.2, 0); pop(c, pA * (i < 2 ? 1 : 0)); });
    const crash = X(8.8);
    lostR.scale.x = crash - X(5); lostR.position.set((crash + X(5)) / 2, 1.85, 0); setOpacity(lostR, S(p0 + 2.0, p0 + 2.5, u) * pA);
    lostA.scale.x = 0.75 / 60 * 60 * 0.12 + 0.06; lostA.position.set(crash - lostA.scale.x / 2, 0.55, 0); setOpacity(lostA, S(p0 + 4.0, p0 + 4.5, u) * pA);
    label("RDB snapshot", V(X(0), 0.4, 0.3), "small blue", pA); label("RDB snapshot", V(X(5), 0.4, 0.3), "small blue", pA);
    label("crash", V(crash, 2.6, 0), "tag red", S(p0 + 1.2, p0 + 1.6, u) * pA);
    label("RDB only: lose ~4 min", V((crash + X(5)) / 2, 3.4, 0), "small red", S(p0 + 2.2, p0 + 2.6, u) * pA);
    label("AOF everysec: lose ~1 s", V(crash - 0.8, -0.2, 0.6), "small amber", S(p0 + 4.2, p0 + 4.6, u) * pA);
    fx("boom", V(crash, 1.4, 0), u, p0 + 1.2, { pal: "fire", size: 1.0 });
    // line 3: async replication: the last writes never reached the replica
    const r0 = lt(3) + 0.2, rA = S(r0, r0 + 0.4, u);
    panel("primary: SET a · SET b · SET c\nreplica: SET a · SET b   (lagging)\nprimary dies → replica promoted\n→ SET c is gone", rA, "amber");
    fx("poof", V(7.0, 2.4, 0), u, r0 + 2.4, { size: 1.0 });
    keyTag("SCAN, not KEYS", S(lt(1) + 2.6, lt(1) + 3.4, u), "red");
  } };
})();

lessonRun({
  course: "Production", n: 7, title: "Redis", color: C.red,
  takeaway: "The right structure, atomic commands, never block the one thread, persistence to match the loss.",
  beats: [
    { t: "Structures in memory", scene: FILM[7] },
    { t: "Sorted-set leaderboard", scene: B2 },
    { t: "Atomic commands", scene: B3 },
    { t: "One thread, one queue", scene: B4 },
  ],
});
