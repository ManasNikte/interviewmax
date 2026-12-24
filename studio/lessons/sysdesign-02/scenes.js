// Lesson video sysdesign-02 · Load balancing. Beat 1 reuses the film's load-balancing scene; beats 2-5 cover uneven
// requests, the round-robin / least-connections code problem, L4 vs L7, and health checks, draining and LB redundancy.
// Every frame is a pure function of (u, lt).
import { THREE, C, S, win, V, clamp, glow, box, at, setOpacity, pop, tint, colLerp, cell, cyl, mat, server,
  label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, user, lbBox, hurt, mkPool, flow, legs, place, poly, lineV } from "../../kits/sysdesign/kit.js";

const panel = (text, a, cls = "", y = 290, x = 110) => screenLabel(text, x, y, "panel " + cls, a);
const cone = (color) => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.5, 24), glow(color, 0.6)); return m; };

// 2 · Uneven requests: round robin piles exports onto A; least connections steers around it
const B2 = (() => {
  const g = new THREE.Group(); const SXS = [-0.8, 2.6, 6.0];
  const cl = user(C.blue); at(cl, -7.6, 0, 0); g.add(cl);
  const lb = lbBox(); at(lb, -4.4, 0.45, 0); g.add(lb);
  const sv = SXS.map((x) => { const s = server(C.teal, 1, 1.6, 1); at(s, x, 0, 0); g.add(s); return s; });
  const stacks = SXS.map(() => Array.from({ length: 6 }, () => { const b = cell(C.amber, 0.7, 0.26, 0.7, 0.5); g.add(b); return b; }));
  const pk = mkPool(g, 8);
  const GAP = 0.62, DUR = 1.0, SHORT = 0.7;
  // every request: emission time, type, target; a pure function of the line starts
  function sim(lt) {
    const t0 = lt(1) + 0.3, tLC = lt(2) + 0.6, tEnd = lt(3) - 0.8; const R = [];
    for (let e = 0; ; e++) {
      const te = t0 + e * GAP; if (te > tEnd) break;
      let s, exp = false;
      if (te < tLC) { s = e % 3; exp = s === 0 && e < 9; }
      else { const cnt = [0, 1, 2].map((i) => R.filter((r) => r.s === i && r.te + DUR <= te + DUR && te + DUR < r.done).length);
        s = cnt.indexOf(Math.min(...cnt)); }
      R.push({ e, te, s, exp, done: te + DUR + (exp ? 1e9 : SHORT) });
    }
    return R;
  }
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0.6, 9.5, 15.5), V(0.6, 1.4, 0)]], 0.5);
    const R = sim(lt), tLC = lt(2) + 0.6;
    const fl = R.filter((r) => u >= r.te && u < r.te + DUR);
    pk.forEach((p, j) => { const r = fl[j]; if (!r) { p.visible = false; return; }
      p.visible = true; p.scale.setScalar(r.exp ? 1.5 : 1); p.position.copy(poly([V(-7.6, 1.1, 0), V(-4.4, 1.0, 0), V(SXS[r.s], 1.0, 0.75)], (u - r.te) / DUR));
      tint(p, r.exp ? C.red : C.amber, 1.0); });
    // open connections stack on top of each server
    const open = [0, 1, 2].map((i) => R.filter((r) => r.s === i && u >= r.te + DUR && u < r.done));
    stacks.forEach((st, i) => st.forEach((b, j) => { const r = open[i][j]; if (!r) { b.visible = false; return; }
      pop(b, S(r.te + DUR, r.te + DUR + 0.15, u)); b.position.set(SXS[i], 1.78 + j * 0.32, 0); tint(b, r.exp ? C.red : C.amber, 0.5); }));
    const tStuck = R.filter((r) => r.exp).map((r) => r.te + DUR).at(-1) ?? 1e9;
    hurt(sv[0], S(tStuck, tStuck + 0.4, u) * 0.8);
    fx("fire", V(SXS[0], 0.2, 0.7), u, tStuck, { until: lt(3) - 0.6, w: 22, size: 0.9 });   // A is overloaded
    label("5 ms", V(-6.6, 2.6, 0), "code amber", S(lt(0) + 1.6, lt(0) + 2.2, u) * (1 - S(lt(1), lt(1) + 0.4, u)));
    label("30 s export", V(-3.8, 2.6, 0), "code red", S(lt(0) + 2.8, lt(0) + 3.4, u) * (1 - S(lt(1), lt(1) + 0.4, u)));
    label(u < tLC ? "round robin: A, B, C, A, …" : "least connections: fewest open", V(-4.4, 2.2, 0), "code " + (u < tLC ? "" : "teal"), S(lt(1), lt(1) + 0.5, u));
    ["A", "B", "C"].forEach((s, i) => label(`${s} · ${open[i].length} open`, V(SXS[i], -0.5, 1.2), "small " + (i === 0 && u > tStuck ? "red" : ""), S(0.4, 1.0, u)));
    label("A: 3 exports, still gets its turn", V(SXS[0] + 1.2, 4.5, 0), "tag red", win(tStuck + 0.4, tLC + 0.6, u));
    label("A skipped until it frees up", V(SXS[0] + 1.2, 4.5, 0), "tag teal", S(tLC + 1.4, tLC + 2.0, u));
    keyTag("Uneven work → least connections", S(lt(2) + 3.6, lt(2) + 4.4, u), "teal");
  } };
})();

// 3 · In code: the round-robin cursor, the skip over an unhealthy server, least-connection counts and the tie-break
const B3 = (() => {
  const g = new THREE.Group(); const XS = [4.8, 6.8, 8.8], NM = ["a", "b", "c"];
  const slots = XS.map((x) => { const c = cell(C.teal, 1.5, 0.7, 1.4, 0.4); at(c, x, 0.35, 0); g.add(c); return c; });
  const cur = cone(C.amber); cur.rotation.x = 0; g.add(cur);
  const cnt = XS.map(() => Array.from({ length: 3 }, () => { const b = cell(C.violet, 0.5, 0.3, 0.5, 0.5); g.add(b); return b; }));
  const out = mkPool(g, 1, C.amber, 0.4)[0];
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(6.4, 6.5, 11), V(6.4, 1.3, 0)]], 0.3);
    // round robin: picks at these times return a, b, c, a (cursor index after each)
    const T0 = lt(0) + (lt(1) - lt(0)) * 0.42, dT = (lt(1) - T0 - 0.8) / 4;
    const P = [0, 1, 2, 3].map((i) => T0 + i * dT);
    let c = 0; P.forEach((t) => { if (u >= t + 0.3) c = (c + 1) % 3; });
    // b goes down; next pick walks b → c, returns c, cursor → a
    const tDown = lt(1) + 0.4, tWalk = lt(1) + (lt(2) - lt(1)) * 0.35, tRet = tWalk + 1.2;
    const bDown = S(tDown, tDown + 0.4, u) * (1 - S(lt(2) - 0.2, lt(2) + 0.2, u));
    let cx = XS[c];
    if (u >= tWalk) cx = XS[1] + (XS[2] - XS[1]) * S(tWalk, tWalk + 0.7, u);
    if (u >= tRet) cx = XS[2] + (XS[0] - XS[2]) * S(tRet, tRet + 0.6, u);
    const rrOn = 1 - S(lt(2) - 0.3, lt(2) + 0.2, u);
    cur.position.set(cx, 0.35, 1.3); cur.rotation.x = -Math.PI / 2; pop(cur, S(T0 - 0.6, T0 - 0.2, u) * rrOn);
    // which slot just returned (a pulse)
    const pulse = (i, t) => win(t, t + 0.6, u, 0.2) * (u >= t ? 1 : 0);
    // least connections: example 2 of the problem: pick a, pick b, release a, pick a, pick c
    const L0 = lt(2) + 1.2, L = [L0, L0 + 1.1, L0 + 2.2, lt(3) + 1.2, lt(3) + 2.6];
    const counts = [0, 0, 0]; const ops = [["pick", 0], ["pick", 1], ["rel", 0], ["pick", 0], ["pick", 2]];
    ops.forEach(([o, i], j) => { if (u >= L[j] + 0.3) counts[i] += o === "pick" ? 1 : -1; });
    const tNone = lt(3) + (lt(4) - lt(3)) * 0.62, none = S(tNone, tNone + 0.4, u);
    slots.forEach((s, i) => { pop(s, S(0.4 + i * 0.15, 0.9 + i * 0.15, u));
      const hl = Math.max(...P.map((t, j) => (([0, 1, 2, 0][j] === i ? pulse(i, t) : 0))), i === 2 ? pulse(2, tRet - 0.2) : 0,
        ...ops.map(([o, k], j) => (o === "pick" && k === i ? pulse(i, L[j]) : 0)));
      tint(s, colLerp(colLerp(C.teal, C.amber, hl), C.red, Math.max(i === 1 ? bDown : 0, none)), 0.45); });
    const lcOn = S(lt(2) - 0.2, lt(2) + 0.4, u);
    cnt.forEach((st, i) => st.forEach((b, j) => { pop(b, lcOn * (j < counts[i] ? 1 : 0)); b.position.set(XS[i], 0.85 + j * 0.34, 0); }));
    // labels
    NM.forEach((n, i) => label(n, V(XS[i], 0.35, 0.9), "num s", S(0.5, 1.0, u)));
    label("cursor", V(XS[0] - 1.3, 0.35, 1.6), "small amber", S(T0 - 0.4, T0, u) * (1 - S(T0 + 1.2, T0 + 1.6, u)));
    label("b · down", V(XS[1], 1.9, 0), "tag red", bDown);
    label("skip b → return c", V(XS[2], 2.1, 0), "tag amber", win(tWalk + 0.4, lt(2) - 0.3, u));
    label("cursor = after c (wraps to a)", V(XS[1], 3.0, -0.6), "code teal", S(tRet + 0.4, tRet + 1.0, u) * rrOn);
    cnt.forEach((_, i) => label(String(counts[i]), V(XS[i] + 1.0, 1.2, 0), "num s violet", lcOn * (1 - none)));
    label("tie a = c = 0 → a (first in list)", V(XS[1], 2.6, 0), "tag violet", win(lt(3) + 0.8, lt(3) + 2.4, u));
    label("all down → null", V(XS[1], 2.0, 0), "tag red", none);
    const rr = ["pick() → a   cursor → b", "pick() → b   cursor → c", "pick() → c   cursor → a", "pick() → a   cursor → b"];
    const nShown = P.filter((t) => u >= t).length;
    panel("round robin\n" + rr.slice(0, nShown).join("\n") + (u >= tDown ? "\ndown(b)" : "") + (u >= tWalk ? "\npick() → c   cursor → a" : ""),
      S(T0 - 0.5, T0, u) * rrOn);
    const lc = ["pick() → a     [1, 0, 0]", "pick() → b     [1, 1, 0]", "release(a)     [0, 1, 0]", "pick() → a     [1, 1, 0]", "pick() → c     [1, 1, 1]"];
    const nL = L.filter((t) => u >= t).length;
    panel("least connections   counts [a, b, c]\n" + lc.slice(0, nL).join("\n") + (u >= tNone ? "\nall down: pick() → null" : ""), lcOn, "violet");
    keyTag("Cursor → just after the pick", S(tRet + 1.0, tRet + 1.8, u), "amber");
  } };
})();

// 4 · Layer 4 vs layer 7: IP + port only vs path routing, TLS termination, retries, sticky sessions
const B4 = (() => {
  const g = new THREE.Group(); const UZ = [-2.2, 0, 2.2];
  UZ.forEach((z, i) => { const m = user(i === 2 ? C.pink : C.blue); at(m, -7.6, 0, z); g.add(m); });
  const lb = lbBox(C.violet, 1.25); at(lb, -3.0, 0.56, 0); g.add(lb);
  const SP = [V(3.0, 0, -2.6), V(5.0, 0, -2.6), V(3.0, 0, 2.6), V(5.0, 0, 2.6)]; const PZ = SP.map((p) => p.z);
  const sv = SP.map((p, i) => { const s = server(i < 2 ? C.teal : C.blue, 1, 1.5, 1); s.position.copy(p); g.add(s); return s; });
  const tgt = (i) => V(SP[i].x - 0.6, 1.0, SP[i].z);
  const pk = mkPool(g, 8, C.grey), rp = mkPool(g, 1, C.teal, 0.3)[0];
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(-0.6, 13.5, 11.5), V(-0.6, 0.6, 0)]], 0.5);
    const t7 = lt(1) + 0.2, tTLS = lt(2), tSticky = lt(3) + 0.3, tFail = lt(2) + (lt(3) - lt(2)) * 0.45;
    const L4 = u < t7;
    tint(lb, colLerp(C.grey, C.violet, S(t7 - 0.3, t7 + 0.3, u)), 0.45);
    const failK = win(tFail, lt(3) + 0.6, u, 0.3); hurt(sv[0], failK);
    flow(pk, u, { t0: lt(0) + 1.4, gap: 0.42, dur: 1.5, path: (e, k) => {
      const te = lt(0) + 1.4 + e * 0.42; const type = e % 2; let s;
      if (te < t7) s = e % 4;                                         // L4: content-blind spread
      else if (te > tSticky && e % 3 === 2) s = 1;                    // sticky: the pink user always lands on api-2
      else s = type === 0 ? (te > tFail - 0.8 && te < lt(3) + 0.4 ? 1 : (e >> 1) % 2) : 2 + (e >> 1) % 2;
      const uz = te > tSticky && e % 3 === 2 ? UZ[2] : UZ[e % 3 === 2 ? 1 : e % 3];
      return poly([V(-7.6, 1.1, uz), V(-3.0, 1.1, 0), tgt(s)], k); },
      color: (e, k) => { const te = lt(0) + 1.4 + e * 0.42; if (te < t7) return C.grey;
        if (te > tSticky && e % 3 === 2) return C.pink;
        const c = e % 2 === 0 ? C.teal : C.blue; return u > tTLS && k < 0.45 ? C.grey : c; } });
    // a retried request: to the failed api-1, bounced, sent to api-2
    place(rp, legs(u, tFail + 0.6, [[0.9, V(-3.0, 1.1, 0), tgt(0)], [0.6, tgt(0), V(-3.0, 1.1, 0)], [0.9, V(-3.0, 1.1, 0), tgt(1)]]));
    // labels
    label(L4 ? "layer 4: sees IP + port" : "layer 7: reads the HTTP request", V(-3.0, 2.5, 0), "code " + (L4 ? "" : "violet"), S(lt(0) + 1.0, lt(0) + 1.6, u));
    label("10.0.0.7 : 443", V(-5.6, 2.0, -1.2), "small", win(lt(0) + 2.0, t7, u));
    label("content: ? (blind)", V(0.4, 2.0, -1.0), "small red", win(lt(0) + 3.0, t7, u));
    label("api pool", V(6.7, 0.8, -2.6), "tag teal", S(t7 + 0.8, t7 + 1.4, u));
    label("static pool", V(6.8, 0.8, 2.6), "tag blue", S(t7 + 0.8, t7 + 1.4, u));
    label("GET /api/orders", V(0.2, 2.1, -1.8), "code teal", win(t7 + 1.6, lt(2), u));
    label("GET /static/logo.png", V(0.2, -0.2, 2.2), "code blue", win(t7 + 2.2, lt(2), u));
    label("TLS ends here · encrypted → plain HTTP", V(-3.0, -0.6, 1.6), "tag amber", win(tTLS + 0.4, tFail + 0.4, u));
    label("api-1 fails → retry on api-2", V(1.0, 1.8, -3.0), "tag red", win(tFail + 0.8, lt(3) + 0.6, u));
    label("sticky: cookie → same server every time", V(-1.0, -0.6, 2.4), "tag violet", S(tSticky + 0.8, tSticky + 1.4, u));
    label("uneven load", V(5.0, 2.3, -2.6), "small amber", S(tSticky + 2.4, tSticky + 3.0, u));
    keyTag("L7 reads HTTP · L4 sees IP + port", S(lt(2) - 1.2, lt(2) - 0.4, u), "violet");
  } };
})();

// 5 · Health checks, in-flight requests, draining, and a redundant balancer
const B5 = (() => {
  const g = new THREE.Group(); const ZS = [-3.0, 0, 3.0], SX = 3.4;
  const lb = lbBox(); at(lb, -3.2, 0.45, 0.9); g.add(lb);
  const lb2 = lbBox(); at(lb2, -3.2, 0.45, -1.4); g.add(lb2);
  const sv = ZS.map((z) => { const s = server(C.teal, 1, 1.6, 1); at(s, SX, 0, z); g.add(s); return s; });
  const hc = mkPool(g, 3, C.violet, 0.22), tr = mkPool(g, 6);
  const inf = ZS.map(() => Array.from({ length: 3 }, () => { const b = cell(C.amber, 0.45, 0.24, 0.45, 0.5); g.add(b); return b; }));
  const fip = cyl(0.35, 0.08, mat(C.amber, { e: C.amber, ei: 0.6 })); g.add(fip);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 13.5, 11.5), V(0, 0.6, 0)]], 0.5);
    // health checks: one round every 1.3 s of film time stands for every 5 s; S2 fails rounds 2, 3, 4
    const H0 = lt(0) + 2.2, HD = 1.3, NR = 4;
    const round = Math.floor((u - H0) / HD); const rk = ((u - H0) / HD) % 1;
    const failN = clamp(round - 0, 0, 3) * (u > H0 + HD ? 1 : 0);
    const fails = u < H0 + HD ? 0 : Math.min(3, Math.floor((u - H0 - HD * 0.6) / HD));
    const tOut = H0 + HD * 3.6, out = S(tOut, tOut + 0.4, u);
    hc.forEach((p, i) => { const on = round >= 0 && round < NR && u < lt(1); if (!on) { p.visible = false; return; }
      p.visible = true; p.scale.setScalar(1); const k = rk < 0.5 ? rk * 2 : 2 - rk * 2;
      if (i === 1 && round >= 1 && rk >= 0.5) { p.visible = false; return; }
      p.position.copy(lineV(V(-2.4, 1.2, 0.9), V(SX - 0.6, 1.4, ZS[i]), k)); });
    hurt(sv[1], Math.max(S(H0 + HD, H0 + HD + 0.3, u) * 0.6, out));
    // in-flight requests on S2 (one is a payment) finish or time out; S3 drains for a deploy
    const tDr = lt(2) + 0.6, drain = (j) => S(tDr + 1.0 + j * 0.9, tDr + 1.2 + j * 0.9, u), tUpd = tDr + 4.0;
    inf.forEach((st, i) => st.forEach((b, j) => {
      let k = 0;
      if (i === 1) k = (j < 2 ? 1 : 0) * S(H0, H0 + 0.3, u) * (1 - S(lt(1) + 2.4 + j * 0.8, lt(1) + 2.6 + j * 0.8, u));
      if (i === 2) k = S(H0, H0 + 0.3, u) * (1 - drain(j)) + S(tUpd + 0.6 + j * 0.3, tUpd + 0.8 + j * 0.3, u);
      if (i === 0) k = (j < 2 ? 1 : 0) * S(H0, H0 + 0.3, u);
      pop(b, k); b.position.set(SX + 1.1, 0.12 + j * 0.3, ZS[i]); tint(b, i === 1 && j === 0 ? C.red : C.amber, 0.5); }));
    tint(sv[2].children[0], colLerp(0x1c2a35, C.violet, win(tUpd - 0.2, tUpd + 1.4, u, 0.3)), 0.5);
    // live traffic: avoids S2 once it's out, and S3 while it drains
    const tLB = lt(3) + 1.2, lbDead = S(tLB, tLB + 0.4, u);
    const via = (te) => (te > tLB + 0.6 ? V(-2.4, 1.0, -1.4) : V(-2.4, 1.0, 0.9));
    flow(tr, u, { t0: lt(0) + 1.0, gap: 0.5, dur: 1.4, path: (e, k) => { const te = lt(0) + 1.0 + e * 0.5;
      const alive = [0, 1, 2].filter((i) => !(i === 1 && te > tOut - 0.6) && !(i === 2 && te > tDr - 0.5 && te < tUpd + 0.6) && !(i === 1 && te > tLB - 4));
      const s = alive[e % alive.length]; return poly([V(-7.4, 1.1, 0), via(te), V(SX - 0.6, 1.0, ZS[s])], k); },
      each: (p, e) => { const te = lt(0) + 1.0 + e * 0.5; if (te > tLB - 0.6 && te < tLB + 0.6) p.visible = false; } });
    // the balancer pair: LB1 dies, the floating IP moves to LB2
    pop(lb2, S(lt(3) + 0.2, lt(3) + 0.7, u)); tint(lb, colLerp(C.violet, C.red, lbDead), 0.45);
    const fm = S(tLB + 0.4, tLB + 1.2, u); fip.position.copy(V(-3.2, 1.25, 0.9).lerp(V(-3.2, 1.25, -1.4), fm)); fip.position.y += Math.sin(Math.PI * fm) * 0.8;
    pop(fip, S(lt(3) + 0.6, lt(3) + 1.0, u));
    fx("poof", V(SX, 1.2, ZS[1]), u, tOut, { size: 1.1 });                 // S2 removed from rotation
    fx("boom", V(-3.2, 0.9, 0.9), u, tLB, { size: 1.0 });                   // the primary balancer dies
    // labels
    const ck = (i) => (i === 1 ? ["✓", "✗", "✗ ✗", "✗ ✗ ✗"][clamp(round, 0, 3)] : "✓".repeat(clamp(round + 1, 1, 4)));
    ZS.forEach((z, i) => label(`S${i + 1}  ${ck(i)}`, V(SX, 2.4, z), "small " + (i === 1 && round >= 1 ? "red" : "teal"), win(H0, lt(1) + 0.4, u)));
    label("GET /health every 5 s", V(-0.4, 2.5, -1.6), "code violet", win(lt(0) + 1.6, lt(1) + 0.4, u));
    label("3 fails × 5 s ≈ 15 s to notice", V(-0.4, 2.5, -1.6), "code red", 0);
    label("3 fails × 5 s ≈ 15 s → out", V(0.6, 0.2, 1.0), "tag red", S(tOut, tOut + 0.5, u) * (1 - S(lt(2) - 0.3, lt(2), u)));
    label("in flight: finish or time out", V(SX + 3.2, 0.8, ZS[1]), "small amber", win(lt(1) + 0.4, lt(2), u));
    label("payment retried blindly → charged twice", V(-1.2, 3.3, 0), "tag red", win(lt(1) + (lt(2) - lt(1)) * 0.45, lt(1) + (lt(2) - lt(1)) * 0.75, u));
    label("Idempotency-Key: 7f3a → safe to retry", V(-1.2, 3.3, 0), "tag teal", win(lt(1) + (lt(2) - lt(1)) * 0.76, lt(2) + 0.2, u));
    label(u < tUpd ? "S3 draining: no new traffic" : "S3 updated (v2), back in", V(SX + 2.6, 0.2, ZS[2]), "tag " + (u < tUpd ? "amber" : "violet"), win(tDr, lt(3) + 0.4, u));
    label(lbDead > 0.5 ? "LB 1 down" : "LB 1 · active", V(-3.2, -0.3, 2.4), "small " + (lbDead > 0.5 ? "red" : "violet"), S(lt(3), lt(3) + 0.5, u));
    label(fm > 0.5 ? "LB 2 · now active" : "LB 2 · standby", V(-5.4, 1.4, -1.4), "small " + (fm > 0.5 ? "teal" : "dim"), S(lt(3) + 0.3, lt(3) + 0.8, u));
    label("floating IP", V(-3.2, 2.5, 0.9).lerp(V(-3.2, 2.5, -1.4), fm), "small amber", S(lt(3) + 0.7, lt(3) + 1.2, u));
    keyTag("Detection = interval × threshold", S(tOut + 0.6, tOut + 1.4, u), "amber");
  } };
})();

lessonRun({
  course: "System design", n: 2, title: "Load balancing", color: C.teal,
  takeaway: "Pick the algorithm by request shape, check health, drain before deploys, run two.",
  beats: [
    { t: "One address in front", scene: FILM[2] },
    { t: "Uneven requests", scene: B2 },
    { t: "The balancer, in code", scene: B3 },
    { t: "Layer 4 vs layer 7", scene: B4 },
    { t: "Health checks, draining", scene: B5 },
  ],
});
