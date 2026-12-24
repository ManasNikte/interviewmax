// Lesson video sysdesign-11 · CAP theorem. Beat 1 reuses the film's CAP scene; beats 2-4 cover what the quiz, exercises,
// assignment and the code problem test: CP vs AP behaviour, quorums (R + W > N), PACELC. Pure functions of (u, lt).
import { THREE, C, S, V, lerp, clamp, win, box, mat, glow, setOpacity, tint, colLerp, label, screenLabel, keyTag, fx, camKeys, pop, cell, dbCyl } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, legs, place, user, mkPool, ring, hop } from "../../kits/sysdesign/kit.js";

const panel = (text, a, cls = "", y = 290, x = 110) => screenLabel(text, x, y, "panel " + cls, a);
const pk = (g, color, s = 0.3) => { const p = new THREE.Mesh(new THREE.BoxGeometry(s, s * 0.7, s), glow(color, 1.1)); p.visible = false; g.add(p); return p; };

// 2 · CP vs AP: a lone replica on the small side of a partition gets a write
const B2 = (() => {
  const g = new THREE.Group();
  const NP = [V(-6.2, 0, 0), V(-3.4, 0, 0), V(3.2, 0, 0)], NN = ["A", "B", "C"];
  const db = NP.map((p) => { const d = dbCyl(C.blue, 0.8, 1.4); d.position.copy(p); g.add(d); return d; });
  const wall = box(0.14, 2.8, 5.4, mat(C.red, { e: C.red, ei: 0.6, op: 0.35 }), 0.02); g.add(wall);
  const cu = user(C.pink); cu.position.set(7.6, 0, 0.6); g.add(cu);
  const wCP = pk(g, C.amber), wAP = pk(g, C.amber), s1 = pk(g, C.teal), s2 = pk(g, C.teal);
  const U = V(7.6, 1.2, 0.6), CT = V(3.2, 1.7, 0);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 8.5, 17), V(0, 1.4, 0)]], 0.6);
    const wl = S(lt(2) + 0.2, lt(2) + 1.0, u) * (1 - S(lt(5) + 1.6, lt(5) + 2.4, u));
    wall.position.set(0.0, lerp(8, 1.4, wl), 0); setOpacity(wall, wl);
    // CP: the write goes in, bounces back rejected
    const tC = lt(3) + 0.3, rc = legs(u, tC, [[1.0, U, CT], [1.0, CT, U]]); place(wCP, rc); if (rc) tint(wCP, rc.i ? C.red : C.amber);
    // AP: the write is accepted on C alone
    const tA = lt(4) + 0.3, ra = legs(u, tA, [[1.0, U, CT], [0.3, CT]]); place(wAP, ra);
    const acc = S(tA + 1.0, tA + 1.4, u);
    // heal: C syncs to A and B
    const tH = lt(5) + 2.4; place(s1, legs(u, tH, [[1.4, CT, V(-1.0, 2.6, 0), V(-6.2, 1.7, 0)]])); place(s2, legs(u, tH, [[1.1, CT, V(-3.4, 1.7, 0)]]));
    const merged = S(tH + 1.0, tH + 1.4, u);
    tint(db[2], colLerp(colLerp(C.blue, C.amber, acc), C.teal, merged), 0.4);
    db.forEach((d, i) => { if (i < 2) tint(d, colLerp(C.blue, C.teal, merged), 0.4); });
    fx("boom", CT, u, tC + 0.95, { size: 1.0 });                                   // CP: the write is rejected
    fx("sparkle", V(-4.8, 2.2, 0), u, tH + 1.1, { pal: "teal", size: 1.3 });      // healed and merged: consistent again
    label("C: latest write, or an error · linearizable", V(0, 5.0, 0), "tag violet", S(lt(0) + 1.2, lt(0) + 2, u) * (1 - S(lt(2) - 0.4, lt(2), u)));
    label("not the C in ACID", V(0, 4.1, 0), "small", S(lt(0) + 3.5, lt(0) + 4.2, u) * (1 - S(lt(1) - 0.2, lt(1) + 0.3, u)));
    label("A: every request gets a non-error answer", V(0, 4.1, 0), "tag amber", S(lt(1) + 0.2, lt(1) + 0.9, u) * (1 - S(lt(2) - 0.4, lt(2), u)));
    NN.forEach((n, i) => label(n, NP[i].clone().add(V(0, 2.3, 0)), "num s", S(0.4, 1.2, u)));
    label("partition", V(0.0, 3.5, 0), "tag red", wl * S(lt(2) + 0.8, lt(2) + 1.4, u));
    label("majority side", V(-4.8, -0.6, 1.4), "small", S(lt(2) + 1.0, lt(2) + 1.6, u));
    label("client", V(7.6, -0.5, 1.6), "small", S(lt(2) + 1.0, lt(2) + 1.6, u));
    // cart contents on each side
    const cartAB = merged > 0.5 ? "cart: pen, mug, book" : u > lt(4) + 1.5 ? "cart: pen, mug" : "cart: pen";
    const cartC = merged > 0.5 ? "cart: pen, mug, book" : acc > 0.5 ? "cart: pen, book" : "cart: pen";
    label(cartAB, V(-4.8, 3.3, 0), "code " + (merged > 0.5 ? "teal" : ""), S(lt(2) + 1.2, lt(2) + 1.8, u));
    label(cartC, V(3.2, 3.3, 0), "code " + (merged > 0.5 ? "teal" : acc > 0.5 ? "amber" : ""), S(lt(2) + 1.2, lt(2) + 1.8, u));
    label("CP: 1 of 2 needed → reject / timeout", V(4.4, 4.4, 0), "tag red", win(tC + 1.0, lt(4) + 0.1, u));
    label("etcd · ZooKeeper · HBase", V(4.4, -0.9, 1.4), "small dim", win(tC + 1.3, lt(4) + 0.1, u));
    label("AP: accepted on 1 replica · repair later", V(4.4, 4.4, 0), "tag amber", win(tA + 1.2, lt(5) + 1.6, u));
    label("Dynamo · Cassandra (low CL)", V(4.4, -0.9, 1.4), "small dim", win(tA + 1.4, lt(5) + 1.6, u));
    label("merge: last write wins · union · CRDT", V(-0.6, 4.4, 0), "tag teal", S(tH + 1.3, tH + 2.0, u));
    keyTag("CP refuses · AP accepts, merges later", S(lt(5) + 0.4, lt(5) + 1.2, u), "amber");
  } };
})();

// 3 · Quorums: R + W > N means every read set overlaps every write set
const B3 = (() => {
  const g = new THREE.Group(); const XS = [3.0, 5.2, 7.4, 9.6], NN = ["A", "B", "C", "D"];
  const db = XS.map((x) => { const d = dbCyl(C.blue, 0.75, 1.3); d.position.set(x, 0, 0); g.add(d); return d; });
  const wr = XS.map((x) => { const r = ring(1.05, C.teal, 0.06); r.position.set(x, 0.05, 0); g.add(r); return r; });
  const rr = XS.map((x) => { const r = ring(1.3, C.violet, 0.06); r.position.set(x, 0.05, 0); g.add(r); return r; });
  const cl = cell(C.grey, 1.0, 0.6, 1.0, 0.4); cl.position.set(6.3, 4.4, -2.2); g.add(cl);
  const W = [0, 1].map(() => pk(g, C.teal)), R = [0, 1].map(() => pk(g, C.violet));
  const CP = V(6.3, 4.1, -2.2), top = (i) => V(XS[i], 1.6, 0);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(5.0, 9, 19.5), V(5.0, 1.6, 0)]], 0.5);
    const four = S(lt(4) - 0.2, lt(4) + 0.4, u);
    db.forEach((d, i) => pop(d, i < 3 ? S(0.3 + i * 0.15, 0.8 + i * 0.15, u) : four));
    pop(cl, S(0.6, 1.2, u));
    // phase 1 (N = 3): write to A, B; read B, C. Phase 2 (N = 4): write to A, B; read C, D
    const p2 = u > lt(4) - 0.2;
    const tw = p2 ? lt(4) + 0.8 : lt(1) + 1.2, tr = p2 ? lt(4) + 3.2 : lt(2) + 0.4;
    const WS = [0, 1], RS = p2 ? [2, 3] : [1, 2];
    W.forEach((p, j) => place(p, legs(u, tw, [[1.0, CP, top(WS[j])]])));
    R.forEach((p, j) => { const r = legs(u, tr, [[0.9, CP, top(RS[j])], [0.9, top(RS[j]), CP]]); place(p, r); });
    const wDone = S(tw + 0.9, tw + 1.1, u), rDone = S(tr + 0.8, tr + 1.0, u);
    const has = (i) => WS.includes(i) && wDone > 0.5;
    db.forEach((d, i) => tint(d, colLerp(C.blue, C.teal, has(i) ? 1 : 0), 0.4));
    const ringsOn = p2 ? 1 : 1 - S(lt(4) - 0.6, lt(4) - 0.2, u);
    wr.forEach((r, i) => { pop(r, WS.includes(i) ? wDone * ringsOn : 0); });
    rr.forEach((r, i) => { pop(r, RS.includes(i) ? rDone * ringsOn : 0); });
    fx("sparkle", V(XS[1], 2.0, 0), u, lt(2) + 1.25, { pal: "teal", size: 1.2 });   // the read meets the latest write on B
    NN.forEach((n, i) => label(n, V(XS[i], -0.5, 1.3), "num s", i < 3 ? S(0.5, 1.2, u) : four));
    db.forEach((d, i) => label(has(i) ? "v2" : "v1", V(XS[i], 2.1, 0), "code " + (has(i) ? "teal" : ""), i < 3 ? S(0.6, 1.2, u) : four));
    label("client", V(6.3, 5.2, -2.2), "small", S(0.6, 1.2, u));
    label("write set {A, B}", V(4.1, -1.6, 1.6), "small teal", wDone * ringsOn);
    label(p2 ? "read set {C, D}" : "read set {B, C}", V(p2 ? 8.5 : 6.3, -2.3, 1.6), "small violet", rDone * ringsOn);
    label("read returns v2 ✓", V(XS[1], 3.0, 0), "tag teal", p2 ? 0 : S(tr + 1.0, tr + 1.5, u) * (1 - S(lt(4) - 0.6, lt(4) - 0.2, u)));
    label("read returns v1 · stale ✗", V(8.5, 3.0, 0), "tag red", p2 ? S(tr + 1.0, tr + 1.5, u) : 0);
    const P1 = "N = 3   W = 2   R = 2\nR + W = 4 > 3  ✓ overlap";
    const P2 = "N = 4   W = 2   R = 2\nR + W = 4 = N  ✗ no overlap";
    const P3 = "reachable ≥ quorum  → ok\n  (quorum = W for writes,\n             R for reads)\nCP:  else → reject\nAP:  1 or more → sloppy\n     0 → reject";
    panel(P1, S(lt(1) - 0.3, lt(1) + 0.4, u) * (1 - S(lt(4) - 0.3, lt(4), u)), lt(3) < u ? "teal" : "");
    panel(P2, S(lt(4) - 0.1, lt(4) + 0.4, u) * (1 - S(lt(5) - 0.3, lt(5), u)), "red");
    panel(P3, S(lt(5) - 0.1, lt(5) + 0.4, u), "amber");
    keyTag("Overlap needs R + W > N", S(lt(3) + 1.0, lt(3) + 1.8, u), "teal");
  } };
})();

// 4 · PACELC: with no partition, every consistent write still waits for the far replica
const B4 = (() => {
  const g = new THREE.Group();
  const D1 = V(-4.0, 0, 0), D2 = V(6.4, 0, 0);
  const d1 = dbCyl(C.blue, 0.85, 1.5), d2 = dbCyl(C.blue, 0.85, 1.5); d1.position.copy(D1); d2.position.copy(D2); g.add(d1, d2);
  const p1 = box(5.2, 0.1, 4.4, mat(0xe4e0d6, { r: 0.9 }), 0.04), p2 = box(3.4, 0.1, 4.4, mat(0xe4e0d6, { r: 0.9 }), 0.04);
  p1.position.set(-5.6, -0.04, 0); p2.position.set(6.4, -0.04, 0); g.add(p1, p2);
  const us = user(C.pink); us.position.set(-7.2, 0, 0.6); g.add(us);
  const a = pk(g, C.amber), b = pk(g, C.teal), c = pk(g, C.grey, 0.24);
  const U = V(-7.2, 1.2, 0.6), T1 = V(-4.0, 1.8, 0), T2 = V(6.4, 1.8, 0);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(-0.5, 8.5, 17.5), V(-0.5, 1.4, 0)]], 0.5);
    // consistent write: user → near → far → near → user
    const tw = lt(2) + 0.2, LEG = [[0.6, U, T1], [1.4, T1, T2], [1.4, T2, T1], [0.6, T1, U]];
    const rw = legs(u, tw, LEG); place(a, rw);
    let ms = 0; if (rw) ms = rw.i === 0 ? 0 : rw.i === 1 ? Math.round(rw.k * 40) : rw.i === 2 ? 40 + Math.round(rw.k * 40) : 81; else if (u > tw) ms = 82;
    // fast write: user → near → user, then the far copy catches up
    const tf = lt(3) + 0.2; const rf = legs(u, tf, [[0.6, U, T1], [0.6, T1, U]]); place(b, rf);
    const rs = legs(u, tf + 1.2, [[3.0, T1, T2]]); place(c, rs);
    const far = S(tf + 4.0, tf + 4.3, u);
    tint(d2, colLerp(C.blue, C.amber, S(tf + 0.6, tf + 0.9, u) * (1 - far)), 0.4);
    fx("zap", T1.clone().add(V(-0.6, 0, 0.3)), u, tf + 0.6, { to: U, pal: "elec" });   // the fast path: answered from the near copy
    label("if Partition: A or C   ·   Else: Latency or Consistency", V(0.5, 5.0, 0), "code violet", S(lt(0) + 1.5, lt(0) + 2.3, u));
    label("region 1", V(-5.6, -0.6, 2.6), "small", S(0.5, 1.2, u)); label("region 2", V(6.4, -0.6, 2.6), "small", S(0.5, 1.2, u));
    label("80 ms there and back", V(1.2, 0.9, 0), "small amber", S(lt(1) + 1.5, lt(1) + 2.2, u));
    label(`consistent write: ${ms} ms`, V(-4.0, 3.4, 0), "code amber", win(tw, lt(3) - 0.1, u));
    label("fast write: 2 ms", V(-4.0, 3.4, 0), "code teal", S(tf + 1.0, tf + 1.4, u) * (1 - S(lt(4) - 0.2, lt(4) + 0.3, u)));
    label(far > 0.5 ? "far copy caught up" : "far copy: stale for a moment", V(6.4, 3.0, 0), "small " + (far > 0.5 ? "teal" : "amber"), S(tf + 1.2, tf + 1.8, u));
    label("limited stock → CP · waits", V(-3.2, 4.2, 0), "tag teal", S(lt(4) + 0.8, lt(4) + 1.5, u));
    label("reviews, carts → AP · fast", V(4.6, 4.2, 0), "tag amber", S(lt(4) + 3.4, lt(4) + 4.1, u));
    keyTag("No partition: latency or consistency", S(lt(3) + 3.0, lt(3) + 3.8, u), "amber");
  } };
})();

lessonRun({
  course: "System design", n: 11, title: "CAP theorem", color: C.violet,
  takeaway: "In a partition choose C or A; R + W > N for overlap; else trade latency for consistency.",
  beats: [
    { t: "CAP under a partition", scene: FILM[11] },
    { t: "CP versus AP", scene: B2 },
    { t: "Quorums: R + W > N", scene: B3 },
    { t: "PACELC", scene: B4 },
  ],
});
