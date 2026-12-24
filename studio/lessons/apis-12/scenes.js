// Lesson video apis-12 · HTTPS / TLS. Beat 1 reuses the film's HTTPS scene; beats 2-5 cover certificate checks (and
// verify=False), wildcard matching, the TLS 1.3 handshake (forward secrecy, 0-RTT replay, mTLS) and HTTPS-only policy.
// Every frame is a pure function of (u, lt).
import { THREE, C, S, V, win, lerp, mat, glow, box, sph, at, glassBox, setOpacity, pop, tint, colLerp, rod, cell, server, dbCyl, label, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, laptop, envelope, lock, person, link, fly, above } from "../../kits/apis/kit.js";

const CAM = (u, pos = V(0, 7.0, 16), look = V(0, 1.3, 0)) => camKeys(u, [[0, pos, look]], 0.6);
const card = (color = 0xe8eef2, w = 2.6, h = 0.9) => { const g = new THREE.Group(); g.add(box(w, h, 0.08, mat(color, { e: color, ei: 0.2 }), 0.04)); return g; };
const grow = (r, a, b, k) => { r.userData.set(a, a.clone().lerp(b, Math.max(0.01, k))); r.visible = k > 0.01; };

// 2 · Checking the certificate, and what verify=False throws away
const B2 = (() => {
  const g = new THREE.Group();
  const lap = laptop(C.blue, 0.9); at(lap, -6.4, 0, 0.6); g.add(lap);
  const sv = server(); at(sv, 6.4, 0, 0.6); g.add(sv);
  const CH = [["api.shop.com", C.teal], ["Intermediate CA", C.violet], ["Root CA", C.amber]];
  const chain = CH.map(([t, c], i) => { const k = card(c, 2.8, 0.8); at(k, 1.6, 1.2 + i * 1.3, -1.2); g.add(k); return k; });
  const links = [0, 1].map(() => { const r = rod(C.violet, 0.05); g.add(r); return r; });
  const spy = person(C.red, 0.9); at(spy, -1.4, 0, 3.0); g.add(spy);
  const fake = card(C.red, 2.4, 0.7); g.add(fake);
  const sec = envelope(C.amber, 0.6); g.add(sec);
  const LAP = V(-5.8, 1.7, 0.6), SPY = V(-1.4, 2.0, 3.0);
  return { group: g, update(u, lt) {
    CAM(u, V(0, 6.6, 16.5), V(0, 1.6, 0));
    pop(lap, S(0.2, 0.8, u)); pop(sv, S(0.3, 0.9, u));
    label("client", V(-6.4, -0.5, 1.2), "small", S(0.5, 1.2, u)); label("server", V(6.4, -0.5, 1.2), "small", S(0.5, 1.2, u));
    const sb = 1 - S(lt(2) - 0.4, lt(2) + 0.2, u);   // chain view fades when the attacker part starts
    chain.forEach((k, i) => { const a = S(lt(0) + 1.4 + i * 0.4, lt(0) + 1.9 + i * 0.4, u) * sb; pop(k, a); label(CH[i][0], k.position.clone().add(V(0, 0, 0.2)), "code", a); });
    const ch = S(lt(0) + 2.8, lt(0) + 4.0, u);
    [0, 1].forEach((i) => grow(links[i], V(1.6, 1.6 + i * 1.3, -1.2), V(1.6, 2.1 + i * 1.3, -1.2), ch * sb));
    label("in the trust store ✓", V(4.6, 3.8, -1.2), "tag teal", S(lt(0) + 3.8, lt(0) + 4.4, u) * sb);
    label("valid until 2027-02-10 ✓", V(4.6, 1.9, -1.2), "tag teal", S(lt(0) + 5.8, lt(0) + 6.4, u) * sb);
    label("not revoked ✓", V(4.6, 1.1, -1.2), "tag teal", S(lt(0) + 7.8, lt(0) + 8.4, u) * sb);
    label("SAN: api.shop.com = host dialled ✓", V(-2.4, 1.2, -1.2), "tag teal", S(lt(1) + 0.6, lt(1) + 1.2, u) * sb);
    fx("sparkle", V(1.6, 1.2, -1.0), u, lt(1) + 0.8, { pal: "teal", size: 1.2 });
    // verify=False, and the man in the middle
    const v0 = lt(2) + 0.2;
    label("requests.get(url, verify=False)", V(-6.0, 4.6, 0.6), "code red", S(v0, v0 + 0.6, u) * (1 - S(lt(3) + 0.2, lt(3) + 0.8, u)));
    label("requests.get(url)  # verify stays on", V(-5.0, 4.6, 0.6), "code teal", S(lt(3) + 0.6, lt(3) + 1.2, u));
    const m0 = lt(2) + 1.6; pop(spy, S(m0 - 0.3, m0 + 0.3, u)); label("attacker in the middle", V(-1.4, -0.5, 3.4), "small red", S(m0, m0 + 0.5, u));
    at(fake, 0, 0, 0); fake.position.copy(V(-1.4, 2.9, 3.0).lerp(V(-5.6, 2.6, 0.8), S(m0 + 0.6, m0 + 1.8, u))); pop(fake, S(m0 + 0.2, m0 + 0.6, u) * (1 - S(lt(3) + 0.2, lt(3) + 0.8, u)));
    label("fake cert · api.shop.com", fake.position.clone().add(V(0, 0.65, 0.2)), "code red", fake.visible ? 1 : 0);
    label("accepted ✗", V(-6.4, 4.3, 0.6), "tag red", win(m0 + 1.9, lt(3) + 0.3, u, 0.3));
    label("password=hunter2", above(sec, 0.55), "code red", fly(sec, u, [LAP, V(-3.6, 2.6, 2.2), SPY], m0 + 2.6, m0 + 4.0, 0.6));
    fx("boom", SPY, u, m0 + 4.0, { size: 1.2 });
    keyTag("verify=False = no identity", S(lt(3) + 1.4, lt(3) + 2.2, u), "red");
  } };
})();

// 3 · Wildcards: the * stands for exactly one left-most label (labels aligned from the right)
const B3 = (() => {
  const g = new THREE.Group();
  const W = 1.9, X0 = 6.2;                       // right-aligned columns: com at X0, example at X0-W, ...
  const ROWS = [
    { y: 4.0, labs: ["*", "example", "com"], c: C.violet, show: 0 },
    { y: 2.6, labs: ["api", "example", "com"], c: C.blue, show: 1, ok: true },
    { y: 1.4, labs: ["example", "com"], c: C.blue, show: 2, ok: false },
    { y: 0.2, labs: ["a", "b", "example", "com"], c: C.blue, show: 2, ok: false },
  ];
  ROWS.forEach((r) => { r.cells = r.labs.map((t, j) => { const c = cell(r.c, W - 0.2, 0.7, 0.5, 0.35); at(c, X0 - (r.labs.length - 1 - j) * W, r.y, 0); g.add(c); return c; }); });
  return { group: g, update(u, lt) {
    CAM(u, V(0.6, 5.4, 16.5), V(0.6, 2.0, 0));
    const fadeRows = 1 - S(lt(2) - 0.3, lt(2) + 0.3, u) * 0.55;
    ROWS.forEach((r, i) => {
      const t = r.show === 0 ? lt(0) + 1.0 : r.show === 1 ? lt(0) + 3.0 : lt(1) + (i === 2 ? 0.2 : 2.0);
      const a = S(t, t + 0.5, u);
      const verdict = r.ok === undefined ? 0 : S(t + 1.4, t + 2.0, u);
      r.cells.forEach((c, j) => {
        pop(c, a);
        if (r.ok !== undefined) tint(c, colLerp(C.blue, r.ok ? C.teal : C.red, verdict));
        label(r.labs[j], c.position.clone().add(V(0, 0, 0.35)), "code", a * fadeRows);
      });
      const name = r.labs.join(".");
      label(i === 0 ? "certificate: *.example.com" : name, V(-3.2, r.y, 0.3), i === 0 ? "tag violet" : "code", a * fadeRows);
      if (r.ok !== undefined) label(r.ok ? "✓ one label under *" : i === 2 ? "✗ nothing under *" : "✗ two labels left over", V(-0.4, r.y + 0.62, 0.3), "small " + (r.ok ? "teal" : "red"), verdict * fadeRows);
    });
    fx("sparkle", V(X0 - 2 * W, 2.6, 0.4), u, lt(0) + 4.4, { pal: "teal", size: 1.1 });
    // line 3: apex separately; bad wildcard shapes
    label("SANs: example.com, *.example.com", V(1.6, 5.2, 0), "tag teal", S(lt(1) + 4.6, lt(1) + 5.2, u));
    label("f*.example.com  ✗ never", V(-2.0, 1.4, 1.2), "tag red", S(lt(2) + 1.6, lt(2) + 2.2, u) * (1 - S(lt(2) + 6.0, lt(2) + 6.5, u)));
    label("*.com  ✗ nothing", V(-2.0, 0.4, 1.2), "tag red", S(lt(2) + 3.6, lt(2) + 4.2, u) * (1 - S(lt(2) + 6.0, lt(2) + 6.5, u)));
    // line 4: normalise
    label("API.Example.com.  →  api.example.com", V(-0.6, -1.0, 1.2), "code teal", S(lt(2) + 6.6, lt(2) + 7.2, u));
    keyTag("* = exactly one label", S(lt(0) + 5.0, lt(0) + 5.8, u), "violet");
  } };
})();

// 4 · The handshake: 1 RTT, ephemeral keys (forward secrecy), 0-RTT replay, mTLS
const B4 = (() => {
  const g = new THREE.Group();
  const lap = laptop(C.blue, 0.9); at(lap, -6.2, 0, 0.4); g.add(lap);
  const sv = server(); at(sv, 6.2, 0, 0.4); g.add(sv);
  const A = V(-5.4, 1.6, 0.4), B = V(5.6, 1.6, 0.4); link(g, [A, B]);
  const hello = envelope(C.blue, 0.6), shello = envelope(C.violet, 0.6), req = envelope(C.amber, 0.6), res = envelope(C.teal, 0.6);
  const early = envelope(C.amber, 0.6), replay = envelope(C.red, 0.6), ccert = envelope(C.blue, 0.6); g.add(hello, shello, req, res, early, replay, ccert);
  const ka = cell(C.amber, 0.5, 0.3, 0.3, 0.8), kb = cell(C.amber, 0.5, 0.3, 0.3, 0.8); at(ka, -6.2, 2.6, 0.4); at(kb, 6.2, 2.4, 0.4); g.add(ka, kb);
  const tape = dbCyl(C.blue, 0.6, 1.0); at(tape, 0, 0, 3.2); g.add(tape);
  const leak = cell(C.red, 0.6, 0.35, 0.35, 0.8); g.add(leak);
  const spy = person(C.red, 0.8); at(spy, 1.0, 0, 3.4); g.add(spy);
  return { group: g, update(u, lt) {
    CAM(u, V(0, 6.6, 16.5), V(0, 1.6, 0.6));
    pop(lap, S(0.2, 0.8, u)); pop(sv, S(0.3, 0.9, u));
    // line 0: one round trip, then the request
    const h0 = lt(0) + 1.4;
    label("ClientHello + key share", above(hello, 0.55), "code blue", fly(hello, u, [A, B], h0, h0 + 1.2, 0.1));
    label("ServerHello + key share + certificate", above(shello, 0.55), "code violet", fly(shello, u, [B, A], h0 + 1.5, h0 + 2.7, 0.1));
    label("GET /orders", above(req, 0.55), "code amber", fly(req, u, [A, B], h0 + 3.0, h0 + 4.0, 0.1));
    label("1 round trip, then data", V(0, 3.6, 0.4), "tag teal", S(h0 + 2.7, h0 + 3.2, u) * (1 - S(lt(2) - 0.3, lt(2) + 0.2, u)));
    // line 1: fresh keys per session, thrown away
    const k0 = lt(0) + 5.2, kOut = lt(1) + 0.8;
    pop(ka, S(k0, k0 + 0.4, u) * (1 - S(kOut, kOut + 0.3, u))); pop(kb, S(k0 + 0.3, k0 + 0.7, u) * (1 - S(kOut, kOut + 0.3, u)));
    label("session key (this connection only)", V(0, 2.7, 0.4), "small amber", win(k0 + 0.8, kOut + 0.3, u, 0.3));
    fx("poof", V(-6.2, 2.6, 0.4), u, kOut, { size: 0.9 }); fx("poof", V(6.2, 2.4, 0.4), u, kOut + 0.1, { size: 0.9 });
    // line 2: recorded traffic + leaked long-term key = still nothing
    const r0 = lt(1) + 0.2; pop(tape, S(r0, r0 + 0.5, u) * (1 - S(lt(2) - 0.2, lt(2) + 0.3, u)));
    label("traffic recorded today", V(0, -0.5, 3.6), "small", S(r0, r0 + 0.5, u) * (1 - S(lt(2) - 0.2, lt(2) + 0.3, u)));
    leak.position.copy(V(6.2, 2.4, 0.4).lerp(V(0.2, 1.4, 3.2), S(r0 + 1.8, r0 + 3.0, u))); pop(leak, S(r0 + 1.6, r0 + 2.0, u) * (1 - S(lt(2) - 0.2, lt(2) + 0.3, u)));
    label("server private key, leaked next year", above(leak, 0.5), "code red", leak.visible ? 1 : 0);
    label("still can't decrypt ✓", V(0, 2.2, 3.2), "tag teal", S(r0 + 3.4, r0 + 4.0, u) * (1 - S(lt(2) - 0.2, lt(2) + 0.3, u)));
    // line 3: 0-RTT early data can be replayed
    const e0 = lt(2) + 0.4;
    label("0-RTT early data: POST /pay $50", above(early, 0.55), "code amber", fly(early, u, [A, B], e0, e0 + 1.3, 0.2));
    const sp = S(e0 + 1.2, e0 + 1.7, u) * (1 - S(lt(3) - 0.2, lt(3) + 0.3, u)); pop(spy, sp); label("copies it", V(1.0, -0.5, 3.8), "small red", sp);
    label("replay: POST /pay $50", above(replay, 0.55), "code red", fly(replay, u, [V(1.0, 1.9, 3.4), V(4, 2.0, 2.0), B], e0 + 2.6, e0 + 3.8, 0.1));
    fx("boom", B, u, e0 + 3.8, { size: 1.2 });
    label("charged twice ✗", V(6.2, 3.4, 0.4), "tag red", win(e0 + 3.8, lt(3) + 0.2, u, 0.3));
    label("0-RTT: GET only (idempotent)", V(0, 3.6, 0.4), "tag amber", S(lt(2) + 5.4, lt(2) + 6.0, u) * (1 - S(lt(3) - 0.2, lt(3) + 0.3, u)));
    // line 4: mTLS
    const m0 = lt(3) + 0.6;
    label("client certificate · orders-service", above(ccert, 0.55), "code blue", fly(ccert, u, [A, B], m0, m0 + 1.4, 1.5));
    fx("sparkle", B, u, m0 + 1.4, { pal: "teal", size: 1.1 });
    label("mTLS: both sides proven", V(0, 3.6, 0.4), "tag teal", S(m0 + 1.6, m0 + 2.2, u));
    keyTag("Fresh keys = forward secrecy", S(lt(1) + 4.2, lt(1) + 5.0, u), "teal");
  } };
})();

// 5 · HTTPS only: refuse HTTP, redirect + HSTS for browsers, modern TLS, automated renewal
const B5 = (() => {
  const g = new THREE.Group();
  const br = laptop(C.blue, 0.85); at(br, -6.2, 0, 1.2); g.add(br);
  const cl = server(C.dim, 0.9, 1.2, 0.9); at(cl, -3.4, 0, -3.2); g.add(cl);
  const sv = server(); at(sv, 1.6, 0, 0); g.add(sv);
  const BR = V(-5.6, 1.6, 1.2), CL = V(-3.4, 1.4, -3.2), SV = V(1.2, 1.6, 0.1);
  const h1 = envelope(C.red, 0.6), redir = envelope(C.amber, 0.6), h2 = envelope(C.teal, 0.6), api1 = envelope(C.red, 0.6); g.add(h1, redir, h2, api1);
  const VER = ["TLS 1.0", "TLS 1.1", "TLS 1.2", "TLS 1.3"];
  const vers = VER.map((t, i) => { const c = cell(C.blue, 1.5, 0.6, 0.5, 0.35); at(c, 3.8 + (i % 2) * 1.8, 3.2 - Math.floor(i / 2) * 0.9, 0); g.add(c); return c; });
  const bar = cell(C.teal, 1, 0.3, 0.3, 0.5); g.add(bar);
  return { group: g, update(u, lt) {
    CAM(u, V(0, 6.6, 16.5), V(0, 1.6, 0));
    pop(br, S(0.2, 0.8, u)); pop(cl, S(0.3, 0.9, u)); pop(sv, S(0.4, 1.0, u));
    label("browser", V(-6.2, -0.5, 1.8), "small", S(0.5, 1.2, u)); label("script / app", V(-3.4, -0.5, -2.6), "small", S(0.5, 1.2, u)); label("api.shop.com", V(1.6, -0.5, 0.6), "small", S(0.5, 1.2, u));
    // line 0: API client on plain HTTP is refused
    const a0 = lt(0) + 1.4;
    label("http://api.shop.com/orders", above(api1, 0.55), "code red", fly(api1, u, [CL, V(-2, 2.0, -1.2), SV], a0, a0 + 1.4, 0.05));
    fx("boom", SV, u, a0 + 1.4, { size: 1.0, pal: "smoke" });
    label("refused: HTTPS only", V(1.6, 3.0, 0), "tag red", win(a0 + 1.4, lt(0) + 5.0, u, 0.3));
    // line 1: browser → redirect → HSTS → https
    const b0 = lt(0) + 3.4;
    label("http://shop.com", above(h1, 0.55), "code red", fly(h1, u, [BR, V(-2, 2.2, 0.8), SV], b0, b0 + 1.2, 0.05));
    label("301 → https:// + HSTS", above(redir, 0.55), "code amber", fly(redir, u, [SV, V(-2, 2.6, 0.8), BR], b0 + 1.5, b0 + 2.7, 0.2));
    label("Strict-Transport-Security: max-age=31536000", V(-2.4, 4.4, 0.4), "code teal", S(b0 + 2.6, b0 + 3.2, u) * (1 - S(lt(1) + 0.2, lt(1) + 0.7, u)));
    label("https://shop.com", above(h2, 0.55), "code teal", fly(h2, u, [BR, V(-2, 2.2, 0.8), SV], b0 + 3.6, b0 + 4.8, 0.3));
    // line 2: versions
    vers.forEach((c, i) => {
      const a = S(lt(1) + 0.2 + i * 0.15, lt(1) + 0.6 + i * 0.15, u), v = S(lt(1) + (i < 2 ? 1.6 : 3.2), lt(1) + (i < 2 ? 2.2 : 3.8), u);
      pop(c, a); tint(c, colLerp(C.blue, i < 2 ? C.red : C.teal, v));
      label(VER[i] + (v > 0.5 ? (i < 2 ? " ✗" : " ✓") : ""), c.position.clone().add(V(0, 0, 0.35)), "code", a);
    });
    // line 3: 90-day certificate, renew automatically, alert before expiry
    const c0 = lt(2) + 0.3, run = S(c0 + 0.5, c0 + 3.5, u);
    const len = 6 * (1 - 0.66 * run); bar.scale.set(len, 1, 1); bar.position.set(-3.0 + len / 2, 4.6, 0); bar.visible = S(c0, c0 + 0.4, u) > 0.01;
    tint(bar, colLerp(C.teal, C.amber, run));
    label("certificate: 90 days", V(0, 5.2, 0), "small", S(c0, c0 + 0.5, u));
    label("30 days left → auto-renew + alert", V(1.5, 4.0, 0), "tag amber", S(c0 + 3.4, c0 + 4.0, u));
    fx("spawn", V(-1.0, 4.6, 0), u, c0 + 4.2, { size: 1.0, pal: "teal" });
    keyTag("HTTPS only · HSTS · TLS 1.2+", S(lt(1) + 3.6, lt(1) + 4.4, u), "teal");
  } };
})();

lessonRun({
  course: "APIs", n: 12, title: "HTTPS / TLS", color: C.teal,
  takeaway: "Verify chain, dates and name; one-label wildcards; forward secrecy; HTTPS only.",
  beats: [
    { t: "Encryption + identity", scene: FILM[12] },
    { t: "Checking the certificate", scene: B2 },
    { t: "Wildcard names", scene: B3 },
    { t: "The handshake", scene: B4 },
    { t: "HTTPS only", scene: B5 },
  ],
});
