// Lesson video apis-10 · Authentication. Beat 1 reuses the film's authentication scene; beats 2-4 cover what the quiz,
// exercises, assignment and code problem test. Every frame is a pure function of (u, lt).
import { THREE, C, S, V, lerp, win, clamp, mat, glow, box, sph, cell, at, glassBox, setOpacity, pop, tint, colLerp, server, dbCyl, packet,
  label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, laptop, envelope, person, lock, fly, above, evenly } from "../../kits/apis/kit.js";

const DEF = (u) => camKeys(u, [[0, V(2.5, 5, 16), V(2.5, 2, 0)]], 0.4);
const panel = (text, a, cls = "") => screenLabel(text, 110, 290, "panel " + cls, a);

// 2 · Where credentials go: the Authorization header, never the URL; 401 + WWW-Authenticate; 401 vs 403
const B2 = (() => {
  const g = new THREE.Group();
  const env = envelope(C.amber, 2.0); at(env, 0.6, 1.6, 0); g.add(env);
  const hdr = box(5.2, 0.5, 0.1, mat(C.teal, { e: C.teal, ei: 0.35, r: 0.4 }), 0.05); at(hdr, 1.6, 3.2, 0); g.add(hdr);
  const SINK = ["server log", "proxy log", "browser history", "Referer"];
  const sinks = SINK.map((_, i) => { const c = cell(C.red, 2.0, 0.7, 1.0, 0.35); at(c, 8.4, 4.0 - i * 1.0, 0); g.add(c); return c; });
  const copies = SINK.map(() => { const p = packet(C.red, 0.3); g.add(p); return p; });
  const r401 = envelope(C.red, 0.6); g.add(r401);
  const doors = [0, 1].map((i) => { const d = glassBox(1.8, 2.6, 0.3, i ? C.amber : C.red, 0.15); at(d, 5.4 + i * 3.2, 1.3, 0); g.add(d); return d; });
  return { group: g, update(u, lt) {
    DEF(u);
    const ph2 = 1 - S(lt(3) - 0.4, lt(3), u);
    pop(env, S(lt(0) + 1.0, lt(0) + 1.6, u) * ph2); pop(hdr, S(lt(0) + 2.4, lt(0) + 3.0, u) * ph2);
    label("Authorization: Bearer eyJhbGciOi…", V(1.6, 3.2, 0.15), "code", S(lt(0) + 2.6, lt(0) + 3.2, u) * ph2);
    label("scheme · credentials", V(1.6, 4.0, 0), "small teal", S(lt(0) + 3.4, lt(0) + 4.0, u) * (1 - S(lt(1), lt(1) + 0.4, u)));
    // a key in the URL is copied everywhere
    const a = lt(1) + 0.4;
    label("GET /data?api_key=abc123", V(1.6, 4.4, 0), "code red", S(a, a + 0.5, u) * (1 - S(lt(2) - 0.3, lt(2), u)));
    sinks.forEach((c, i) => { const t = a + 2.4 + i * 1.6; pop(c, S(t + 0.6, t + 0.9, u) * ph2); label(SINK[i] + ": abc123", V(8.4, 4.0 - i * 1.0, 0.55), "code red", S(t + 0.7, t + 1.0, u) * ph2);
      fly(copies[i], u, [V(1.6, 4.2, 0), V(5.0, 4.6, 0.3), V(7.3, 4.0 - i * 1.0, 0.3)], t, t + 0.7, 0); });
    // missing credentials → 401 + WWW-Authenticate
    const b = lt(2) + 0.4;
    label("401 · WWW-Authenticate: Bearer", above(r401, 0.5), "code red", fly(r401, u, [V(6.6, 0.3, 1.4), V(4.0, 0.8, 1.4), V(1.0, 0.6, 1.2)], b + 1.0, b + 2.2, 1.6));
    label("no Authorization header", V(4.0, 0.0, 1.0), "small", S(b, b + 0.5, u) * ph2);
    // 401 vs 403
    doors.forEach((d, i) => setOpacity(d, S(lt(3) + 0.2 + i * 1.6, lt(3) + 0.8 + i * 1.6, u) + 0.001));
    label("401 · who are you?", V(5.4, 3.0, 0), "tag red", S(lt(3) + 0.4, lt(3) + 1.0, u));
    label("403 · I know you, but no", V(8.6, 3.0, 0), "tag amber", S(lt(3) + 2.0, lt(3) + 2.6, u));
    label("authentication", V(5.4, -0.4, 0.6), "small", S(lt(3) + 3.4, lt(3) + 4.0, u)); label("then authorisation", V(8.6, -0.4, 0.6), "small", S(lt(3) + 3.8, lt(3) + 4.4, u));
    keyTag("Credentials never go in URLs", S(a + 7.6, a + 8.4, u), "red");
  } };
})();

// 3 · Basic is base64 (decode it); parse rules; Bearer tokens are whoever-holds-it
const B3 = (() => {
  const g = new THREE.Group(), gA = new THREE.Group(), gB = new THREE.Group(); g.add(gA, gB);
  const chip = cell(C.amber, 4.6, 0.55, 0.6, 0.45); gA.add(chip);
  const dec = cell(C.violet, 2.6, 1.0, 1.2, 0.45); at(dec, 6.6, 1.0, 0); gA.add(dec);
  const spy = person(C.red, 0.8); at(spy, 9.6, 0, 0.6); gA.add(spy);
  const tun = glassBox(9.0, 1.4, 1.4, C.teal, 0.1); at(tun, 5.0, 3.6, 0); gA.add(tun);
  const tok = cell(C.teal, 1.8, 0.45, 0.6, 0.6); gB.add(tok);
  const thief = person(C.red, 0.8); at(thief, 3.2, 0, 1.0); gB.add(thief);
  const sv = server(); at(sv, 8.8, 0, 0); gB.add(sv);
  const p1 = packet(C.teal, 0.3); gB.add(p1);
  const life = cell(C.amber, 1, 0.3, 0.5, 0.6); gB.add(life);
  return { group: g, update(u, lt) {
    DEF(u);
    const aA = 1 - S(lt(3) - 0.4, lt(3) + 0.1, u), aB = S(lt(3) - 0.1, lt(3) + 0.4, u);
    setOpacity(gA, aA); setOpacity(gB, aB);
    // the header flies into the decoder and comes out readable
    const k = S(lt(1) + 1.6, lt(1) + 2.8, u);
    at(chip, lerp(2.2, 6.6, k), lerp(3.6, 1.0, k), 0.3); pop(chip, S(lt(0) + 1.4, lt(0) + 2.0, u) * (1 - S(lt(1) + 2.6, lt(1) + 2.9, u)));
    label("Authorization: Basic YWxpY2U6czNjcmV0", chip.position.clone().add(V(0, 0, 0.4)), "code", chip.visible ? aA : 0);
    pop(dec, S(lt(1) + 0.2, lt(1) + 0.6, u)); label("base64 decode", V(6.6, 2.0, 0), "small violet", S(lt(1) + 0.3, lt(1) + 0.8, u) * aA);
    label('"alice:s3cret"', V(6.6, -0.2, 0.9), "code red", S(lt(1) + 3.0, lt(1) + 3.4, u) * aA);
    label("anyone can decode it", V(9.6, 2.0, 0.6), "tag red", S(lt(1) + 3.4, lt(1) + 4.0, u) * aA * (1 - S(lt(1) + 5.6, lt(1) + 6.2, u)));
    setOpacity(tun, S(lt(1) + 5.6, lt(1) + 6.4, u) * aA + 0.001);
    label("TLS: nobody on the wire sees it", V(5.0, 4.6, 0), "tag teal", S(lt(1) + 6.0, lt(1) + 6.6, u) * aA);
    panel('"basic  YWxpY2U6czNjcmV0"\n1 split at the first space\n2 scheme: ignore case → basic\n3 base64: A–Z a–z 0–9 + / =, length % 4 = 0\n4 "a:b:c" → user "a", password "b:c"',
      S(lt(2) - 0.1, lt(2) + 0.5, u) * aA, "violet");
    // Bearer: whoever holds it
    at(tok, 3.2, 2.2, 1.0); pop(tok, S(lt(3) + 0.4, lt(3) + 0.9, u));
    label("Bearer token", V(3.2, 2.8, 1.0), "small teal", S(lt(3) + 0.6, lt(3) + 1.1, u) * aB);
    label("works for whoever holds it", above(p1, 0.45), "code red", fly(p1, u, [V(3.6, 1.6, 1.0), V(6.2, 2.2, 0.6), V(8.2, 1.3, 0)], lt(3) + 1.6, lt(3) + 2.8, 0.6) * aB);
    const lk = S(lt(3) + 3.6, lt(3) + 4.0, u) * (1 - S(lt(3) + 4.2, lt(3) + 7.5, u));
    life.scale.x = Math.max(0.001, 2.4 * lk); life.position.set(2.0 + life.scale.x / 2, 3.6, 1.0); life.visible = lk > 0.01;
    label("short-lived · refresh for a new one", V(3.2, 4.3, 1.0), "small amber", S(lt(3) + 3.6, lt(3) + 4.2, u) * aB);
    keyTag("Base64 is not encryption", S(lt(1) + 3.4, lt(1) + 4.2, u) * aA, "red");
  } };
})();

// 4 · API keys: hash at rest, show once, prefix; rotate with overlap; mTLS between services
const B4 = (() => {
  const g = new THREE.Group(), gA = new THREE.Group(), gB = new THREE.Group(); g.add(gA, gB);
  const app = laptop(C.blue, 0.7); at(app, 0.4, 0, 0); gA.add(app);
  const db = dbCyl(C.blue, 0.8, 1.3); at(db, 8.8, 0, 0); gA.add(db);
  const keys = [0, 1].map((i) => { const c = cell(i ? C.teal : C.amber, 2.4, 0.45, 0.6, 0.6); at(c, 4.6, 3.2 - i * 1.0, 0); gA.add(c); return c; });
  const A = server(C.violet); at(A, 1.6, 0, 0); gB.add(A); const B = server(C.violet); at(B, 8.2, 0, 0); gB.add(B);
  const cA = box(1.2, 0.8, 0.06, mat(0xe8eef2, { e: 0xe8eef2, ei: 0.15 }), 0.04), cB = cA.clone(); gB.add(cA, cB);
  return { group: g, update(u, lt) {
    DEF(u);
    const aA = 1 - S(lt(3) - 0.4, lt(3) + 0.1, u), aB = S(lt(3) - 0.1, lt(3) + 0.4, u);
    setOpacity(gA, aA); setOpacity(gB, aB);
    label("the app (not a person)", V(0.4, -0.4, 0.8), "small", S(lt(0) + 1.6, lt(0) + 2.2, u) * aA);
    pop(keys[0], S(lt(0) + 2.4, lt(0) + 2.9, u));
    label("key_7f3a9c2e… (shown once)", V(4.6, 3.2, 0.35), "code", S(lt(0) + 2.6, lt(0) + 3.1, u) * aA * (1 - S(lt(2) + 5.6, lt(2) + 6.0, u)));
    // hashed at rest
    label("stored: prefix key_7f3a + sha256 hash", V(8.8, 1.8, 0.6), "code teal", S(lt(1) + 0.6, lt(1) + 1.2, u) * aA);
    label("a leaked DB leaks no usable keys", V(8.8, -0.4, 0.8), "small teal", S(lt(1) + 2.0, lt(1) + 2.6, u) * aA);
    // rotation with overlap
    const r = lt(2) + 2.2; pop(keys[1], S(r, r + 0.5, u));
    label("key_b41d05aa… (new)", V(4.6, 2.2, 0.35), "code teal", S(r + 0.2, r + 0.7, u) * aA);
    label("both valid", V(4.6, 4.1, 0), "tag teal", win(r + 1.0, r + 3.4, u) * aA);
    const rv = S(lt(2) + 5.6, lt(2) + 6.0, u); pop(keys[0], S(lt(0) + 2.4, lt(0) + 2.9, u) * (1 - rv));
    fx("poof", V(4.6, 3.2, 0.3), u, lt(2) + 5.6, { size: 1.0 });   // the old key is revoked
    label("scopes: workouts:read", V(1.4, 2.6, 0), "small violet", S(lt(2) + 0.2, lt(2) + 0.8, u) * aA);
    // mutual TLS: both sides show a certificate
    const m0 = lt(3) + 0.8, kA = S(m0, m0 + 1.4, u), kB = S(m0 + 1.6, m0 + 3.0, u);
    cA.position.copy(V(2.4, 2.6, 0).lerp(V(7.4, 2.6, 0), kA)); pop(cA, S(m0 - 0.3, m0, u) * (1 - S(m0 + 1.5, m0 + 1.7, u)));
    cB.position.copy(V(7.4, 3.4, 0).lerp(V(2.4, 3.4, 0), kB)); pop(cB, S(m0 + 1.3, m0 + 1.6, u) * (1 - S(m0 + 3.1, m0 + 3.3, u)));
    label("cert: orders-svc", cA.position.clone().add(V(0, 0.7, 0)), "code", cA.visible ? aB : 0);
    label("cert: billing-svc", cB.position.clone().add(V(0, 0.7, 0)), "code", cB.visible ? aB : 0);
    label("orders-svc", V(1.6, -0.4, 0.8), "small violet", aB); label("billing-svc", V(8.2, -0.4, 0.8), "small violet", aB);
    fx("sparkle", V(4.9, 3.0, 0), u, m0 + 3.2, { pal: "teal", size: 1.2 });   // both sides verified
    label("both verified ✓", V(4.9, 1.4, 0), "tag teal", S(m0 + 3.2, m0 + 3.8, u));
    keyTag("Hash keys · rotate with overlap", S(lt(2) + 6.0, lt(2) + 6.8, u) * aA, "teal");
  } };
})();

lessonRun({
  course: "APIs", n: 10, title: "Authentication", color: C.teal,
  takeaway: "Credentials in the Authorization header, TLS always, short tokens, hashed and rotated keys.",
  beats: [
    { t: "Keys, cookies, tokens", scene: FILM[10] },
    { t: "Where credentials go", scene: B2 },
    { t: "Basic and Bearer", scene: B3 },
    { t: "Keys and certificates", scene: B4 },
  ],
});
