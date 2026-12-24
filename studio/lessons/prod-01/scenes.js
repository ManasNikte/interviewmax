// Lesson video prod-01 · Authentication. Beat 1 reuses the film's Authentication scene; beats 2-5 cover the rest of what
// the quiz, exercises, assignment and the code problem test. Every frame is a pure function of (u, lt).
import { THREE, C, S, win, V, lerp, clamp, mat, glow, box, at, glassBox, setOpacity, pop, tint, colLerp, cell, dbCyl, server,
  packet, pad, label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, laptop, crate, fly, arc, orb } from "../../kits/prod/kit.js";

const CAM = (u, x = 3.2) => camKeys(u, [[0, V(x, 6.4, 15.5), V(x, 1.7, 0)]], 0.35);
const panel = (text, a, cls = "") => screenLabel(text, 110, 290, "panel " + cls, a);
// a horizontal bar that grows from x0 to the right (k = length in world units)
function hbar(color, h = 0.34) { const b = box(1, h, 0.3, glow(color, 0.8), 0.04); b.userData.set = (x0, y, len) => { b.scale.x = Math.max(0.01, len); b.position.set(x0 + len / 2, y, 0); }; return b; }
// a row of character cells
function charRow(g, str, x0, y, color, w = 0.62) {
  return [...str].map((ch, i) => { const c = cell(color, w * 0.9, 0.62, 0.4, 0.35); at(c, x0 + i * w, y, 0); g.add(c); return { c, ch }; });
}
const spinner = (color) => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.07, 12, 48), glow(color, 0.9)); return r; };

// 2 · Why slow: a fast hash lets a GPU try billions of guesses; a slow hash allows ten; the salt beats rainbow tables
const B2 = (() => {
  const g = new THREE.Group();
  const gpu = crate(C.red, 1.6, 0.8, 0.9); at(gpu, 2.0, 2.6, 0); g.add(gpu);
  const cpu = crate(C.blue, 1.6, 0.8, 0.9); at(cpu, 2.0, 0.2, 0); g.add(cpu);
  const fast = glassBox(1.5, 1.2, 1.2, C.red, 0.12); at(fast, 7.6, 3.0, 0); g.add(fast);
  const slow = glassBox(1.5, 1.2, 1.2, C.violet, 0.12); at(slow, 7.6, 0.6, 0); g.add(slow);
  const sp1 = spinner(C.red), sp2 = spinner(C.violet); at(sp1, 7.6, 3.0, 0); at(sp2, 7.6, 0.6, 0); g.add(sp1, sp2);
  const fastP = Array.from({ length: 14 }, () => { const p = packet(C.red, 0.2); g.add(p); return p; });
  const slowP = Array.from({ length: 3 }, () => { const p = packet(C.amber, 0.26); g.add(p); return p; });
  const h1 = packet(C.amber, 0.34), h2 = packet(C.teal, 0.34); g.add(h1, h2);
  return { group: g, update(u, lt) {
    CAM(u, 4.2);
    const lanes = 1 - 0.8 * S(lt(3) - 0.4, lt(3) + 0.3, u);
    [gpu, cpu, fast, slow, sp1, sp2].forEach((o) => setOpacity(o, S(0.6, 1.4, u) * lanes));
    // fast lane: a dense stream from lt(1)
    const f0 = lt(1) + 0.3;
    fastP.forEach((p, i) => { const per = 0.5, k = ((u - f0 - i * per / fastP.length) % per) / per; fly(p, [V(2.9, 3.0, 0), V(6.8, 3.0, 0)], u > f0 + i * per / fastP.length && u < lt(3) ? k : -1); });
    sp1.rotation.x = u * (u > f0 ? 9 : 0.5); sp1.rotation.y = u * 0.6;
    // slow lane: one guess at a time, each a long spin
    const s0 = lt(2) + 0.2;
    slowP.forEach((p, i) => fly(p, [V(2.9, 0.6, 0), V(6.8, 0.6, 0)], (u - s0 - i * 1.6) / 0.8));
    sp2.rotation.x = u * (u > s0 ? 1.3 : 0.4); sp2.rotation.y = u * 0.3;
    // rainbow table lookups (line 3): an unsalted hash is found in the table; a salted one is not
    const r0 = lt(3) + 1.2, r1 = r0 + 2.6;
    fly(h1, [V(7.4, 2.0, 0.4), V(2.7, 2.0, 0.4)], (u - r0) / 1.0);
    fly(h2, [V(7.4, 0.9, 0.4), V(2.7, 0.9, 0.4)], (u - r1) / 1.0);
    const tab = S(lt(3) - 0.2, lt(3) + 0.5, u);
    panel("rainbow table (unsalted MD5)\n5f4dcc3b… → password\ne10adc39… → 123456\n25d55ad2… → 12345678\n…  billions of rows", tab);
    label("MD5 · SHA-256: fast by design", V(7.6, 4.3, 0), "tag red", S(0.8, 1.6, u) * lanes);
    label("GPU", V(2.0, 2.15, 0.7), "small", S(0.8, 1.6, u) * lanes);
    label("one CPU core", V(2.0, -0.25, 0.7), "small", S(0.8, 1.6, u) * lanes);
    label("billions of guesses / s", V(4.8, 3.75, 0), "tag red", S(f0 + 0.8, f0 + 1.4, u) * lanes);
    label("+ salt: still billions / s", V(4.8, 2.25, 0.3), "small red", S(lt(1) + 3.4, lt(1) + 4.0, u) * lanes);
    label("Argon2id · 100 ms each", V(7.6, 1.7, 0.6), "tag violet", S(lt(2) + 0.2, lt(2) + 0.8, u) * lanes);
    label("≈ 10 guesses / s per core", V(4.8, -0.35, 0.6), "tag teal", S(s0 + 1.4, s0 + 2.0, u) * lanes);
    label("md5(\"password\") = 5f4dcc3b…", h1.position.clone().add(V(0, 0.5, 0)), "code amber", h1.visible ? 1 : 0);
    label("found → password ✗", V(4.6, 2.0, 0.4), "tag red", S(r0 + 1.0, r0 + 1.4, u));
    label("md5(\"x9Qa:\" + \"password\")", h2.position.clone().add(V(0, 0.5, 0)), "code teal", h2.visible ? 1 : 0);
    label("not in any table ✓", V(4.6, 0.9, 0.4), "tag teal", S(r1 + 1.0, r1 + 1.4, u));
    label("salt per user: one table per salt, per user", V(5.0, -0.4, 0.4), "small teal", S(r1 + 1.6, r1 + 2.2, u));
    fx("boom", V(2.7, 2.0, 0.4), u, r0 + 0.95, { pal: "fire", size: 1.0 });
    fx("sparkle", V(2.7, 0.9, 0.4), u, r1 + 0.95, { pal: "teal", size: 1.0 });
    keyTag("Slow hash per guess · salt per user", S(lt(3) + 5.4, lt(3) + 6.2, u), "violet");
  } };
})();

// 3 · Checking a password: split + validate the record, recompute, compare every character, re-hash on login
const B3 = (() => {
  const g = new THREE.Group();
  const PARTS = [["fnv", 1.4, C.violet], ["100", 1.4, C.amber], ["x9Qa", 1.6, C.pink], ["90fb48cf", 2.6, C.blue]];
  let x = 1.4; const parts = PARTS.map(([t, w, col]) => { const c = cell(col, w - 0.15, 0.7, 0.5, 0.35); at(c, x + w / 2, 3.5, 0); x += w; g.add(c); return c; });
  const ring = spinner(C.violet); at(ring, 5.4, 1.4, 0); g.add(ring);
  const inP = packet(C.amber, 0.34), outP = packet(C.blue, 0.34); g.add(inP, outP);
  const A = charRow(g, "90fb48cf", 2.4, 3.3, C.blue), B = charRow(g, "90a31e07", 2.4, 2.4, C.amber);
  const scan = box(0.66, 1.75, 0.08, glow(C.teal, 0.8, 0.25), 0.02); g.add(scan);
  const ghost = box(0.66, 1.75, 0.08, glow(C.red, 0.8, 0.25), 0.02); g.add(ghost);
  const R = [["fnv", C.violet], ["20", C.amber], ["s4lt", C.pink], ["2b756c65", C.blue]].map(([t, col], i) => { const c = cell(col, [1.25, 1.25, 1.45, 2.45][i], 0.7, 0.5, 0.35); g.add(c); return c; });
  return { group: g, update(u, lt) {
    CAM(u, 4.4);
    const A0 = S(0.6, 1.3, u) * (1 - S(lt(2) - 0.4, lt(2), u));
    parts.forEach((c, i) => { pop(c, S(0.8 + i * 0.25, 1.2 + i * 0.25, u) * (A0 > 0.01 ? 1 : 0)); setOpacity(c, A0); });
    const PX = [2.1, 3.5, 5.0, 7.0];
    ["scheme", "iterations", "salt", "hash"].forEach((t, i) => label(t, V(PX[i], 4.35, 0), "small", S(1.2 + i * 0.25, 1.6 + i * 0.25, u) * A0));
    ["fnv", "100", "x9Qa", "90fb48cf"].forEach((t, i) => label(t, V(PX[i], 3.5, 0.4), "num s", S(0.9 + i * 0.25, 1.3 + i * 0.25, u) * A0));
    panel("stored = \"fnv$100$x9Qa$90fb48cf\"\nattempt = \"hunter2\"", S(0.5, 1.1, u) * (1 - S(lt(1) + 4.8, lt(1) + 5.4, u)));
    // validate (line 1)
    const v0 = lt(1) + 0.2;
    label("4 parts ✓", V(2.1, 2.6, 0.3), "tag teal", S(v0, v0 + 0.4, u) * A0);
    label("scheme fnv ✓", V(3.7, 2.0, 0.3), "tag teal", S(v0 + 0.5, v0 + 0.9, u) * A0);
    label("digits, ≥ 1 ✓", V(5.3, 2.6, 0.3), "tag teal", S(v0 + 1.0, v0 + 1.4, u) * A0);
    // recompute: "x9Qa:hunter2" through the hash, 100 times
    const h0 = lt(1) + 2.0;
    fly(inP, [V(2.0, 1.4, 0.3), V(5.4, 1.4, 0)], (u - h0) / 0.8);
    const spin = win(h0 + 0.8, h0 + 3.0, u, 0.2); ring.rotation.x = u * (0.4 + spin * 6); ring.rotation.y = u * 0.5;
    setOpacity(ring, S(h0 - 0.4, h0, u) * A0);
    fly(outP, [V(5.4, 1.4, 0), V(8.6, 1.4, 0.3)], (u - h0 - 3.0) / 0.8);
    label("\"x9Qa:hunter2\"", V(2.6, 0.75, 0.4), "code amber", S(h0 - 0.3, h0, u) * A0);
    label("× " + Math.round(clamp((u - h0 - 0.8) / 2.2) * 99 + 1), V(5.4, 0.35, 0.4), "num s", S(h0 + 0.6, h0 + 0.9, u) * A0);
    label("90fb48cf = stored ✓", V(8.4, 0.75, 0.4), "tag teal", S(h0 + 3.6, h0 + 4.0, u) * A0);
    // constant-time compare (line 2): a scanner visits all 8 columns; an early exit would stop at the first mismatch (index 2)
    const c0 = lt(2) + 0.2, cA = S(lt(2) - 0.2, lt(2) + 0.4, u) * (1 - S(lt(3) - 0.4, lt(3), u));
    const scanK = clamp((u - c0 - 0.6) / 4.0), col = Math.min(7, Math.floor(scanK * 8));
    [A, B].forEach((row, r) => row.forEach(({ c, ch }, i) => {
      setOpacity(c, cA); const bad = A[i].ch !== B[i].ch, seen = scanK * 8 > i + 0.5;
      tint(c, seen ? (bad ? C.red : C.teal) : (r ? C.amber : C.blue), 0.45);
      label(ch, c.position.clone().add(V(0, 0, 0.35)), "num s", cA);
    }));
    scan.position.set(2.4 + Math.min(7, scanK * 8) * 0.62, 2.85, 0.3); setOpacity(scan, cA * (u > c0 + 0.6 ? 1 : 0));
    const gk = clamp((u - c0 - 0.6) / 1.0); ghost.position.set(2.4 + Math.min(2, gk * 8) * 0.62, 2.85, 0.32); setOpacity(ghost, cA * win(c0 + 0.6, c0 + 4.8, u, 0.3) * 0.8);
    label("stored", V(1.2, 3.3, 0), "small", cA); label("computed", V(1.1, 2.4, 0), "small", cA);
    label("early exit: stops here → 2 matched, leaked", V(3.6, 1.45, 0.4), "tag red", S(c0 + 1.7, c0 + 2.2, u) * cA);
    label("diff |= a[i] ^ b[i]  for all 8", V(6.6, 4.2, 0), "code teal", S(c0 + 0.8, c0 + 1.3, u) * cA);
    label("same work every time", V(6.0, 1.45, 0.4), "tag teal", S(c0 + 4.8, c0 + 5.3, u) * cA);
    // re-hash on login (line 3): 20 iterations < minimum 500 → ok, and re-hash with 500
    const r0 = lt(3), rA = S(r0 - 0.2, r0 + 0.4, u), up = S(r0 + 3.4, r0 + 4.2, u);
    let rx = 3.4; R.forEach((c, i) => { const w = [1.4, 1.4, 1.6, 2.6][i]; at(c, rx + w / 2, 3.3, 0); rx += w; setOpacity(c, rA); if (i === 1) tint(c, colLerp(C.amber, C.teal, up), 0.4); });
    const RX = [4.1, 5.5, 7.0, 9.0];
    [["fnv", "fnv"], ["20", "500"], ["s4lt", "new salt"], ["2b756c65", "new hash"]].forEach(([a, b], i) => label(up > 0.5 ? b : a, V(RX[i], 3.3, 0.4), "num s", rA));
    panel("verify(\"fnv$20$s4lt$2b756c65\",\n       \"correct horse\", minIterations = 500)\n→ { ok: true, rehash: true }", S(r0 + 0.2, r0 + 0.8, u), "teal");
    label("20 < 500 → re-hash now", V(5.5, 2.2, 0.4), "tag amber", S(r0 + 1.4, r0 + 2.0, u) * (1 - up));
    label("saved with the new cost ✓", V(6.6, 2.2, 0.4), "tag teal", up);
    fx("sparkle", V(5.5, 3.3, 0.4), u, r0 + 3.5, { pal: "teal", size: 1.1 });
    keyTag("Compare every character", S(lt(2) + 5.4, lt(2) + 6.2, u), "teal");
  } };
})();

// 4 · One error for all: same message, same time; then rate limits and a second factor guard the form
const B4 = (() => {
  const g = new THREE.Group();
  const lap = laptop(C.blue); at(lap, 1.8, 0, 0.6); g.add(lap);
  const sv = server(C.glass, 1.2, 2.0, 1.2); at(sv, 8.6, 0, 0.2); g.add(sv); g.add(at(pad(2, 2), 8.6, 0, 0.2));
  const rq = [0, 1].map(() => { const p = packet(C.amber, 0.32); g.add(p); return p; });
  const bars = [hbar(C.red), hbar(C.amber)]; bars.forEach((b) => g.add(b));
  const burst = Array.from({ length: 8 }, () => { const p = packet(C.amber, 0.26); g.add(p); return p; });
  const phone = box(0.6, 1.0, 0.1, mat(0x18242e, { e: C.teal, ei: 0.35 }), 0.06); g.add(phone);
  return { group: g, update(u, lt) {
    CAM(u, 5.0);
    const LP = V(2.2, 1.0, 0.6), SP = V(8.3, 1.2, 0.6);
    const t0 = lt(0) + 1.4;
    rq.forEach((p, i) => fly(p, [LP, SP], (u - t0 - i * 1.6) / 0.9));
    const fix = S(lt(0) + 5.2, lt(0) + 5.8, u), A0 = 1 - S(lt(1) - 0.3, lt(1) + 0.2, u);
    label(["ghost@x.io", "alice@x.io · wrong pw"][0], V(5.2, 2.6, 0.6), "code", S(t0, t0 + 0.4, u) * A0);
    label(["ghost@x.io", "alice@x.io · wrong pw"][1], V(5.2, 1.9, 0.6), "code", S(t0 + 1.6, t0 + 2.0, u) * A0);
    label("\"no such account\"", V(5.2, 3.4, 0.6), "tag red", S(t0 + 1.0, t0 + 1.4, u) * (1 - fix) * A0);
    label("\"wrong password\"", V(5.2, 1.1, 0.6), "tag red", S(t0 + 2.6, t0 + 3.0, u) * (1 - fix) * A0);
    label("leaks: alice has an account", V(8.6, 3.4, 0.2), "small red", S(t0 + 3.0, t0 + 3.4, u) * (1 - fix) * A0);
    label("401 · \"invalid email or password\"", V(5.2, 3.4, 0.6), "tag teal", fix * A0);
    label("401 · \"invalid email or password\"", V(5.2, 1.1, 0.6), "tag teal", fix * A0);
    // timing (line 1): unknown email returns in 2 ms, a real one in 100 ms; fix: hash a dummy so both take 100 ms
    const tA = S(lt(1) - 0.2, lt(1) + 0.4, u) * (1 - S(lt(2) - 0.4, lt(2), u)), eq = S(lt(1) + 4.6, lt(1) + 5.6, u);
    bars[0].userData.set(3.4, 2.9, lerp(0.12, 5.0, eq) * S(lt(1) + 1.6, lt(1) + 2.0, u)); bars[1].userData.set(3.4, 1.9, 5.0 * S(lt(1) + 2.0, lt(1) + 3.2, u));
    tint(bars[0], colLerp(C.red, C.teal, eq), 0.8); tint(bars[1], colLerp(C.amber, C.teal, eq), 0.8);
    bars.forEach((b) => setOpacity(b, tA));
    label("unknown email", V(2.2, 2.9, 0.3), "small", tA); label("real account", V(2.2, 1.9, 0.3), "small", tA);
    label(eq > 0.5 ? "100 ms" : "2 ms", V(eq > 0.5 ? 9.0 : 4.3, 2.9, 0.3), "num s", S(lt(1) + 1.8, lt(1) + 2.2, u) * tA);
    label("100 ms", V(9.0, 1.9, 0.3), "num s", S(lt(1) + 3.0, lt(1) + 3.4, u) * tA);
    label("hash a dummy anyway → same time", V(5.9, 3.7, 0.3), "tag teal", S(lt(1) + 4.6, lt(1) + 5.2, u) * tA);
    [lap].forEach((o) => setOpacity(o, 1 - 0.85 * tA));
    // rate limit + MFA (line 2): five attempts pass, the rest get 429
    const b0 = lt(2) + 2.4, rA = S(lt(2) - 0.2, lt(2) + 0.4, u);
    burst.forEach((p, i) => { const t = b0 + i * 0.35, ok = i < 5; fly(p, ok ? [LP, SP] : [LP, V(6.0, 1.2, 0.6)], (u - t) / (ok ? 0.8 : 0.6)); tint(p, ok ? C.amber : C.red, 1.1); });
    const n = clamp(Math.floor((u - b0 - 0.6) / 0.35) + 1, 0, 8);
    label(`attempts this minute: ${n}`, V(8.6, 3.3, 0.2), "code " + (n > 5 ? "red" : ""), rA * S(b0, b0 + 0.3, u));
    label("limit 5 / min → 429", V(6.0, 2.4, 0.6), "tag red", S(b0 + 2.0, b0 + 2.4, u));
    fx("boom", V(6.0, 1.2, 0.6), u, b0 + 5 * 0.35 + 0.55, { pal: "fire", size: 0.9 });
    const m0 = lt(2) + 5.6; at(phone, 4.4, 0.55, 2.0); phone.rotation.x = -0.4; setOpacity(phone, S(m0, m0 + 0.5, u)); pop(phone, S(m0, m0 + 0.5, u));
    label("2nd factor: 482 913", V(4.4, 1.5, 2.0), "code teal", S(m0 + 0.3, m0 + 0.8, u));
    label("hashing guards the database, not the form", V(5.4, 4.3, 0), "small amber", S(lt(2) + 0.6, lt(2) + 1.2, u));
    keyTag("Same error · same time · rate limit", S(lt(2) + 6.4, lt(2) + 7.2, u), "amber");
  } };
})();

// 5 · Cookies and tokens: flags, rotation at login; short-lived access tokens, refresh, deny-list
const B5 = (() => {
  const g = new THREE.Group();
  const lap = laptop(C.blue); at(lap, 1.6, 0, 0.6); g.add(lap);
  const sv = server(C.glass, 1.2, 2.0, 1.2); at(sv, 8.4, 0, 0.2); g.add(sv); g.add(at(pad(2, 2), 8.4, 0, 0.2));
  const ck = packet(C.amber, 0.36), js = packet(C.red, 0.28), ev = packet(C.red, 0.28), nk = packet(C.teal, 0.36); g.add(ck, js, ev, nk);
  const tok = hbar(C.teal, 0.3), acc = packet(C.teal, 0.34), ref = packet(C.violet, 0.34), bad = packet(C.red, 0.34); g.add(tok, acc, ref, bad);
  return { group: g, update(u, lt) {
    CAM(u, 5.0);
    const LP = V(1.9, 1.1, 0.6), SP = V(8.1, 1.2, 0.6);
    const A1 = 1 - S(lt(3) - 0.4, lt(3), u);
    setOpacity(lap, 1); setOpacity(sv, 1);
    flyPark(ck, [SP, LP], (u - 1.6) / 1.0, A1 > 0.02 && u < lt(2) + 2.0);
    label("Set-Cookie: sid=8f2c…  (random, no data)", V(5.0, 2.4, 0.6), "code amber", S(2.0, 2.6, u) * (1 - S(lt(1) - 0.3, lt(1), u)));
    // flags (line 1)
    const f0 = lt(1);
    const FL = [["HttpOnly", "document.cookie → hidden"], ["Secure", "http:// → not sent"], ["SameSite", "evil.site → not sent"]];
    FL.forEach(([a, b], i) => { const k = S(f0 + 0.3 + i * 1.7, f0 + 0.8 + i * 1.7, u) * (1 - S(lt(2) - 0.3, lt(2), u));
      label(a, V(4.4, 3.6 - i * 0.8, 0.4), "tag teal", k); label(b, V(7.0, 3.6 - i * 0.8, 0.4), "small", k); });
    fly(js, [V(1.2, 2.4, 0.6), LP.clone().add(V(0, 0.3, 0)), V(1.0, 2.6, 0.6)], (u - f0 - 0.6) / 1.0);
    fly(ev, [V(-0.6, 0.6, 1.5), LP], (u - f0 - 3.8) / 1.0);
    // rotate at login (line 2)
    const r0 = lt(2) + 0.6, rot = S(r0 + 1.6, r0 + 2.0, u);
    label(rot > 0.5 ? "after login: sid=c41a…" : "before login: sid=8f2c…", V(1.8, 2.7, 0.6), "code " + (rot > 0.5 ? "teal" : "amber"), S(lt(2), lt(2) + 0.4, u) * A1);
    fly(nk, [SP, LP], (u - r0 - 0.6) / 1.0);
    fx("poof", LP.clone().add(V(0, 0.2, 0)), u, r0 + 1.6, { size: 1.0 });
    label("attacker's planted sid=8f2c → useless", V(5.2, 3.6, 0.4), "tag teal", S(r0 + 2.2, r0 + 2.8, u) * A1);
    // tokens (line 3): a 15-minute access token drains; a refresh token gets a new one; a deny-listed token is rejected
    const T0 = lt(3) + 0.4, tA = S(lt(3) - 0.2, lt(3) + 0.4, u);
    const drain = clamp((u - T0 - 0.8) / 3.0), refill = S(T0 + 4.6, T0 + 5.0, u);
    tok.userData.set(2.8, 3.4, Math.max(0.02, 4.2 * (1 - drain) + 4.2 * refill * (drain >= 1 ? 1 : 0))); setOpacity(tok, tA);
    tint(tok, drain >= 1 && refill < 0.5 ? C.red : C.teal, 0.8);
    label("access token · 15 min", V(4.2, 4.05, 0.3), "small", tA);
    label(refill > 0.5 ? "fresh 15 min ✓" : drain >= 1 ? "expired" : Math.round(15 * (1 - drain)) + " min left", V(8.0, 4.05, 0.3), "num s", tA);
    fly(ref, [LP, SP, LP], (u - T0 - 3.6) / 1.4);
    label("refresh token → new access token", V(5.0, 2.4, 0.6), "tag violet", win(T0 + 3.4, T0 + 6.4, u, 0.3));
    fx("spawn", V(4.9, 3.4, 0.3), u, T0 + 4.6, { pal: "teal", size: 1.0 });
    const d0 = T0 + 7.0; fly(bad, [LP, SP.clone().add(V(-0.6, 0, 0))], (u - d0) / 0.9);
    label("deny-list: token 77a1 (stolen)", V(8.4, 2.9, 0.2), "code red", S(d0 - 0.6, d0, u));
    fx("boom", SP.clone().add(V(-0.6, 0, 0)), u, d0 + 0.85, { pal: "fire", size: 0.9 });
    label("401", V(7.2, 1.9, 0.6), "num red", S(d0 + 0.9, d0 + 1.2, u));
    keyTag("HttpOnly · Secure · SameSite", S(lt(1) + 5.8, lt(1) + 6.6, u), "teal");
  } };
})();
function flyPark(p, pts, k, keep) { if (k >= 1 && keep) { p.visible = true; p.scale.setScalar(1); p.position.copy(pts.at(-1)); return; } fly(p, pts, k); }

lessonRun({
  course: "Production", n: 1, title: "Authentication", color: C.teal,
  takeaway: "Slow salted hashes, constant-time checks, one error for all, and the right session or token.",
  beats: [
    { t: "Hashes and sessions", scene: FILM[1] },
    { t: "Why slow matters", scene: B2 },
    { t: "Checking a password", scene: B3 },
    { t: "One error for all", scene: B4 },
    { t: "Cookies and tokens", scene: B5 },
  ],
});
