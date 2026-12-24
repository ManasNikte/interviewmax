// Lesson video apis-08 · Statelessness. Beat 1 reuses the film's sticky-vs-stateless scene; beats 2-4 cover what the
// quiz, exercises, assignment and code problem test. Every frame is a pure function of (u, lt).
import { THREE, C, S, V, lerp, win, clamp, mat, glow, box, sph, cell, at, glassBox, setOpacity, pop, tint, colLerp, server, dbCyl, packet,
  pathAt, label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, laptop, envelope, person, lock, fly, above, evenly } from "../../kits/apis/kit.js";

const DEF = (u) => camKeys(u, [[0, V(2.5, 5, 16), V(2.5, 2, 0)]], 0.4);
const panel = (text, a, cls = "") => screenLabel(text, 110, 290, "panel " + cls, a);

// 2 · Where state lives: sticky memory → token, shared store, client
const B2 = (() => {
  const g = new THREE.Group();
  const lap = laptop(C.blue, 0.7); at(lap, -0.8, 0, 0); g.add(lap);
  const lb = cell(C.violet, 1.0, 1.0, 1.0, 0.6); at(lb, 2.2, 1.0, 0); g.add(lb);
  const ZS = [-1.8, 0, 1.8], SX = [5.2, 6.4, 7.6];
  const svs = ZS.map((z, i) => { const s = server(); at(s, SX[i], 0, z); g.add(s); return s; });
  const mem = [0, 1, 2].map((i) => { const m = sph(0.22, glow(C.pink, 1.1)); at(m, 4.8 + i * 0.4, 2.15, -1.8); g.add(m); return m; });
  const redis = dbCyl(C.red, 0.8, 1.3); at(redis, 10.0, 0, -1.4); g.add(redis);
  const pk = Array.from({ length: 10 }, () => { const p = new THREE.Group(); p.add(packet(C.amber, 0.42)); const t = cell(C.teal, 0.22, 0.22, 0.22, 0.8); t.position.y = 0.28; p.add(t); g.add(p); return p; });
  const sticky = Array.from({ length: 4 }, () => { const p = packet(C.amber, 0.42); g.add(p); return p; });
  return { group: g, update(u, lt) {
    DEF(u);
    label("load balancer", V(2.2, 2.0, 0), "small violet", S(0.6, 1.2, u));
    // sticky: every request to server 1, which holds the sessions
    const crash = S(lt(1) + 2.6, lt(1) + 3.0, u), back = S(lt(2) - 0.2, lt(2) + 0.4, u);
    sticky.forEach((p, j) => {
      const per = 3.2, t = 0.8 + j * 0.8 + Math.floor((u - 0.8 - j * 0.8) / per) * per, k = (u - t) / 1.2;
      p.position.copy(pathAt([V(-0.3, 1.3, 0), V(2.2, 1.6, 0), V(4.6, 2.0, -1.8)], k)); pop(p, u > 0.8 + j * 0.8 && t < lt(1) + 2.4 && k <= 1 ? 1 : 0);
    });
    mem.forEach((m) => pop(m, (1 - crash) * (1 - back)));
    label("sessions in memory", V(5.2, 3.0, -1.8), "small violet", S(lt(0) + 0.8, lt(0) + 1.4, u) * (1 - crash));
    label("overloaded", V(5.2, 3.0, -1.8), "tag red", win(lt(1) + 0.3, lt(1) + 2.6, u));
    label("idle", V(6.4, 2.4, 0), "small dim", win(lt(1) + 0.3, lt(2), u)); label("idle", V(7.6, 2.4, 1.8), "small dim", win(lt(1) + 0.3, lt(2), u));
    fx("boom", V(5.2, 1.4, -1.8), u, lt(1) + 2.6, { size: 1.0 });   // the server crashes, its sessions are gone
    pop(svs[0], 1 - crash * (1 - back));
    label("crash → everyone logged out", V(4.6, 4.2, -2.0), "tag red", win(lt(1) + 2.8, lt(2) + 0.2, u));
    // the pieces of state move out
    const r = S(lt(2) + 3.0, lt(2) + 3.6, u); pop(redis, r);
    label("shared store · cart:42", V(10.0, 1.9, -1.4), "small red", r);
    label("token: user 42 (signed)", V(-0.8, 3.0, 0), "code teal", S(lt(2) + 1.4, lt(2) + 2.0, u));
    label("cursor · Idempotency-Key", V(-0.8, 3.7, 0), "code violet", S(lt(3) + 0.4, lt(3) + 1.0, u));
    // stateless: requests spread over every server; one restarts and nobody notices
    const s0 = lt(3) + 1.6, rs = S(lt(4) + 1.6, lt(4) + 2.0, u) * (1 - S(lt(4) + 3.2, lt(4) + 3.6, u));
    pk.forEach((p, i) => { const t = s0 + i * 0.9, down = t + 1.2 > lt(4) + 1.4 && t + 1.2 < lt(4) + 3.8; fly(p, u, [V(-0.3, 1.3, 0), V(2.2, 1.6, 0), (() => { const j = down ? [0, 2][i % 2] : i % 3; return V(SX[j] - 0.6, 2.0, ZS[j]); })()], t, t + 1.2, 0); });
    pop(svs[1], 1 - rs);
    fx("spawn", V(6.4, 1.0, 0), u, lt(4) + 3.0, { size: 0.9 });   // the restarted instance comes back empty, and that's fine
    label("restart · nobody notices", V(6.4, 3.1, 0), "tag teal", S(lt(4) + 1.8, lt(4) + 2.4, u));
    keyTag("State lives in tokens or shared stores", S(lt(2) + 3.6, lt(2) + 4.4, u), "teal");
  } };
})();

// 3 · Signed tokens: recompute, compare, then check expiry
const B3 = (() => {
  const g = new THREE.Group();
  const PX = [3.4, 5.2, 7.0, 9.2], W = [1.6, 1.8, 1.6, 2.0];
  const parts = PX.map((x, i) => { const c = cell(i === 3 ? C.violet : C.blue, W[i], 0.6, 0.8, 0.4); at(c, x, 3.7, 0); g.add(c); return c; });
  const vault = lock(C.amber, 0.9); at(vault, 3.4, 1.0, 0); g.add(vault);
  const mach = cell(C.teal, 2.6, 1.0, 1.2, 0.45); at(mach, 6.2, 1.2, 0); g.add(mach);
  const out = cell(C.teal, 2.0, 0.6, 0.8, 0.5); g.add(out);
  const steps = [0, 1, 2].map((i) => { const c = cell(C.amber, 3.6, 0.55, 0.8, 0.4); at(c, 6.2, 2.4 - i * 0.8, 1.6); g.add(c); return c; });
  return { group: g, update(u, lt) {
    DEF(u);
    const tam = S(lt(2) + 0.4, lt(2) + 0.9, u), order = S(lt(3) - 0.3, lt(3) + 0.2, u);
    const V0 = ["bob", tam > 0.5 ? "admin" : "user", "2000", "18507"], LB = ["user", "role", "exp", "sig"];
    parts.forEach((c, i) => { pop(c, S(lt(0) + 1.4 + i * 0.4, lt(0) + 1.9 + i * 0.4, u)); label(V0[i], V(PX[i], 3.7, 0.5), "num s", S(lt(0) + 1.6 + i * 0.4, lt(0) + 2.1 + i * 0.4, u)); label(LB[i], V(PX[i], 4.4, 0), "small", S(lt(0) + 1.6 + i * 0.4, lt(0) + 2.1 + i * 0.4, u)); });
    tint(parts[1], colLerp(C.blue, C.red, tam));
    label("|", V(4.25, 3.7, 0.5), "num s", S(lt(0) + 2.0, lt(0) + 2.4, u)); label("|", V(6.1, 3.7, 0.5), "num s", S(lt(0) + 2.4, lt(0) + 2.8, u)); label(".", V(8.0, 3.7, 0.5), "num s", S(lt(0) + 2.8, lt(0) + 3.2, u));
    // recompute: payload + secret → checksum → compare
    const a = lt(1) + 0.4, b = lt(2) + 1.4;
    const runA = win(a, lt(2) + 0.2, u), runB = win(b, lt(3) - 0.2, u);
    [vault, mach].forEach((o) => pop(o, S(a - 0.4, a, u) * (1 - order)));
    label("secret: s3cret", V(3.4, 2.2, 0), "small amber", S(a - 0.3, a + 0.2, u) * (1 - order));
    label("checksum(payload + secret)", V(6.2, 1.2, 0.7), "code", S(a, a + 0.5, u) * (1 - order));
    const kA = S(a + 1.0, a + 2.0, u), kB = S(b + 0.4, b + 1.4, u), k = u < b ? kA : kB;
    at(out, 9.2, lerp(1.2, 2.7, k), 0.3); pop(out, (u < b ? S(a + 0.9, a + 1.1, u) * runA : S(b + 0.3, b + 0.5, u) * runB));
    tint(out, u < b ? C.teal : C.red);
    label(u < b ? "18507 ✓" : "20251 ≠ 18507", V(9.2, lerp(1.2, 2.7, k), 0.8), "code " + (u < b ? "teal" : "red"), out.visible ? 1 : 0);
    label("match → trust the claims · no DB lookup", V(6.2, -0.3, 1.4), "tag teal", S(a + 2.2, a + 2.8, u) * (1 - S(lt(2) + 0.2, lt(2) + 0.6, u)));
    fx("boom", V(9.2, 2.7, 0.3), u, b + 1.4, { size: 0.9 });   // tampered token rejected
    label("bad signature · rejected", V(6.2, -0.3, 1.4), "tag red", S(b + 1.5, b + 2.0, u) * (1 - order));
    // the order of checks
    const Q = ["1  well-formed?  → else malformed", "2  signature?  → else bad signature", "3  now ≥ exp?  → expired"];
    steps.forEach((c, i) => { const s = S(lt(3) + 0.6 + i * 1.3, lt(3) + 1.0 + i * 1.3, u); pop(c, s); label(Q[i], V(6.2, 2.4 - i * 0.8, 2.1), "code", s); });
    label("now = 2000 → expired", V(6.2, -0.1, 2.1), "tag amber", S(lt(3) + 5.6, lt(3) + 6.2, u) * (1 - S(lt(4) - 0.3, lt(4), u)));
    panel('"j.doe|user|2000.22402"\nsplit at the LAST "."\n→ "j.doe|user|2000" · "22402"', S(lt(4) - 0.1, lt(4) + 0.5, u), "violet");
    keyTag("Verify before you trust a claim", S(b + 2.0, b + 2.8, u), "red");
  } };
})();

// 4 · Revocation: short access tokens + refresh tokens; logout; a denylist
const B4 = (() => {
  const g = new THREE.Group();
  const thief = person(C.red, 0.8); at(thief, 1.2, 0, 1.4); g.add(thief);
  const user = person(C.blue, 0.8); at(user, -0.8, 0, -1.6); g.add(user);
  const sv = server(); at(sv, 8.6, 0, 0); g.add(sv);
  const life = cell(C.amber, 1, 0.3, 0.5, 0.6); g.add(life);
  const refr = cell(C.violet, 1.6, 0.5, 0.6, 0.6); at(refr, -0.8, 2.3, -1.6); g.add(refr);
  const deny = cell(C.red, 2.4, 0.7, 1.0, 0.45); at(deny, 8.6, 2.6, 0); g.add(deny);
  const st = Array.from({ length: 4 }, () => { const p = packet(C.red, 0.32); g.add(p); return p; });
  return { group: g, update(u, lt) {
    DEF(u);
    label("user", V(-0.8, -0.4, -1.6), "small", S(lt(0) + 1.2, lt(0) + 1.8, u));
    label("stolen token", V(1.2, 2.0, 1.4), "small red", S(lt(0) + 1.2, lt(0) + 1.8, u));
    // the stolen token keeps working until its expiry
    const T = [lt(0) + 2.0, lt(0) + 3.2, lt(0) + 4.4];
    T.forEach((t, i) => fly(st[i], u, [V(1.7, 1.2, 1.4), V(4.8, 1.8, 1.0), V(8.0, 1.3, 0)], t, t + 0.9, 0));
    label("200 · 200 · 200", V(5.0, 3.0, 1.2), "code amber", S(T[2] + 0.9, T[2] + 1.3, u) * (1 - S(lt(1) - 0.2, lt(1) + 0.2, u)));
    // a short lifetime
    const L0 = lt(1) + 0.4, lk = S(L0, L0 + 0.8, u) * (1 - S(L0 + 1.6, L0 + 5.0, u));
    life.scale.x = Math.max(0.001, 3.0 * lk); life.position.set(3.4 + life.scale.x / 2, 4.2, 0); life.visible = lk > 0.01;
    label("access token · 15 min", V(4.9, 4.8, 0), "small amber", S(L0, L0 + 0.5, u) * (1 - S(lt(2) - 0.3, lt(2), u)));
    pop(refr, S(L0 + 2.2, L0 + 2.6, u) * (1 - S(lt(2) + 0.6, lt(2) + 1.0, u)));
    label("refresh token → new access token", V(-0.8, 3.0, -1.6), "small violet", S(L0 + 2.4, L0 + 3.0, u) * (1 - S(lt(2) + 0.6, lt(2) + 1.0, u)));
    // logout deletes the refresh token
    fx("poof", V(-0.8, 2.3, -1.6), u, lt(2) + 0.6, { size: 1.0 });
    label("logout: refresh token deleted", V(-0.8, 3.0, -1.6), "tag violet", S(lt(2) + 0.8, lt(2) + 1.4, u));
    // revoke now: a denylist checked on every request, until the token would have expired anyway
    const d0 = lt(2) + 2.4; pop(deny, S(d0, d0 + 0.5, u));
    label("denylist: token 7f3a until exp", V(8.6, 3.5, 0), "code red", S(d0 + 0.2, d0 + 0.7, u));
    fly(st[3], u, [V(1.7, 1.2, 1.4), V(4.8, 1.8, 1.0), V(8.0, 1.3, 0)], d0 + 1.4, d0 + 2.3, 0);
    fx("boom", V(8.0, 1.3, 0), u, d0 + 2.3, { size: 0.8 });   // the revoked token is refused at once
    label("401 · revoked", V(5.0, 3.0, 1.2), "code red", S(d0 + 2.4, d0 + 2.9, u));
    label("a little state, on purpose", V(8.6, -0.4, 1.2), "tag amber", S(d0 + 3.2, d0 + 3.8, u));
    keyTag("Short-lived tokens + refresh", S(L0 + 3.0, L0 + 3.8, u), "violet");
  } };
})();

lessonRun({
  course: "APIs", n: 8, title: "Statelessness", color: C.teal,
  takeaway: "Every request self-contained, state in tokens or shared stores, tokens verified and short.",
  beats: [
    { t: "Any server can answer", scene: FILM[8] },
    { t: "Where state lives", scene: B2 },
    { t: "Signed tokens", scene: B3 },
    { t: "Revoking tokens", scene: B4 },
  ],
});
