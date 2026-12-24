// Lesson video sysdesign-01 · Vertical vs horizontal scaling. Beat 1 reuses the film's scaling scene; beats 2-4 cover
// what the quiz, assignment and the code problem test: the costs of each, stateless servers, sizing for peak.
// Every frame is a pure function of (u, lt).
import { THREE, C, S, win, V, clamp, glow, box, at, glassBox, setOpacity, pop, tint, colLerp, cell, cyl, mat, dbCyl, server,
  label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, user, lbBox, hurt, mkPool, flow, legs, place, poly, lineV } from "../../kits/sysdesign/kit.js";

const panel = (text, a, cls = "", y = 290, x = 110) => screenLabel(text, x, y, "panel " + cls, a);

// 2 · What each one costs: scale up (no code change, ceiling, one box, downtime to resize) vs scale out (capacity, redundancy)
const B2 = (() => {
  const g = new THREE.Group();
  const uL = user(C.blue); at(uL, -8.6, 0, 1.2); g.add(uL);
  const big = server(C.amber, 1.6, 2.4, 1.6); at(big, -5.4, 0, 0); g.add(big);
  const ceil = box(3.0, 0.1, 2.4, glow(C.red, 0.9), 0.03); at(ceil, -5.4, 3.3, 0); g.add(ceil);
  const uR = user(C.blue); at(uR, -1.3, 0, 0); g.add(uR);
  const lb = lbBox(); at(lb, 1.7, 0.45, 0); g.add(lb);
  const ZS = [-3.3, -1.1, 1.1, 3.3];
  const sv = ZS.map((z) => { const s = server(C.teal, 1, 1.6, 1); at(s, 5.8, 0, z); g.add(s); return s; });
  const pkL = mkPool(g, 6), pkR = mkPool(g, 10);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 13.5, 11.5), V(0, 0.6, 0)]], 0.5);
    // left: a restart window while the box is resized
    const tDown = lt(1) + (lt(2) - lt(1)) * 0.62, tUp = lt(2) + 0.4;
    const down = win(tDown, tUp, u, 0.3);
    hurt(big, down);
    big.scale.set(1, 1 + 0.18 * S(tUp - 0.4, tUp + 0.2, u), 1);
    setOpacity(ceil, S(lt(1) + 0.4, lt(1) + 1.0, u));
    flow(pkL, u, { t0: 0.8, gap: 0.55, dur: 1.4, path: (e, k) => lineV(V(-8.6, 1.2, 1.2), V(-5.4, 1.2, 0.9), k),
      color: () => colLerp(C.amber, C.red, down), each: (p, e, k) => { if (down > 0.5 && k > 0.7) p.visible = false; } });
    // right: servers join one by one; one dies, the rest keep serving
    const rv = S(lt(2) - 0.2, lt(2) + 0.4, u); pop(lb, rv); pop(uR, rv);
    const tS = (i) => lt(2) + 0.5 + i * 0.45;
    sv.forEach((s, i) => pop(s, S(tS(i), tS(i) + 0.4, u)));
    const nUp = (t) => [0, 1, 2, 3].filter((i) => t >= tS(i) + 0.3).length;
    const tDie = lt(2) + (lt(3) - lt(2)) * 0.6, dead = S(tDie, tDie + 0.4, u); hurt(sv[2], dead);
    flow(pkR, u, { t0: lt(2) + 1.1, gap: 0.28, dur: 1.3, path: (e, k) => {
      const te = lt(2) + 1.1 + e * 0.28; const n = Math.max(1, nUp(te)); const s = te > tDie - 1.0 ? [0, 1, 3][e % 3] : e % n;
      return poly([V(-1.3, 1.1, 0), V(1.7, 1.0, 0), V(5.2, 1.0, ZS[s])], k); } });
    fx("boom", V(5.8, 1.2, 1.1), u, tDie, { size: 1.1 });                 // one of four servers dies
    const fade4 = 1 - S(lt(3) - 0.3, lt(3) + 0.3, u);
    label("scale up", V(-5.4, -0.3, 2.6), "tag amber", S(0.4, 1.0, u) * fade4);
    label("no code changes · same app, same data", V(-5.4, 4.6, 0), "tag teal", S(lt(0) + 2.2, lt(0) + 2.8, u) * (1 - S(lt(1) - 0.3, lt(1) + 0.2, u)));
    label("ceiling: biggest box", V(-5.4, 3.75, 0), "small red", S(lt(1) + 0.6, lt(1) + 1.2, u) * fade4);
    label("single point of failure", V(-5.4, 4.6, 0), "tag red", S(lt(1) + 1.6, lt(1) + 2.2, u) * fade4);
    label("resize = restart → downtime", V(-2.6, 2.4, 1.0), "code red", win(tDown, tUp + 1.0, u));
    label("scale out", V(1.7, 1.6, -1.2), "tag teal", rv * fade4);
    const n = Math.max(1, nUp(u) - (u > tDie ? 1 : 0));
    label(u > tDie ? "3 of 4 keep serving" : `${nUp(u)} server${nUp(u) > 1 ? "s" : ""} ≈ ${nUp(u)}× the work`, V(3.4, 2.2, -2.2), "code " + (u > tDie ? "amber" : "teal"), S(tS(0), tS(0) + 0.5, u) * (n ? 1 : 0) * fade4);
    ["S1", "S2", "S3", "S4"].forEach((s, i) => label(s, V(7.0, 0.4, ZS[i]), "small", S(tS(i), tS(i) + 0.4, u)));
    screenLabel("1 · Scale up first: it is simple", 960, 236, "tag cx teal", S(lt(3) + 0.3, lt(3) + 0.9, u));
    screenLabel("2 · Scale out when: no bigger box · must survive failures · elastic capacity", 960, 296, "tag cx amber", S(lt(3) + 1.6, lt(3) + 2.2, u));
    keyTag("Up: simple · Out: redundant", S(tDie + 1.2, tDie + 2.0, u), "amber");
  } };
})();

// 3 · Make servers stateless: a session in local memory breaks round robin; move state to shared stores
const B3 = (() => {
  const g = new THREE.Group();
  const ana = user(C.pink); at(ana, -7.6, 0, 0); g.add(ana);
  const lb = lbBox(); at(lb, -4.4, 0.45, 0); g.add(lb);
  const ZS = [-2.8, 0, 2.8]; const SX = -0.8;
  const sv = ZS.map((z) => { const s = server(C.teal, 1, 1.6, 1); at(s, SX, 0, z); g.add(s); return s; });
  const RD = V(3.4, 0, -2.6), OS = V(3.4, 0, 1.4), DB = V(6.6, 0, -0.8);
  const redis = glassBox(2.2, 1.0, 1.4, C.red, 0.16); at(redis, RD.x, 0.5, RD.z); g.add(redis);
  const store = cell(C.blue, 2.2, 0.7, 1.4, 0.25); at(store, OS.x, 0.35, OS.z); g.add(store);
  const db = dbCyl(C.violet, 0.8, 1.4); db.position.copy(DB); g.add(db);
  const reps = [V(8.3, 0, -2.6), V(8.3, 0, 1.0)].map((p) => { const d = dbCyl(C.blue, 0.55, 1.0); d.position.copy(p); g.add(d); return d; });
  const sess = cell(C.amber, 0.45, 0.45, 0.45, 0.6); g.add(sess);
  const file = cell(C.blue, 0.42, 0.32, 0.5, 0.6); g.add(file);
  const cookie = cyl(0.28, 0.08, mat(C.amber, { e: C.amber, ei: 0.5 })); cookie.rotation.x = Math.PI / 2; g.add(cookie);
  const r1 = mkPool(g, 1, C.pink, 0.3)[0], r2 = mkPool(g, 1, C.pink, 0.3)[0], r3 = mkPool(g, 1, C.pink, 0.3)[0], rs = mkPool(g, 1, C.amber, 0.26)[0];
  const pA = V(-7.6, 1.1, 0), pL = V(-4.4, 1.0, 0), pS = (i) => V(SX - 0.6, 1.0, ZS[i]);
  const top = (i) => V(SX, 1.95, ZS[i]);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0.6, 13.5, 11.5), V(0.6, 0.6, 0)]], 0.5);
    const tA1 = lt(0) + 1.0, tA2 = lt(1) + 0.4, tA3 = lt(3) + (lt(4) - lt(3)) * 0.5;
    place(r1, legs(u, tA1, [[1.5, pA, pL, pS(0)]]));
    place(r2, legs(u, tA2, [[1.5, pA, pL, pS(1)]]));
    place(r3, legs(u, tA3, [[1.5, pA, pL, pS(2)]]));
    const lost = win(tA2 + 1.5, lt(2) + 1.0, u, 0.3); hurt(sv[1], lost);
    // the session: born on S1, then moved into Redis
    const tMv = lt(2) + 1.4, mv = S(tMv, tMv + 1.2, u);
    sess.position.copy(top(0).lerp(V(RD.x - 0.4, 1.3, RD.z), mv)); sess.position.y += Math.sin(Math.PI * mv) * 1.2;
    pop(sess, S(tA1 + 1.5, tA1 + 1.9, u));
    // signed cookie: the session rides with Ana instead
    const tCk = lt(2) + (lt(3) - lt(2)) * 0.72; cookie.position.set(-6.9, 1.2, 0.6); pop(cookie, S(tCk, tCk + 0.4, u));
    // uploads: a file on S2's disk moves to object storage
    const tF = lt(3) + 0.3, fm = S(tF + 0.8, tF + 2.0, u);
    file.position.copy(top(1).lerp(V(OS.x, 1.0, OS.z), fm)); file.position.y += Math.sin(Math.PI * fm) * 1.0; pop(file, S(tF, tF + 0.4, u));
    setOpacity(redis, S(lt(2) + 0.6, lt(2) + 1.2, u)); pop(store, S(lt(3), lt(3) + 0.5, u));
    // S3 reads the session from Redis
    place(rs, legs(u, tA3 + 1.5, [[0.8, V(RD.x - 1.1, 1.0, RD.z), V(SX + 0.5, 1.2, ZS[2])]]));
    const okS3 = S(tA3 + 2.3, tA3 + 2.7, u); tint(sv[2].children[0], colLerp(0x1c2a35, C.teal, okS3 * (1 - S(lt(4), lt(4) + 0.5, u))), 0.4 * okS3);
    // the database: the hard part
    const dv = S(lt(4) + 0.3, lt(4) + 0.9, u); pop(db, dv);
    const tRp = lt(4) + 1.6; reps.forEach((d, i) => pop(d, S(tRp + i * 0.3, tRp + 0.4 + i * 0.3, u)));
    fx("boom", V(SX, 1.4, 0), u, tA2 + 1.5, { size: 1.0 });                 // S2 has never seen Ana: request fails
    fx("sparkle", V(SX, 1.6, ZS[2]), u, tA3 + 2.3, { pal: "teal", size: 1.2 }); // any server can now serve her
    label("Maya", V(-7.6, 2.2, 0), "small", S(0.4, 1.0, u));
    label("load balancer", V(-4.4, -0.2, 1.5), "small violet", S(0.4, 1.0, u));
    ["S1", "S2", "S3"].forEach((s, i) => label(s, V(SX + 1.0, 0.5, ZS[i] + 0.4), "small", S(0.4, 1.0, u)));
    label("session: Maya (in S1's memory)", V(SX + 2.4, 2.0, ZS[0]), "small amber", S(tA1 + 1.6, tA1 + 2.2, u) * (1 - S(tMv - 0.2, tMv + 0.3, u)));
    label("S2: who is Maya? → logged out", V(SX + 0.4, 2.6, 0.6), "tag red", win(tA2 + 1.6, lt(2) + 1.0, u));
    label("Redis · sessions", V(RD.x, 1.6, RD.z - 0.5), "tag red", S(lt(2) + 0.8, lt(2) + 1.4, u) * (1 - 0.5 * dv));
    label("signed cookie", V(-5.9, 0.2, 2.0), "small amber", S(tCk + 0.2, tCk + 0.7, u) * (1 - 0.5 * dv));
    label("object storage · uploads", V(OS.x, -0.25, OS.z + 1.4), "tag blue", S(lt(3) + 0.3, lt(3) + 0.9, u) * (1 - 0.5 * dv));
    label("locks, caches → shared too", V(OS.x, 2.0, OS.z - 0.2), "small", S(lt(3) + 2.4, lt(3) + 3.0, u) * (1 - dv));
    label("any server, any request", V(SX, 2.7, ZS[2] + 0.4), "tag teal", S(tA3 + 2.5, tA3 + 3.0, u) * (1 - S(lt(4), lt(4) + 0.5, u)));
    label("database: the hard part", V(DB.x, 2.4, DB.z), "tag violet", dv);
    label("reads → replicas", V(8.3, 1.4, -0.8), "small blue", S(tRp + 0.3, tRp + 0.8, u));
    label("writes → sharding, later", V(6.8, -0.4, 2.4), "code amber", S(lt(4) + 2.8, lt(4) + 3.4, u));
    keyTag("No local state on app servers", S(lt(3) + 3.2, lt(3) + 4.0, u), "teal");
  } };
})();

// 4 · Size for the peak: usable capacity per server, ceil, N+1, and at least one active server
const B4 = (() => {
  const g = new THREE.Group(); const N = 11, X0 = 0.2, DX = 0.86;
  const xs = (i) => X0 + i * DX;
  const sv = Array.from({ length: N }, (_, i) => { const s = server(i < 10 ? C.teal : C.violet, 0.62, 1.1, 0.62); at(s, xs(i), 0, 0); g.add(s); return s; });
  const gauge = Array.from({ length: N }, (_, i) => { const b = glassBox(0.5, 1.0, 0.5, C.grey, 0.12); at(b, xs(i), 1.65, 0); g.add(b); return b; });
  const fill = Array.from({ length: N }, (_, i) => { const b = box(0.46, 1, 0.46, glow(C.amber, 0.5), 0.02); g.add(b); return b; });
  const seg = Array.from({ length: 10 }, () => { const b = box(DX - 0.04, 0.42, 0.5, glow(C.amber, 0.6), 0.04); g.add(b); return b; });
  // second example: 1,000 rps in chunks of 70 (one chunk = one server's usable capacity)
  const CW = 0.58, CX = (i) => 0.0 + i * CW + CW / 2;
  const chunks = Array.from({ length: 16 }, (_, i) => { const b = cell(i < 15 ? C.amber : C.violet, CW - 0.06, 0.5, 0.7, 0.5); at(b, CX(i), 0.3, 2.2); g.add(b); return b; });
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(3.2, 8.2, 15.5), V(3.2, 1.3, 0.6)]], 0.4);
    const rowOut = S(lt(3) - 0.2, lt(3) + 0.4, u);
    const tDrop = (i) => lt(2) + 0.4 + i * 0.28, land = (i) => S(tDrop(i) + 0.45, tDrop(i) + 0.6, u);
    const tSp = lt(2) + (lt(3) - lt(2)) * 0.55;
    sv.forEach((s, i) => pop(s, (i === 0 ? S(lt(1), lt(1) + 0.5, u) : i < 10 ? land(i) : S(tSp, tSp + 0.5, u)) * (1 - rowOut)));
    gauge.forEach((b, i) => { pop(b, (i === 0 ? S(lt(1) + 0.3, lt(1) + 0.8, u) : i < 10 ? land(i) : S(tSp, tSp + 0.5, u)) * (1 - rowOut)); });
    fill.forEach((b, i) => { const k = i === 0 ? S(lt(1) + 2.0, lt(1) + 2.8, u) : i < 10 ? land(i) : 0;
      const h = 0.6 * k; b.scale.set(1, Math.max(0.001, h), 1); b.position.set(xs(i), 1.15 + h / 2, 0); b.visible = h > 0.002 && rowOut < 0.99; });
    // the 3,000 rps bar splits into ten 300-rps pieces that drop into ten servers
    seg.forEach((b, i) => { const k = S(tDrop(i), tDrop(i) + 0.5, u); const vis = S(lt(0) + 1.2, lt(0) + 1.8, u) * (1 - land(i));
      b.position.set(xs(i), 3.6 - 2.15 * k, 0); b.scale.set(1, 1 - 0.3 * k, 1); pop(b, vis); b.scale.y = 1 - 0.3 * k; });
    fx("spawn", V(xs(10), 0.8, 0), u, tSp, { pal: "arcane", size: 1.0 }); // the N+1 spare joins
    // chunks: 14 full + a 0.3 stub, rounded up to a 15th, then one spare
    const cIn = (i) => S(lt(3) + 1.0 + i * 0.12, lt(3) + 1.4 + i * 0.12, u);
    const up = S(lt(3) + (lt(4) - lt(3)) * 0.62, lt(3) + (lt(4) - lt(3)) * 0.62 + 0.6, u);
    const zero = S(lt(4) + 2.4, lt(4) + 3.0, u);
    chunks.forEach((b, i) => { let k = cIn(i); if (i === 15) k = S(lt(4) - 1.6, lt(4) - 1.0, u);
      if (zero > 0 && i > 0 && i < 15) k *= 1 - zero;
      pop(b, k); if (i === 14) { const w = 0.3 + 0.7 * up; b.scale.x = k * w; b.position.x = CX(14) - (1 - w) * (CW - 0.06) / 2; tint(b, colLerp(C.red, C.amber, up), 0.5); }
      if (i === 15 && zero > 0) b.position.x = CX(15) - (CX(15) - CX(1)) * zero; });
    // labels
    label("peak: 3,000 rps", V(xs(4.5), 4.35, 0), "code amber", S(lt(0) + 1.4, lt(0) + 2.0, u) * (1 - land(9)));
    const g0 = S(lt(1) + 0.6, lt(1) + 1.2, u) * (1 - S(lt(2) + 0.2, lt(2) + 0.6, u));
    label("500 rps = 100%", V(xs(0) + 1.5, 2.15, 0), "small", g0);
    label("plan for 60% → 300 rps", V(xs(0) + 1.9, 1.5, 0), "small teal", S(lt(1) + 2.0, lt(1) + 2.6, u) * (1 - S(lt(2) + 0.2, lt(2) + 0.6, u)));
    const nAct = [...Array(10).keys()].filter((i) => (i === 0 ? u > lt(1) : land(i) > 0.5)).length;
    label(`${nAct} active × 300 = ${(nAct * 300).toLocaleString("en-US")} rps`, V(xs(4.5), 3.3, 0), "code teal", S(lt(2) + 0.6, lt(2) + 1.0, u) * (1 - rowOut));
    label("+1 spare (N+1) = 11", V(xs(10) - 0.3, -0.45, 0.9), "tag violet", S(tSp + 0.4, tSp + 0.9, u) * (1 - rowOut));
    label("1,000 rps ÷ 70 per server", V(4.6, 1.5, 2.2), "code amber", S(lt(3) + 1.2, lt(3) + 1.8, u) * (1 - zero));
    label(up > 0.5 ? "0.3 of a server → round up: 15" : "14 full + 0.3", V(CX(14), -0.55, 2.6), "tag " + (up > 0.5 ? "teal" : "red"), S(lt(3) + 3.2, lt(3) + 3.8, u) * (1 - zero));
    label("+1 spare = 16", V(CX(15) + 0.2, 1.45, 2.2), "small violet", S(lt(4) - 1.3, lt(4) - 0.8, u) * (1 - zero));
    label("0 rps → still 1 active + spares", V(2.4, 1.5, 2.2), "tag teal", zero);
    panel("usable = 500 × 60% = 300 rps", S(lt(1) + 1.8, lt(1) + 2.4, u) * (1 - S(lt(2) - 0.3, lt(2), u)));
    panel("usable = 500 × 60% = 300 rps\nactive = 3,000 / 300 = 10\ntotal  = 10 + 1 spare = 11", S(lt(2) - 0.3, lt(2), u) * (1 - S(lt(3) - 0.3, lt(3), u)));
    panel("usable = 100 × 70% = 70 rps\nactive = ceil(1,000 / 70)\n       = ceil(14.3) = 15\ntotal  = 15 + 1 spare = 16", S(lt(3) - 0.3, lt(3), u) * (1 - S(lt(4) - 0.3, lt(4), u)), "amber");
    panel("ceil with whole numbers:\n  ceil(a / b) = (a + b - 1) // b\nactive is at least 1\ntotal = active + spares", S(lt(4) - 0.3, lt(4), u), "teal");
    keyTag("Peak / usable capacity, + spares", S(lt(2) + 4.0, lt(2) + 4.8, u), "teal");
  } };
})();

lessonRun({
  course: "System design", n: 1, title: "Vertical vs horizontal scaling", color: C.teal,
  takeaway: "Scale up first; scale out with stateless servers; size for peak plus a spare.",
  beats: [
    { t: "Scale up vs scale out", scene: FILM[1] },
    { t: "What each one costs", scene: B2 },
    { t: "Make servers stateless", scene: B3 },
    { t: "Size for the peak", scene: B4 },
  ],
});
