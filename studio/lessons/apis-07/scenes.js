// Lesson video apis-07 · Idempotency. Beat 1 reuses the film's idempotency scene; beats 2-4 cover what the quiz,
// exercises, assignment and code problem test. Every frame is a pure function of (u, lt).
import { THREE, C, S, V, lerp, win, clamp, mat, glow, box, cyl, cell, at, glassBox, setOpacity, pop, tint, colLerp, server, dbCyl, packet,
  label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, laptop, envelope, fly, above, evenly } from "../../kits/apis/kit.js";

const DEF = (u) => camKeys(u, [[0, V(2.5, 5, 16), V(2.5, 2, 0)]], 0.4);
const panel = (text, a, cls = "") => screenLabel(text, 110, 290, "panel " + cls, a);
const coin = () => cyl(0.5, 0.16, mat(C.amber, { e: C.amber, ei: 0.5, r: 0.3 }));

// 2 · Timeouts are ambiguous; relative updates are not idempotent
const B2 = (() => {
  const g = new THREE.Group(), gA = new THREE.Group(), gB = new THREE.Group(); g.add(gA, gB);
  const lap = laptop(C.blue, 0.75); at(lap, 0.8, 0, 0); gA.add(lap);
  const sv = server(); at(sv, 8.6, 0, 0); gA.add(sv);
  const ZL = [-1.6, 1.6];
  const P = (z) => [V(1.4, 1.3, 0), V(4.8, 2.0, z), V(8.0, 1.3, 0)];
  const q = ZL.map(() => { const e = envelope(C.amber, 0.55); gA.add(e); return e; });
  const r = envelope(C.teal, 0.55); gA.add(r);
  const c1 = coin(); at(c1, 8.6, 2.3, 0); gA.add(c1);
  const ctr = [0, 1].map((i) => { const c = cell(i ? C.teal : C.red, 1.6, 1.2, 1.0, 0.4); at(c, i ? 7.4 : 2.6, 1.2, 0); gB.add(c); return c; });
  const pk = Array.from({ length: 6 }, (_, i) => { const p = packet(i < 3 ? C.red : C.teal, 0.3); gB.add(p); return p; });
  return { group: g, update(u, lt) {
    DEF(u);
    const aA = 1 - S(lt(3) - 0.4, lt(3) + 0.1, u), aB = S(lt(3) - 0.1, lt(3) + 0.4, u);
    setOpacity(gA, aA); setOpacity(gB, aB);
    // case 1: the request is lost on the way (top lane)
    const a = lt(1) + 0.3;
    const k1 = S(a, a + 1.0, u); q[0].position.copy(P(ZL[0])[0].clone().lerp(V(4.8, 2.0, ZL[0]), k1)); pop(q[0], S(a - 0.2, a, u) * (1 - S(a + 1.0, a + 1.2, u)));
    label("lost on the way", V(4.8, 2.9, ZL[0]), "small red", win(a + 1.0, lt(2) - 0.2, u) * aA);
    // case 2: processed, the response is lost (bottom lane)
    const b = lt(1) + 2.4;
    fly(q[1], u, P(ZL[1]), b, b + 1.0, 0.05);
    const paid = S(b + 1.0, b + 1.3, u); pop(c1, paid);
    label("charged ✓", V(8.6, 3.0, 0), "small amber", paid * aA);
    const k2 = S(b + 1.6, b + 2.4, u); r.position.copy(V(8.0, 1.3, 0).lerp(V(4.8, 2.0, ZL[1]), k2)); pop(r, S(b + 1.4, b + 1.6, u) * (1 - S(b + 2.4, b + 2.6, u)));
    fx("poof", V(4.8, 2.0, ZL[1]), u, b + 2.4, { size: 1.0 });   // the response is lost
    label("response lost", V(4.8, 2.9, ZL[1] + 0.6), "small red", win(b + 2.4, lt(2) - 0.2, u) * aA);
    label("timeout: which one happened?", V(1.2, 3.3, 0), "tag amber", S(b + 2.8, b + 3.4, u) * aA);
    label("every write must be safe to resend", V(4.8, 4.4, 0), "tag teal", S(lt(2) + 0.2, lt(2) + 0.8, u) * aA);
    // relative vs absolute updates
    const T = evenly(lt(3) + 2.2, lt(3) + 3.8, 2), T2 = evenly(lt(3) + 5.6, lt(3) + 7.4, 3);
    const n = T.filter((t) => u >= t + 0.7).length;
    label(String(5 + n), V(2.6, 1.2, 0.6), "num", aB); label("5", V(7.4, 1.2, 0.6), "num", aB);
    pk.forEach((p, i) => { if (i === 2) { pop(p, 0); return; } const t = i < 2 ? T[i] : T2[i - 3], x = i < 3 ? 2.6 : 7.4; fly(p, u, [V(x, 4.2, 0.3), V(x, 2.0, 0.3)], t, t + 0.7, 0); });
    label('PATCH {"op": "increment"} ×2', V(2.6, 3.0, 0.3), "code red", S(lt(3) + 1.6, lt(3) + 2.0, u) * aB);
    label('PATCH {"value": 5} ×3', V(7.4, 3.0, 0.3), "code teal", S(lt(3) + 5.0, lt(3) + 5.4, u) * aB);
    label("not idempotent", V(2.6, -0.2, 0.8), "tag red", S(T[1] + 0.8, T[1] + 1.3, u) * aB);
    label("idempotent", V(7.4, -0.2, 0.8), "tag teal", S(T2[2] + 0.8, T2[2] + 1.3, u) * aB);
    keyTag("A timeout can't tell you what happened", S(b + 3.2, b + 4.0, u) * (1 - S(lt(3) - 0.4, lt(3), u)), "amber");
  } };
})();

// 3 · The key store: key → (time, payload, id); replay, 422 on a different payload, forget after the TTL
const B3 = (() => {
  const g = new THREE.Group();
  const lap = laptop(C.blue, 0.75); at(lap, 1.0, 0, 0); g.add(lap);
  const store = glassBox(4.2, 2.6, 1.6, C.violet, 0.08); at(store, 8.0, 1.3, 0); g.add(store);
  const rows = [0, 1].map(() => { const c = cell(C.violet, 3.8, 0.55, 1.0, 0.45); g.add(c); return c; });
  const kc = cell(C.violet, 1.6, 0.4, 0.4, 0.7); g.add(kc);
  const A = V(1.5, 1.3, 0), B = V(5.7, 1.3, 0), P = [A, V(3.6, 2.4, 0), B], R = [...P].reverse();
  const E = Array.from({ length: 8 }, (_, i) => { const e = envelope(i % 2 ? C.teal : C.amber, 0.55); g.add(e); return e; });
  return { group: g, update(u, lt) {
    DEF(u);
    label("idempotency store", V(8.0, 3.0, 0), "small violet", S(0.6, 1.2, u));
    // the client mints one key for the operation
    const m0 = lt(0) + 2.4; pop(kc, S(m0, m0 + 0.5, u)); at(kc, 2.6, 2.6, 0.2);
    label("key k-81f2… (UUID)", V(2.6, 3.25, 0.2), "code violet", S(m0 + 0.2, m0 + 0.7, u));
    panel("key = timestamp        ✗ two clients collide\nkey = server request id ✗ new on every attempt\nkey = UUID per operation ✓ same on every retry",
      S(lt(1) - 0.2, lt(1) + 0.4, u) * (1 - S(lt(2) - 0.4, lt(2), u)), "violet");
    // exchanges: [request label, response label, response class, start]
    const X = [['POST · k-81f2 · "pay $10"', "201 · id 1", "teal", lt(2) + 0.3], ['retry · k-81f2 · "pay $10"', "201 · id 1 · replayed", "teal", lt(3) + 0.2],
      ['k-81f2 · "pay $99"', "422 · key reused", "red", lt(3) + 4.2], ['25 h later · k-81f2 · "pay $10"', "201 · id 2 (new)", "amber", lt(4) + 0.6]];
    X.forEach(([rq, rs, cls, t], i) => {
      label(rq, above(E[2 * i], 0.5), "code amber", fly(E[2 * i], u, P, t, t + 1.0, 0.05));
      label(rs, above(E[2 * i + 1], 0.5), "code " + cls, fly(E[2 * i + 1], u, R, t + 1.5, t + 2.5, 0.6));
    });
    // records
    const r1 = S(lt(2) + 1.3, lt(2) + 1.7, u), exp = S(lt(4) + 0.2, lt(4) + 0.6, u), r2 = S(lt(4) + 1.6, lt(4) + 2.0, u);
    at(rows[0], 8.0, 1.8, 0); pop(rows[0], r1 * (1 - exp)); at(rows[1], 8.0, 1.8, 0); pop(rows[1], r2);
    tint(rows[0], colLerp(C.violet, C.teal, win(lt(3) + 1.2, lt(3) + 2.4, u, 0.3)));
    label('k-81f2 · "pay $10" · id 1 · t 0', V(8.0, 1.8, 0.6), "code", r1 * (1 - exp));
    label('k-81f2 · "pay $10" · id 2 · t 25 h', V(8.0, 1.8, 0.6), "code", r2);
    label("TTL 24 h", V(8.0, 0.6, 0.9), "tag violet", S(lt(2) + 2.4, lt(2) + 3.0, u));
    fx("sparkle", A.clone().add(V(0, 0.4, 0)), u, lt(3) + 2.7, { pal: "teal", size: 1.0 });   // same answer, nothing charged twice
    label("nothing created", V(5.0, 4.4, 0), "tag red", win(lt(3) + 5.8, lt(4) - 0.2, u));
    label("expired → forgotten", V(8.0, 4.0, 0), "tag dim", win(lt(4) + 0.2, lt(4) + 3.6, u));
    keyTag("Same key + same payload = replay", S(lt(3) + 2.6, lt(3) + 3.4, u), "teal");
  } };
})();

// 4 · Two retries at once: check-then-act double charges; an atomic claim (unique index) does not
const B4 = (() => {
  const g = new THREE.Group();
  const ZS = [-1.7, 1.7];
  const svs = ZS.map((z, i) => { const s = server(); at(s, 2.6 + i * 1.2, 0, z); g.add(s); return s; });
  const db = dbCyl(C.blue, 0.9, 1.5); at(db, 8.6, 0, 0); g.add(db);
  const coins = [0, 1, 2].map(() => { const c = coin(); g.add(c); return c; });
  const pk = Array.from({ length: 7 }, (_, i) => { const p = packet(i % 2 ? C.violet : C.amber, 0.3); g.add(p); return p; });
  const tx = glassBox(2.8, 2.6, 2.4, C.teal, 0.1); at(tx, 8.6, 1.2, 0); g.add(tx);
  const S0 = (z) => V(z < 0 ? 3.2 : 4.4, 1.4, z), D = V(7.8, 1.2, 0);
  return { group: g, update(u, lt) {
    DEF(u);
    label("server 1", V(2.6, 2.4, ZS[0]), "small", S(0.6, 1.2, u)); label("server 2", V(4.6, 2.1, ZS[1]), "small", S(0.6, 1.2, u));
    label("retry · k-81f2", V(0.0, 1.6, ZS[0]), "code amber", win(lt(0) + 1.6, lt(1) + 0.2, u)); label("retry · k-81f2", V(0.0, 1.0, ZS[1]), "code amber", win(lt(0) + 1.6, lt(1) + 0.2, u));
    // check-then-act: both look, both miss, both charge
    const a = lt(1) + 0.2;
    [0, 1].forEach((i) => fly(pk[i], u, [S0(ZS[i]), D], a, a + 0.8, 0.05));
    label("key? → none", V(5.8, 2.6, 0), "small", win(a + 0.8, a + 2.2, u));
    [2, 3].forEach((i) => fly(pk[i], u, [S0(ZS[i - 2]), D], a + 2.0, a + 2.8, 0.05));
    const reset = S(lt(2) - 0.4, lt(2), u);
    [0, 1].forEach((i) => { const k = S(a + 2.8 + i * 0.2, a + 3.1 + i * 0.2, u) * (1 - reset); at(coins[i], 8.6, 1.7 + i * 0.2, 0); pop(coins[i], k); });
    tint(coins[1], C.red);
    fx("boom", V(8.6, 2.0, 0), u, a + 3.0, { size: 0.9 });   // the customer is charged twice
    label("charged twice", V(8.6, 3.0, 0), "tag red", S(a + 3.0, a + 3.5, u) * (1 - reset));
    // atomic claim: INSERT under a unique index; one wins, the other waits and replays
    const b = lt(2) + 0.2;
    label("INSERT k-81f2", above(pk[4], 0.45), "code violet", fly(pk[4], u, [S0(ZS[0]), D], b, b + 0.8, 0.05));
    label("INSERT k-81f2", above(pk[5], 0.45), "code violet", fly(pk[5], u, [S0(ZS[1]), D], b + 0.1, b + 0.9, 0.05));
    label("✓ won", V(6.3, 2.5, ZS[0]), "tag teal", S(b + 1.0, b + 1.4, u) * (1 - S(lt(3) - 0.3, lt(3), u)));
    label("duplicate key → wait", V(5.6, 0.8, ZS[1] + 0.4), "tag amber", S(b + 1.2, b + 1.6, u) * (1 - S(lt(3) - 0.3, lt(3), u)));
    const c2 = S(b + 2.0, b + 2.3, u); at(coins[2], 8.6, 1.7, 0); pop(coins[2], c2);
    label("charged once", V(8.6, 3.0, 0), "tag teal", S(b + 2.2, b + 2.6, u));
    label("replay receipt #1", above(pk[6], 0.45), "code teal", fly(pk[6], u, [D, S0(ZS[1])], b + 3.6, b + 4.4, 0.8));
    // one transaction: the key record and the charge commit together
    setOpacity(tx, S(lt(3) + 0.4, lt(3) + 1.0, u) + 0.001);
    label("one transaction: key + charge", V(8.6, 4.2, 0), "tag teal", S(lt(3) + 0.6, lt(3) + 1.2, u));
    label("both commit, or neither", V(8.6, -0.4, 1.6), "small teal", S(lt(3) + 1.8, lt(3) + 2.4, u));
    keyTag("Claim the key atomically", S(b + 2.6, b + 3.4, u), "teal");
  } };
})();

lessonRun({
  course: "APIs", n: 7, title: "Idempotency", color: C.teal,
  takeaway: "Retry with one key per operation; replay the first answer; claim keys atomically.",
  beats: [
    { t: "Safe retries", scene: FILM[7] },
    { t: "Ambiguous timeouts", scene: B2 },
    { t: "The key store", scene: B3 },
    { t: "Two retries at once", scene: B4 },
  ],
});
