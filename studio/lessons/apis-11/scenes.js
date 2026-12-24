// Lesson video apis-11 · Authorisation and OAuth 2.0. Beat 1 reuses the film's OAuth scene; beats 2-5 cover the code
// flow with PKCE (+ OIDC), Client Credentials, 401 vs 403 with nested scopes, and object-level checks (BOLA).
// Every frame is a pure function of (u, lt).
import { THREE, C, S, V, win, lerp, mat, glow, box, at, glassBox, setOpacity, pop, tint, colLerp, rod, cell, server, label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, laptop, envelope, lock, person, link, fly, above } from "../../kits/apis/kit.js";

const panel = (text, a, cls = "", y = 290, x = 110) => screenLabel(text, x, y, "panel " + cls, a);
const CAM = (u, pos = V(0, 7.0, 16), look = V(0, 1.3, 0)) => camKeys(u, [[0, pos, look]], 0.6);

// 2 · Authorization Code + PKCE (and the OIDC ID token)
const B2 = (() => {
  const g = new THREE.Group();
  const app = laptop(C.blue, 0.9); at(app, -6, 0, 0.6); g.add(app);
  const as = server(C.violet); at(as, 0.6, 0, -2.8); g.add(as); const sh = lock(C.violet, 0.6); at(sh, 0.6, 2.4, -2.8); g.add(sh);
  const api = server(); at(api, 6.2, 0, 0.6); g.add(api);
  const thief = person(C.red, 0.9); at(thief, -1.2, 0, 3.4); g.add(thief);
  const key = cell(C.amber, 0.9, 0.36, 0.3, 0.7); g.add(key);
  const chal = envelope(C.violet, 0.7), code = envelope(C.amber, 0.6), stolen = envelope(C.red, 0.6), steal2 = envelope(C.red, 0.6),
    swap = envelope(C.amber, 0.7), acc = envelope(C.teal, 0.7), idt = envelope(C.violet, 0.7);
  g.add(chal, code, stolen, steal2, swap, acc, idt);
  const APP = V(-5.6, 1.7, 0.6), AS = V(0.4, 2.2, -2.4), TH = V(-1.2, 2.2, 3.4);
  const UP = [APP, V(-2.6, 3.4, -1.2), AS], DOWN = [AS, V(-2.6, 3.0, -0.4), APP];
  return { group: g, update(u, lt) {
    CAM(u, V(-0.4, 7.2, 16.5), V(-0.2, 1.4, 0));
    pop(app, S(0.2, 0.8, u)); pop(as, S(0.4, 1.0, u)); pop(sh, S(0.6, 1.2, u)); pop(api, S(0.6, 1.2, u));
    label("app (public client)", V(-6, -0.5, 1.2), "small", S(0.6, 1.4, u));
    label("authorization server", V(2.6, 0.2, -2.6), "small violet", S(0.6, 1.4, u));
    label("API", V(6.2, -0.5, 1.2), "small", S(0.6, 1.4, u));
    // line 1: verifier made, only its hash travels
    const k0 = lt(1) + 0.3; at(key, -6, 2.6, 0.6); pop(key, S(k0, k0 + 0.5, u) * (1 - S(lt(3) + 3.0, lt(3) + 3.5, u)));
    label("code_verifier = 7Fq…k2 (kept secret)", V(-5.4, 3.3, 0.6), "code amber", S(k0 + 0.2, k0 + 0.8, u) * (1 - S(lt(1) + 4.0, lt(1) + 4.4, u)));
    const c0 = lt(1) + 1.6;
    label("code_challenge = SHA256(verifier)", above(chal, 0.6), "code violet", fly(chal, u, UP, c0, c0 + 1.8, 0.6));
    label("stores the challenge", V(0.6, 3.6, -2.8), "small violet", S(c0 + 1.9, c0 + 2.4, u) * (1 - S(lt(2) - 0.3, lt(2), u)));
    // line 2: approve, code comes back via the browser
    const a0 = lt(1) + 4.4;
    label("Allow orders:read?  ✓", V(0.6, 4.2, -2.8), "tag violet", win(a0, lt(2) + 0.3, u));
    const d0 = lt(1) + 5.6;
    label("code = a1b2 (short-lived)", above(code, 0.55), "code amber", fly(code, u, DOWN, d0, d0 + 1.6, 1.2));
    // line 3: an attacker copies the code and tries to swap it
    const t0 = lt(2) + 0.1;
    pop(thief, S(t0 - 0.3, t0 + 0.3, u) * (1 - S(lt(3) + 0.4, lt(3) + 1.0, u)));
    label("attacker", V(-1.2, -0.5, 3.8), "small red", S(t0, t0 + 0.5, u) * (1 - S(lt(3) + 0.4, lt(3) + 1.0, u)));
    label("code a1b2", above(stolen, 0.5), "code red", fly(stolen, u, [V(-2.6, 3.0, -0.4), V(-2.2, 3.0, 1.6), TH], t0, t0 + 1.0, 0.1));
    const t1 = t0 + 1.3;
    label("code a1b2 · no verifier", above(steal2, 0.5), "code red", fly(steal2, u, [TH, V(0, 3.2, 0.6), AS], t1, t1 + 1.2, 0.05));
    fx("boom", AS, u, t1 + 1.2, { size: 1.3 });
    label("rejected: no verifier", V(0.6, 4.2, -2.8), "tag red", win(t1 + 1.2, lt(3) + 0.3, u));
    // line 4: the real swap, then two tokens
    const s0 = lt(3) + 0.1;
    label("code + code_verifier", above(swap, 0.6), "code amber", fly(swap, u, UP, s0, s0 + 1.3, 0.1));
    label("SHA256(verifier) = challenge ✓", V(0.6, 4.2, -2.8), "tag teal", win(s0 + 1.3, lt(3) + 5.4, u));
    fx("sparkle", AS, u, s0 + 1.4, { pal: "teal", size: 1.2 });
    const r0 = s0 + 1.6;
    label("access token · orders:read", above(acc, 0.6), "code teal", fly(acc, u, DOWN, r0, r0 + 1.4, 30));
    label("ID token (OpenID Connect) · sub: ana", above(idt, -0.75), "code violet", fly(idt, u, [AS, V(-2.6, 2.4, 0.2), V(-5.6, 1.0, 0.8)], r0 + 1.2, r0 + 2.8, 30));
    // line 5: what not to use
    const n0 = lt(3) + 5.6;
    label("Implicit grant  ✗ deprecated", V(3.8, 4.6, 0), "tag red", S(n0, n0 + 0.6, u));
    label("Password grant  ✗ deprecated", V(3.8, 3.7, 0), "tag red", S(n0 + 0.5, n0 + 1.1, u));
    label("no client secret in a phone or browser app", V(3.8, 2.8, 0), "small", S(lt(0) + 3.4, lt(0) + 4.0, u) * (1 - S(lt(1) - 0.2, lt(1) + 0.3, u)));
    keyTag("Users' apps: Code + PKCE", S(lt(3) + 7.0, lt(3) + 7.8, u), "teal");
  } };
})();

// 3 · Client Credentials: a service, no user
const B3 = (() => {
  const g = new THREE.Group();
  const job = server(C.amber, 1.1, 1.4, 1.1); at(job, -6, 0, 0.6); g.add(job);
  const te = server(C.violet); at(te, 0, 0, -2.6); g.add(te);
  const api = server(); at(api, 6, 0, 0.6); g.add(api);
  const user = person(C.dim, 0.8); at(user, -3.4, 0, 3.0); g.add(user);
  const cr = envelope(C.amber, 0.7), tk = envelope(C.teal, 0.7), call = envelope(C.amber, 0.7), back = envelope(C.teal, 0.7), cr2 = envelope(C.amber, 0.6), tk2 = envelope(C.teal, 0.6);
  g.add(cr, tk, call, back, cr2, tk2);
  const JOB = V(-5.6, 1.6, 0.6), TE = V(-0.2, 2.1, -2.2), API = V(5.6, 1.6, 0.6);
  const UP = [JOB, V(-3.0, 3.2, -1.0), TE], DN = [TE, V(-3.0, 2.6, -0.2), JOB], GO = [JOB, V(0, 2.4, 1.2), API], BK = [API, V(0, 2.4, 1.2), JOB];
  return { group: g, update(u, lt) {
    CAM(u);
    pop(job, S(0.2, 0.8, u)); pop(te, S(0.4, 1.0, u)); pop(api, S(0.6, 1.2, u));
    label("billing job · runs 02:00", V(-6, -0.5, 1.2), "small amber", S(0.6, 1.4, u));
    label("token endpoint", V(0, -0.5, -2.0), "small violet", S(0.6, 1.4, u));
    label("invoices API", V(6, -0.5, 1.2), "small", S(0.6, 1.4, u));
    const nu = S(lt(0) + 2.4, lt(0) + 3.0, u); pop(user, nu); label("no user ✗", V(-3.4, 2.0, 3.0), "tag red", nu);
    const c0 = lt(1) + 0.3;
    label("client_id + client_secret · scope=invoices:read", above(cr, 0.6), "code amber", fly(cr, u, UP, c0, c0 + 1.5, 0.2));
    label("grant_type=client_credentials", V(0, 4.4, -2.6), "code violet", S(c0 + 1.5, c0 + 2.0, u) * (1 - S(lt(2) - 0.4, lt(2), u)));
    fx("spark", TE, u, c0 + 1.5, { pal: "holy", size: 1.2 });
    const t0 = lt(1) + 2.4;
    label("access token · invoices:read · expires_in 3600", above(tk, 0.6), "code teal", fly(tk, u, DN, t0, t0 + 1.4, 0.3));
    const g0 = lt(1) + 4.6;
    label("GET /invoices · Bearer …", above(call, 0.6), "code amber", fly(call, u, GO, g0, g0 + 1.2, 0.1));
    label("200 · invoices", above(back, 0.6), "code teal", fly(back, u, BK, g0 + 1.4, g0 + 2.6, 0.6));
    // line 3: no browser, no consent; expiry → ask again
    label("no browser · no consent screen", V(-3.4, 3.4, 3.0), "tag", S(lt(2) + 0.2, lt(2) + 0.8, u));
    const e0 = lt(2) + 1.6;
    label("token expired (1 h)", V(-6, 3.0, 0.6), "tag amber", win(e0, e0 + 1.6, u, 0.3));
    fx("poof", V(-6, 2.2, 0.6), u, e0, { size: 1.0 });
    label("ask again", above(cr2, 0.55), "code amber", fly(cr2, u, UP, e0 + 0.6, e0 + 1.6, 0.1));
    label("new token", above(tk2, 0.55), "code teal", fly(tk2, u, DN, e0 + 1.8, e0 + 2.8, 1.0));
    keyTag("No user → Client Credentials", S(lt(1) + 6.0, lt(1) + 6.8, u), "teal");
  } };
})();

// 4 · 401 vs 403, and nested scopes: repo covers repo:read; rep does not cover repo
const B4 = (() => {
  const g = new THREE.Group(); const gA = new THREE.Group(), gB = new THREE.Group(); g.add(gA, gB);
  const cl = laptop(C.blue, 0.9); at(cl, -6, 0, 0.6); gA.add(cl);
  const api = server(); at(api, 5.6, 0, 0.6); gA.add(api);
  const gate = glassBox(0.4, 2.8, 2.6, C.amber, 0.12); at(gate, 2.6, 1.4, 0.6); gA.add(gate);
  const reqs = [0, 1, 2].map((i) => { const e = envelope([C.amber, C.amber, C.amber][i], 0.7); gA.add(e); return e; });
  const G = [["repo", 1.6], ["rep", 1.6]], R = [["repo:read", 2.4], ["repo", 1.6]];
  const gc = G.map(([t, w], i) => { const c = cell(C.teal, w, 0.6, 0.5, 0.4); at(c, 1.2 + i * 3.6, 3.4, 0); gB.add(c); return c; });
  const rc = R.map(([t, w], i) => { const c = cell(C.blue, w, 0.6, 0.5, 0.4); at(c, 1.2 + i * 3.6, 0.6, 0); gB.add(c); return c; });
  const ok = rod(C.teal, 0.06), no = rod(C.red, 0.06); gB.add(ok, no);
  const grow = (r, a, b, k) => { r.userData.set(a, a.clone().lerp(b, Math.max(0.01, k))); r.visible = k > 0.01; };
  const A = V(-5.5, 1.6, 0.6), B = V(5.2, 1.6, 0.6), GATE = V(2.3, 1.6, 0.6);
  return { group: g, update(u, lt) {
    const aA = 1 - S(lt(2) - 0.5, lt(2) + 0.1, u), aB = S(lt(2) - 0.1, lt(2) + 0.5, u);
    gA.visible = aA > 0.01; gB.visible = aB > 0.01; setOpacity(gA, aA); setOpacity(gB, aB);
    CAM(u, V(0, 6.8, 16), V(0.6, 1.4, 0));
    pop(cl, S(0.2, 0.8, u)); pop(api, S(0.4, 1.0, u));
    label("scope check", V(2.6, 3.4, 0.6), "small amber", aA * S(0.6, 1.4, u));
    label("POST /repos/7/hooks  needs: repo:write", V(5.6, -0.6, 1.2), "code", aA * S(lt(0) + 0.6, lt(0) + 1.4, u));
    // request 1 (line 0): no token → 401 at the gate
    const t1 = lt(0) + 2.0;
    label("no token", above(reqs[0], 0.55), "code red", aA * fly(reqs[0], u, [A, GATE], t1, t1 + 1.4, 0.05));
    fx("boom", GATE, u, t1 + 1.4, { size: 1.0 });
    label("401 invalid_token", V(2.6, 4.2, 0.6), "tag red", aA * win(t1 + 1.4, lt(1), u, 0.3));
    // request 2 (line 1): valid token, scope repo:read only → 403
    const t2 = lt(1) + 0.2;
    label("Bearer · scope: repo:read", above(reqs[1], 0.55), "code amber", aA * fly(reqs[1], u, [A, GATE], t2, t2 + 1.4, 0.05));
    fx("boom", GATE, u, t2 + 1.4, { size: 1.0, pal: "smoke" });
    label('403 insufficient_scope · missing: ["repo:write"]', V(1.6, 4.2, 0.6), "tag amber", aA * S(t2 + 1.4, t2 + 1.8, u));
    pop(reqs[2], 0);
    // part B (lines 2-3): nested scopes
    gc.forEach((c, i) => { pop(c, S(lt(2) + 0.2 + i * 0.2, lt(2) + 0.7 + i * 0.2, u)); label(G[i][0], c.position.clone().add(V(0, 0, 0.3)), "code teal", aB * S(lt(2) + 0.4, lt(2) + 0.9, u)); });
    rc.forEach((c, i) => { pop(c, S(lt(2) + 0.6 + i * 0.2, lt(2) + 1.1 + i * 0.2, u)); label(R[i][0], c.position.clone().add(V(0, 0, 0.3)), "code", aB * S(lt(2) + 0.8, lt(2) + 1.3, u)); });
    label("granted:", V(-2.6, 3.4, 0), "small teal", aB * S(lt(2) + 0.4, lt(2) + 0.9, u));
    label("required:", V(-2.6, 0.6, 0), "small", aB * S(lt(2) + 0.8, lt(2) + 1.3, u));
    const m1 = S(lt(2) + 1.6, lt(2) + 2.4, u), m2 = S(lt(2) + 3.8, lt(2) + 4.6, u);
    grow(ok, V(1.2, 3.05, 0), V(1.2, 0.95, 0), m1); tint(rc[0], colLerp(C.blue, C.teal, m1)); label('"repo:read" starts with "repo:" ✓', V(-1.4, 2.0, 0.4), "small teal", aB * m1);
    grow(no, V(4.8, 3.05, 0), V(4.8, 0.95, 0), m2); tint(rc[1], colLerp(C.blue, C.red, m2)); label('"repo" ≠ "rep", no "rep:" prefix ✗', V(7.4, 2.0, 0.4), "small red", aB * m2);
    const res = S(lt(2) + 6.4, lt(2) + 7.0, u);
    label('granted "rep" only → 403 · missing: ["repo"]', V(2.6, -0.6, 0.4), "tag amber", aB * res);
    fx("sparkle", V(1.2, 0.6, 0), u, lt(2) + 2.2, { pal: "teal", size: 1.0 });
    // line 4: least privilege
    label("photos:read  ≠  photos:write", V(2.6, 5.0, 0), "tag teal", aB * S(lt(3) + 0.8, lt(3) + 1.4, u));
    keyTag("401 no token · 403 no scope", S(lt(1) + 3.6, lt(1) + 4.4, u), "amber");
  } };
})();

// 5 · Object-level checks: orders:read is not "any order"
const B5 = (() => {
  const g = new THREE.Group();
  const ana = person(C.pink, 0.9); at(ana, -6.4, 0, 0.6); g.add(ana);
  const g1 = glassBox(0.4, 2.8, 2.4, C.teal, 0.12); at(g1, -3.0, 1.4, 0.6); g.add(g1);
  const g2 = glassBox(0.4, 2.8, 2.4, C.amber, 0.14); at(g2, 0.2, 1.4, 0.6); g.add(g2);
  const OX = [2.6, 4.6, 6.6], OWN = [["order 41", "Ana"], ["order 42", "Ana"], ["order 99", "Ben"]];
  const ords = OX.map((x, i) => { const c = cell(i === 2 ? C.violet : C.pink, 1.6, 1.0, 1.0, 0.4); at(c, x, 0.5, 0.6); g.add(c); return c; });
  const r1 = envelope(C.amber, 0.7), r2 = envelope(C.amber, 0.7), back = envelope(C.red, 0.6); g.add(r1, r2, back);
  const A = V(-5.8, 1.8, 0.6), G1 = V(-3.0, 1.8, 0.6), G2 = V(-0.1, 1.8, 0.6), O99 = V(6.6, 1.4, 0.6);
  return { group: g, update(u, lt) {
    CAM(u, V(0, 6.8, 16), V(0.2, 1.4, 0));
    pop(ana, S(0.2, 0.8, u)); label("Ana · orders:read", V(-6.4, -0.6, 1.0), "small", S(0.6, 1.4, u));
    ords.forEach((c, i) => { pop(c, S(0.4 + i * 0.15, 0.9 + i * 0.15, u)); label(`${OWN[i][0]} · ${OWN[i][1]}`, V(OX[i], -0.5, 1.2), "small " + (i === 2 ? "violet" : ""), S(0.8, 1.6, u)); });
    setOpacity(g1, S(0.6, 1.2, u)); label("scope check", V(-3.0, 3.3, 0.6), "small teal", S(0.8, 1.6, u));
    // lines 0-1: request passes the scope check, reaches Ben's order
    const t0 = lt(0) + 4.6;
    label("GET /orders/99", above(r1, 0.55), "code amber", fly(r1, u, [A, G1, V(3, 2.2, 0.6), O99], t0, t0 + 3.4, 3.0));
    const passed = S(t0 + 1.0, t0 + 1.4, u); tint(g1, colLerp(C.teal, C.teal, 1));
    label("orders:read ✓", V(-3.0, 4.0, 0.6), "tag teal", passed * (1 - S(lt(3) - 0.4, lt(3), u)));
    const hit = lt(1) + 2.4;
    fx("boom", O99, u, hit, { size: 1.3 });
    tint(ords[2], colLerp(C.violet, C.red, win(hit, lt(3), u, 0.3)));
    label("Ana reads Ben's order ✗", V(6.6, 2.8, 0.6), "tag red", win(hit, lt(3) - 0.2, u, 0.3));
    // line 2: name it
    label("BOLA · OWASP API Security #1", V(2.0, 4.8, 0), "tag red", S(lt(2) + 0.4, lt(2) + 1.0, u) * (1 - S(lt(3) - 0.2, lt(3) + 0.3, u)));
    // line 3: the ownership check stops it
    const o0 = lt(3) + 0.2; setOpacity(g2, S(o0, o0 + 0.6, u));
    label("owner check", V(0.2, 3.3, 0.6), "small amber", S(o0, o0 + 0.6, u));
    label("order 99 owner = Ben ≠ Ana", V(0.2, 4.6, 0.6), "code amber", S(o0 + 0.4, o0 + 1.0, u));
    const t2 = o0 + 1.0;
    label("GET /orders/99", above(r2, 0.55), "code amber", fly(r2, u, [A, G1, G2], t2, t2 + 1.6, 0.1));
    fx("spark", G2, u, t2 + 1.6, { pal: "holy", size: 1.2 });
    label("403 or 404", above(back, 0.55), "code red", fly(back, u, [G2, V(-3, 2.4, 0.6), A], t2 + 1.9, t2 + 3.3, 2));
    keyTag("Scope + ownership, every request", S(lt(3) + 4.6, lt(3) + 5.4, u), "amber");
  } };
})();

lessonRun({
  course: "APIs", n: 11, title: "Authorisation and OAuth 2.0", color: C.teal,
  takeaway: "Code + PKCE for users, Client Credentials for services, scopes and ownership on every call.",
  beats: [
    { t: "Scopes, not passwords", scene: FILM[11] },
    { t: "Code flow + PKCE", scene: B2 },
    { t: "Client Credentials", scene: B3 },
    { t: "401 vs 403, and scopes", scene: B4 },
    { t: "Object-level checks", scene: B5 },
  ],
});
