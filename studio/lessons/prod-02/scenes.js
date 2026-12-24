// Lesson video prod-02 · Authorization. Beat 1 reuses the film's Authorization scene; beats 2-4 cover object-level checks,
// RBAC with inheritance and wildcards (the code problem), and attribute rules. Every frame is a pure function of (u, lt).
import { THREE, C, S, win, V, clamp, at, setOpacity, pop, tint, colLerp, cell, server, packet, pad, label, screenLabel, keyTag,
  camKeys, fx, rod, arrow } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, laptop, fly, orb } from "../../kits/prod/kit.js";

const CAM = (u, x = 4.6) => camKeys(u, [[0, V(x, 6.4, 15.5), V(x, 1.7, 0)]], 0.35);
const panel = (text, a, cls = "") => screenLabel(text, 110, 290, "panel " + cls, a);

// 2 · Every object, every time: /orders/1001 → 1002 leaks; the fix checks owner + tenant (or answers 404)
const B2 = (() => {
  const g = new THREE.Group();
  const lap = laptop(C.blue); at(lap, 1.8, 0, 0.6); g.add(lap);
  const sv = server(C.glass, 1.2, 2.0, 1.2); at(sv, 5.6, 0, 0); g.add(sv); g.add(at(pad(2, 2), 5.6, 0, 0));
  const OR = [["1001", "alice"], ["1002", "bob"], ["1003", "carol"]];
  const cards = OR.map((o, i) => { const c = cell(i ? C.blue : C.teal, 2.9, 0.6, 0.5, 0.35); at(c, 9.0, 3.2 - i * 0.85, 0); g.add(c); return c; });
  const q = [0, 1, 2].map(() => { const p = packet(C.amber, 0.32); g.add(p); return p; });
  const back = [0, 1].map(() => { const p = packet(C.teal, 0.36); g.add(p); return p; });
  return { group: g, update(u, lt) {
    CAM(u, 5.0);
    const LP = V(2.1, 1.1, 0.6), SP = V(5.4, 1.2, 0.4);
    const CP = (i) => V(9.0, 3.2 - i * 0.85, 0.3);
    // 1001 (line 0): hers → comes back teal
    const a0 = lt(0) + 2.6; fly(q[0], [LP, SP, CP(0)], (u - a0) / 1.4); fly(back[0], [CP(0), SP, LP], (u - a0 - 1.5) / 1.4); tint(back[0], C.teal, 1.1);
    // 1002 (line 1): someone else's → comes back too (red)
    const b0 = lt(1) + 1.0; fly(q[1], [LP, SP, CP(1)], (u - b0) / 1.4); fly(back[1], [CP(1), SP, LP], (u - b0 - 1.5) / 1.4); tint(back[1], C.red, 1.1);
    const leak = S(b0 + 2.8, b0 + 3.2, u);
    tint(cards[1], colLerp(C.blue, C.red, leak * (1 - S(lt(3), lt(3) + 0.5, u))), 0.4);
    // fixed (line 3): the same request stops at the server
    const c0 = lt(3) + 3.2; fly(q[2], [LP, SP.clone().add(V(-0.7, 0, 0.2))], (u - c0) / 0.9);
    cards.forEach((c, i) => { pop(c, S(0.4 + i * 0.2, 0.9 + i * 0.2, u)); label(`#${OR[i][0]} · owner ${OR[i][1]}`, CP(i).clone().add(V(0, 0, 0.2)), "num s", S(0.6 + i * 0.2, 1.1 + i * 0.2, u)); });
    label("alice (logged in ✓)", V(1.8, -0.5, 1.4), "tag teal", S(0.8, 1.4, u));
    label("GET /orders/1001", V(3.8, 2.6, 0.5), "code", win(a0 - 0.4, b0 - 0.4, u, 0.3));
    label("GET /orders/1002", V(3.8, 2.6, 0.5), "code amber", win(b0 - 0.4, lt(3) - 0.2, u, 0.3));
    label("200 · her order ✓", V(3.8, -0.1, 0.8), "tag teal", win(a0 + 2.9, b0 - 0.2, u, 0.3));
    label("200 · bob's order ✗", V(3.8, -0.1, 0.8), "tag red", win(b0 + 2.9, lt(3) - 0.2, u, 0.3));
    label("authenticated ✓ · owner checked ✗", V(5.6, 3.3, 0), "tag red", S(lt(2) + 0.3, lt(2) + 0.9, u) * (1 - S(lt(3) - 0.3, lt(3), u)));
    label("BOLA / IDOR · #1 OWASP API risk", V(5.6, 4.1, 0), "small red", S(lt(2) + 2.4, lt(2) + 3.0, u) * (1 - S(lt(3) - 0.3, lt(3), u)));
    fx("boom", LP.clone().add(V(0.4, 0.4, 0)), u, b0 + 2.85, { pal: "fire", size: 1.0 });
    panel("order = db.orders.get(id)\nif order is None or\n   order.owner_id != user.id or\n   order.tenant_id != user.tenant_id:\n    return 404   # or 403\nreturn order", S(lt(3) - 0.2, lt(3) + 0.4, u), "teal");
    label("GET /orders/1002", V(4.8, 2.6, 0.5), "code", S(c0 - 0.4, c0, u));
    label("404 · nothing to see", V(4.6, -0.1, 0.8), "tag teal", S(c0 + 1.0, c0 + 1.4, u));
    fx("spark", SP.clone().add(V(-0.7, 0, 0.2)), u, c0 + 0.85, { pal: "teal", size: 0.9 });
    keyTag("Check the object, not just the user", S(lt(3) + 5.2, lt(3) + 6.0, u), "violet");
  } };
})();

// 3 · Roles and inheritance (the code problem): users → roles → permissions, inherit transitively, wildcards, cycles, deny by default
const B3 = (() => {
  const g = new THREE.Group();
  const N = { ann: V(2.2, 3.0, 0), bob: V(2.2, 1.0, 0), editor: V(5.4, 3.0, 0), viewer: V(5.4, 1.0, 0), write: V(8.8, 3.0, 0), read: V(8.8, 1.0, 0) };
  const COL = { ann: C.blue, bob: C.blue, editor: C.violet, viewer: C.violet, write: C.amber, read: C.amber };
  const W = { ann: 1.3, bob: 1.3, editor: 1.6, viewer: 1.6, write: 2.6, read: 2.6 };
  const nodes = Object.fromEntries(Object.keys(N).map((k) => { const c = cell(COL[k], W[k], 0.62, 0.5, 0.35); c.position.copy(N[k]); g.add(c); return [k, c]; }));
  const E = [["ann", "editor"], ["bob", "viewer"], ["editor", "write"], ["viewer", "read"]];
  const rods = E.map(() => { const r = rod(C.grey, 0.04, 0.5); g.add(r); return r; });
  const inh = arrow(C.violet, 0.05, 0.9), cyc = arrow(C.red, 0.05, 0.9); g.add(inh, cyc);
  const walker = orb(C.teal, 0.2); g.add(walker);
  return { group: g, update(u, lt) {
    CAM(u, 5.4);
    const fade = 1 - 0.93 * S(lt(4) - 0.3, lt(4) + 0.3, u);
    Object.entries(nodes).forEach(([k, c], i) => { pop(c, S(0.6 + i * 0.15, 1.0 + i * 0.15, u)); setOpacity(c, fade); });
    E.forEach(([a, b], i) => { rods[i].userData.set(N[a].clone().add(V(W[a] / 2, 0, 0)), N[b].clone().add(V(-W[b] / 2, 0, 0))); setOpacity(rods[i], S(1.2, 1.8, u) * fade); });
    // editor inherits viewer (line 1)
    const i0 = lt(1) + 0.3; inh.userData.set(N.editor.clone().add(V(0, -0.35, 0)), N.viewer.clone().add(V(0, 0.4, 0))); setOpacity(inh, S(i0, i0 + 0.5, u) * fade);
    const path = [N.ann, N.editor, N.viewer, N.read];
    const wk = clamp((u - i0 - 0.8) / 2.0); walker.visible = wk > 0 && wk < 1 && u < lt(3);
    if (walker.visible) { const f = wk * 3, j = Math.min(2, Math.floor(f)); walker.position.copy(path[j].clone().lerp(path[j + 1], f - j)).add(V(0, 0, 0.45)); }
    const lit = (k, t) => tint(nodes[k], colLerp(COL[k], C.teal, S(t, t + 0.3, u) * (1 - S(lt(3) - 0.3, lt(3), u))), 0.45);
    lit("ann", i0 + 0.8); lit("editor", i0 + 1.4); lit("viewer", i0 + 2.1); lit("read", i0 + 2.8); lit("write", i0 + 1.4);
    // cycle (line 3): viewer also "inherits" editor; the walk stops at a role it has seen
    const c0 = lt(3) + 0.2; cyc.userData.set(N.viewer.clone().add(V(0.5, 0.4, 0)), N.editor.clone().add(V(0.5, -0.35, 0))); setOpacity(cyc, S(c0, c0 + 0.5, u) * fade);
    const ck = clamp((u - c0 - 0.6) / 2.4);
    if (u > c0 + 0.6 && u < lt(4)) { walker.visible = true; const P = [N.editor, N.viewer, N.editor]; const f = Math.min(1.999, ck * 2), j = Math.floor(f); walker.position.copy(P[j].clone().lerp(P[j + 1], f - j)).add(V(0.25, 0, 0.45)); tint(walker, ck >= 1 ? C.red : C.teal, 1.3); }
    else tint(walker, C.teal, 1.3);
    const names = { ann: "ann", bob: "bob", editor: "editor", viewer: "viewer", write: "invoices:write", read: "invoices:read" };
    Object.keys(N).forEach((k, i) => label(names[k], N[k].clone().add(V(0, 0, 0.35)), "num s", S(0.8 + i * 0.15, 1.2 + i * 0.15, u) * fade));
    label("users", V(2.2, 4.1, 0), "small", S(1.0, 1.6, u) * fade); label("roles", V(5.4, 4.1, 0), "small", S(1.0, 1.6, u) * fade); label("permissions", V(8.8, 4.1, 0), "small", S(1.0, 1.6, u) * fade);
    label("inherits", V(6.4, 2.0, 0.3), "small violet", S(i0 + 0.3, i0 + 0.8, u) * fade);
    label("ann: read ✓  write ✓", V(5.4, -0.2, 0.6), "tag teal", S(i0 + 3.0, i0 + 3.5, u) * (1 - S(lt(2) - 0.3, lt(2), u)));
    // wildcards (line 2)
    const w0 = lt(2) + 0.3, wA = win(w0, lt(3) - 0.1, u, 0.4);
    label("support: tickets:*", V(5.4, -0.2, 0.6), "code amber", wA);
    label("tickets:close ✓   users:delete ✗", V(5.4, -0.95, 0.6), "small", S(w0 + 1.6, w0 + 2.1, u) * wA);
    label("admin: * → everything", V(8.8, 4.75, 0), "code amber", S(w0 + 3.0, w0 + 3.5, u) * wA);
    label("seen = {editor, viewer} → stop", V(5.4, -0.2, 0.6), "tag red", S(c0 + 3.0, c0 + 3.5, u) * (1 - S(lt(4) - 0.3, lt(4), u)));
    fx("spark", N.editor.clone().add(V(0.25, 0, 0.45)), u, c0 + 3.0, { pal: "fire", size: 0.8 });
    // deny by default (line 4): the four example requests resolve
    const d0 = lt(4) + 0.4;
    const RQ = [["ann", "invoices:read", "200", "teal"], ["bob", "invoices:write", "403", "red"], ["null", "invoices:read", "401", "amber"], ["ann", "invoices:write", "200", "teal"], ["eve (no roles)", "invoices:read", "403", "red"]];
    RQ.forEach(([who, p, code, col], i) => { const k = S(d0 + i * 0.9, d0 + i * 0.9 + 0.4, u);
      label(`${who} · ${p}`, V(4.6, 3.9 - i * 0.8, 0.4), "code", k); label(code, V(7.8, 3.9 - i * 0.8, 0.4), "num s " + col, S(d0 + i * 0.9 + 0.3, d0 + i * 0.9 + 0.6, u)); });
    keyTag("Not granted → 403 · no user → 401", S(lt(4) + 4.8, lt(4) + 5.6, u), "violet");
  } };
})();

// 4 · Rules that need data: role explosion vs one attribute rule, kept as tested policy code
const B4 = (() => {
  const g = new THREE.Group();
  const grid = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const x = cell(C.violet, 1.9, 0.5, 0.4, 0.35); at(x, 4.0 + c * 2.0, 3.6 - r * 0.7, 0); g.add(x); grid.push(x); }
  const DEPT = ["sales", "ops", "hr", "it"], LIM = ["1k", "5k", "10k", "50k"];
  const EX = [["Sales · 3,200", true], ["Ops · 3,200", false], ["Sales · 7,500", false]];
  const ex = EX.map(([, ok]) => { const c = cell(C.blue, 2.6, 0.6, 0.5, 0.35); g.add(c); return c; });
  const tests = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { const x = cell(C.dim, 0.9, 0.5, 0.4, 0.3); at(x, 5.6 + c * 1.1, 3.2 - r * 0.75, 0); g.add(x); tests.push(x); }
  return { group: g, update(u, lt) {
    CAM(u, 5.6);
    const g0 = lt(1) + 0.3, gA = 1 - S(lt(2) + 0.2, lt(2) + 1.0, u);
    grid.forEach((x, i) => { pop(x, S(g0 + i * 0.18, g0 + i * 0.18 + 0.3, u) * gA); });
    grid.forEach((x, i) => label(`approve_${DEPT[i % 4]}_${LIM[Math.floor(i / 4)]}`, x.position.clone().add(V(0, 0, 0.3)), "small", S(g0 + i * 0.18 + 0.1, g0 + i * 0.18 + 0.4, u) * gA));
    label("4 departments × 4 limits = 16 roles", V(7.0, 0.6, 0.4), "tag red", S(g0 + 3.2, g0 + 3.7, u) * gA);
    fx("poof", V(7.0, 2.6, 0.3), u, lt(2) + 0.2, { size: 2.0 });
    // the case (line 0)
    label("Maya · manager · Sales", V(3.0, 3.4, 0.3), "tag blue", S(0.8, 1.4, u) * (1 - S(lt(1) - 0.3, lt(1), u)));
    label("expense #88 · Sales · 3,200", V(7.6, 3.4, 0.3), "tag amber", S(1.4, 2.0, u) * (1 - S(lt(1) - 0.3, lt(1), u)));
    // attribute rule (line 2), applied to three expenses
    const r0 = lt(2) + 0.4, rA = S(r0, r0 + 0.6, u) * (1 - S(lt(3) - 0.3, lt(3), u));
    panel("allow approve if\n  user.role == \"manager\"\n  and user.dept == expense.dept\n  and expense.amount < 5000", rA, "teal");
    ex.forEach((c, i) => { const t = r0 + 1.2 + i * 1.3; at(c, 7.6, 3.2 - i * 1.0, 0); pop(c, S(t, t + 0.3, u) * (rA > 0.01 ? 1 : 0)); setOpacity(c, rA);
      tint(c, colLerp(C.blue, EX[i][1] ? C.teal : C.red, S(t + 0.6, t + 0.9, u)), 0.4);
      label(EX[i][0], c.position.clone().add(V(0, 0, 0.3)), "num s", S(t + 0.1, t + 0.4, u) * rA);
      label(EX[i][1] ? "✓" : "✗", c.position.clone().add(V(1.8, 0, 0.3)), "num s " + (EX[i][1] ? "teal" : "red"), S(t + 0.6, t + 0.9, u) * rA); });
    label("Maya approves:", V(7.6, 4.1, 0.2), "small", S(r0 + 0.9, r0 + 1.3, u) * rA);
    // policy as code, with a test per role × action (line 3)
    const p0 = lt(3) + 0.2, pA = S(p0, p0 + 0.5, u);
    panel("# OPA / Cedar policy\ntest viewer_cannot_delete\ntest editor_can_write\ntest cross_tenant_denied\n…", pA, "violet");
    const ROLES = ["owner", "editor", "viewer"], ACTS = ["read", "write", "share", "delete"];
    tests.forEach((x, i) => { const t = p0 + 1.0 + i * 0.25; pop(x, S(t - 0.4, t - 0.1, u)); tint(x, colLerp(C.dim, C.teal, S(t, t + 0.25, u)), 0.4); });
    ACTS.forEach((a, c) => label(a, V(5.6 + c * 1.1, 3.85, 0), "small", pA));
    ROLES.forEach((r, i) => label(r, V(4.4, 3.2 - i * 0.75, 0), "small", pA));
    label("every role × action tested ✓", V(7.2, 0.6, 0.4), "tag teal", S(p0 + 4.2, p0 + 4.7, u));
    fx("sparkle", V(7.2, 2.4, 0.4), u, p0 + 4.0, { pal: "teal", size: 1.3 });
    keyTag("Data-dependent rules → ABAC", S(lt(2) + 4.8, lt(2) + 5.6, u), "violet");
  } };
})();

lessonRun({
  course: "Production", n: 2, title: "Authorization", color: C.violet,
  takeaway: "Check on the server, for every request and every object; deny by default; test the policy.",
  beats: [
    { t: "Check every request", scene: FILM[2] },
    { t: "Check every object", scene: B2 },
    { t: "Roles and inheritance", scene: B3 },
    { t: "Rules that need data", scene: B4 },
  ],
});
