// Lesson video sysdesign-12 · Consistency models. Beat 1 reuses the film's scene (strong, eventual, read-your-writes);
// beats 2-4 cover linearizability, version-based read-your-writes routing (the code problem), monotonic and causal reads.
import { THREE, C, S, V, lerp, clamp, win, box, mat, glow, rod, setOpacity, tint, colLerp, label, screenLabel, keyTag, fx, camKeys, pop, cell, dbCyl } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, legs, place, user, lbBox, ring, poly } from "../../kits/sysdesign/kit.js";

const pk = (g, color, s = 0.3) => { const p = new THREE.Mesh(new THREE.BoxGeometry(s, s * 0.7, s), glow(color, 1.1)); p.visible = false; g.add(p); return p; };
// a bar on a timeline that grows from x0 to x1 as k goes 0 → 1
const bar = (g, color, z) => { const b = box(1, 0.45, 0.8, mat(color, { e: color, ei: 0.4 }), 0.06); b.position.z = z; g.add(b); return b; };
const grow = (b, x0, x1, k) => { b.visible = k > 0.01; b.scale.x = Math.max(0.001, (x1 - x0) * k); b.position.set(x0 + (x1 - x0) * k / 2, 0.3, b.position.z); };

// 2 · Linearizable: one copy, each operation takes effect at one instant between its start and end
const B2 = (() => {
  const g = new THREE.Group(); const Z = { ana: -1.9, bob: 0, cy: 1.9 };
  const ax = rod(C.grey, 0.03, 0.4); ax.userData.set(V(-5.5, 0.05, 3.2), V(6.5, 0.05, 3.2)); g.add(ax);
  const bA = bar(g, C.amber, Z.ana), bB = bar(g, C.violet, Z.bob), bC = bar(g, C.violet, Z.cy);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 16), glow(C.red, 1.0)); g.add(dot);
  const reg = cell(C.blue, 1.3, 1.0, 1.3, 0.4); reg.position.set(5.6, 0.5, -2.0); g.add(reg);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0.5, 9.5, 15.5), V(0.5, 0.4, 0.3)]], 0.5);
    setOpacity(ax, S(0.4, 1.0, u)); pop(reg, S(lt(0) + 1.5, lt(0) + 2.1, u));
    const kA = S(lt(1) + 0.2, lt(1) + 2.2, u); grow(bA, -4.5, -0.5, kA);
    const tI = lt(1) + 0.2 + 2.0 * 0.62; dot.position.set(-2.0, 0.85, Z.ana); pop(dot, S(tI, tI + 0.25, u));
    const flipped = u > tI;
    tint(reg, colLerp(C.blue, C.teal, S(tI, tI + 0.3, u)), 0.4);
    grow(bC, 1.0, 4.0, S(lt(2) + 1.4, lt(2) + 2.8, u));
    grow(bB, -3.2, 0.6, S(lt(3) + 0.2, lt(3) + 1.8, u));
    fx("spark", V(-2.0, 0.9, Z.ana), u, tI, { size: 0.9 });                        // the write takes effect: one instant
    label("time →", V(5.6, 0.05, 3.7), "small dim", S(0.4, 1.0, u));
    label("Ana", V(-6.1, 0.3, Z.ana), "small", S(0.5, 1.1, u)); label("Bob", V(-6.1, 0.3, Z.bob), "small", S(0.5, 1.1, u)); label("Cy", V(-6.1, 0.3, Z.cy), "small", S(0.5, 1.1, u));
    label("one copy", V(5.6, 1.6, -2.0), "small", S(lt(0) + 1.8, lt(0) + 2.4, u));
    label(flipped ? "x = 5" : "x = 4", V(5.6, 0.55, -1.3), "num s", S(lt(0) + 1.8, lt(0) + 2.4, u));
    label("write x = 5", V(-2.5, 1.1, Z.ana - 0.2), "code amber", S(lt(1) + 0.4, lt(1) + 1.0, u));
    label("start", V(-4.5, -0.1, Z.ana + 0.75), "small dim", S(lt(1) + 0.4, lt(1) + 1.0, u)); label("end", V(-0.5, -0.1, Z.ana + 0.75), "small dim", S(lt(1) + 2.0, lt(1) + 2.6, u));
    label("takes effect: one instant", V(-2.0, 1.9, Z.ana), "tag red", win(tI + 0.2, lt(2) + 0.6, u));
    label("starts after → 5 ✓", V(2.5, 1.0, Z.cy), "code teal", S(lt(2) + 2.6, lt(2) + 3.2, u));
    label("overlaps → 4 or 5", V(-1.3, 1.0, Z.bob), "code amber", S(lt(3) + 1.6, lt(3) + 2.2, u));
    label("once anyone sees 5, nobody sees 4", V(0.5, 2.9, 0), "tag violet", S(lt(3) + 4.0, lt(3) + 4.8, u) * (1 - S(lt(4) - 0.2, lt(4) + 0.3, u)));
    label("implies every weaker model · costs coordination", V(0.5, 2.9, 0), "tag amber", S(lt(4) + 0.3, lt(4) + 1.0, u));
    keyTag("Linearizable = one copy, one instant", S(lt(2) + 0.4, lt(2) + 1.2, u), "violet");
  } };
})();

// 3 · Read-your-writes: route each read to the first replica that has applied the user's last write
const B3 = (() => {
  const g = new THREE.Group(); const RXS = [-2.2, 0.6, 3.4], LD = V(-6.4, 0, 0);
  const lead = dbCyl(C.teal, 0.9, 1.6); lead.position.copy(LD); g.add(lead);
  const reps = RXS.map((x) => { const d = dbCyl(C.blue, 0.75, 1.3); d.position.set(x, 0, 0); g.add(d); return d; });
  const lb = lbBox(C.violet, 0.8); lb.position.set(6.0, 0.36, 0); g.add(lb);
  const ana = user(C.pink), bob = user(C.amber); ana.position.set(9.0, 0, -1.4); bob.position.set(9.0, 0, 1.6); g.add(ana, bob);
  const w = pk(g, C.pink), r1 = pk(g, C.pink), r2 = pk(g, C.pink), rb = pk(g, C.amber), rep = pk(g, C.teal, 0.24);
  const A = V(9.0, 1.2, -1.4), B = V(9.0, 1.2, 1.6), LB = V(6.0, 1.0, 0), RT = (i) => V(RXS[i], 1.5, 0), LT = V(-6.4, 1.8, 0);
  const via = (i) => V(RXS[i] + 1.2, 2.4, 0.8);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(1.4, 7.5, 18), V(1.4, 1.2, 0)]], 0.4);
    const tw = lt(2) + 0.3; place(w, legs(u, tw, [[1.6, A, V(6.0, 3.4, -1.0), V(-2.0, 3.4, -0.6), LT]]));
    const v7 = S(tw + 1.5, tw + 1.7, u) > 0.5;
    place(rep, legs(u, lt(3) + 2.0, [[2.2, LT, V(-2.2, 2.6, 0), RT(1)]]));
    const r2at7 = u > lt(3) + 4.2;
    const applied = [5, r2at7 ? 7 : 6, 6];
    const trip = (P, i) => [[0.7, P, LB], [0.8, LB, via(i), RT(i)], [0.8, RT(i), via(i), LB], [0.6, LB, P]];
    const t3 = lt(3) + 0.4; place(r1, legs(u, t3, trip(A, 0)));
    const t4 = lt(4) + 1.2; place(r2, legs(u, t4, trip(A, 1)));
    const t5 = lt(5) + 0.5; place(rb, legs(u, t5, trip(B, 0)));
    reps.forEach((d, i) => tint(d, colLerp(C.blue, i === 1 ? C.teal : C.red, i === 1 ? win(t4 + 1.4, lt(5) + 0.3, u) : i === 0 ? win(t3 + 1.4, lt(4), u) : 0), 0.4));
    fx("sparkle", V(9.0, 2.4, -1.4), u, t4 + 2.8, { pal: "teal", size: 1.1 });   // Ana sees her own comment again
    label(v7 ? "leader · version 7" : "leader · version 6", V(-6.4, 2.6, 0), "tag teal", S(0.4, 1.2, u));
    RXS.forEach((x, i) => label(`r${i + 1} · applied ${applied[i]}`, V(x, 2.3, 0), "code " + (applied[i] >= 7 ? "teal" : ""), S(lt(1) + 0.3 + i * 0.2, lt(1) + 0.9 + i * 0.2, u)));
    label("random balancer", V(6.0, -0.5, 1.0), "small violet", S(lt(1) + 1.0, lt(1) + 1.6, u) * (1 - S(lt(4) - 0.2, lt(4) + 0.3, u)));
    label("Ana", V(10.0, 0.3, -1.4), "small", S(0.5, 1.2, u)); label("Bob", V(10.0, 0.3, 1.6), "small", S(0.5, 1.2, u));
    label("session: last write = 7", V(8.4, 3.1, -1.4), "code violet", S(tw + 1.6, tw + 2.2, u));
    label("comment missing ✗", V(8.4, 4.0, -1.4), "tag red", win(t3 + 2.6, lt(4) + 0.2, u));
    label("first replica with applied ≥ 7, else the leader", V(0.6, 4.4, 0), "code teal", S(lt(4) + 0.4, lt(4) + 1.1, u));
    label("5 < 7 ✗", V(RXS[0], -0.6, 1.0), "small red", S(t4 + 0.6, t4 + 1.0, u) * (1 - S(lt(5), lt(5) + 0.4, u)));
    label("7 ≥ 7 ✓", V(RXS[1], -0.6, 1.0), "small teal", S(t4 + 1.0, t4 + 1.4, u) * (1 - S(lt(5), lt(5) + 0.4, u)));
    label("Bob needs ≥ 0 → r1", V(RXS[0], -0.6, 1.0), "small amber", S(t5 + 1.0, t5 + 1.5, u));
    keyTag("Track the session's last-write version", S(lt(4) + 2.0, lt(4) + 2.8, u), "teal");
  } };
})();

// 4 · Monotonic reads (pin the session) and causal order (a reply never before its post)
const B4 = (() => {
  const g = new THREE.Group();
  const mo = user(C.pink); mo.position.set(-8.6, 0, 0); g.add(mo);
  const rA = dbCyl(C.blue, 0.7, 1.2), rB = dbCyl(C.blue, 0.7, 1.2); rA.position.set(-5.6, 0, 0); rB.position.set(-2.8, 0, 0); g.add(rA, rB);
  const pin = rod(C.teal, 0.05, 0.9); pin.userData.set(V(-8.6, 0.15, 0), V(-5.6, 0.15, 0)); g.add(pin);
  const RD = [0, 1, 2].map(() => pk(g, C.pink, 0.26));
  const rC = dbCyl(C.blue, 0.85, 1.4); rC.position.set(4.6, 0, 0); g.add(rC);
  const post = pk(g, C.violet, 0.34), reply = pk(g, C.amber, 0.34), hold = ring(0.5, C.amber, 0.05); g.add(hold);
  const M = V(-8.6, 1.2, 0), TA = V(-5.6, 1.4, 0), TB = V(-2.8, 1.4, 0), TC = V(4.6, 1.7, 0), OVER = V(-5.6, 2.4, 0.4);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(-2.0, 7.5, 17.5), V(-2.0, 1.3, 0)], [lt(3) - 0.5, V(1.4, 7.5, 17.5), V(1.4, 1.3, 0), 2.0]], 0.4);
    const pinned = u > lt(2) - 0.2; const t0 = pinned ? lt(2) + 1.0 : lt(1) + 0.3, gap = 1.3;
    const tgt = pinned ? [0, 0, 0] : [0, 1, 0], val = pinned ? ["12", "12", "13"] : ["12", "10", "12"];
    RD.forEach((p, i) => place(p, legs(u, t0 + i * gap, tgt[i] ? [[0.6, M, OVER, TB], [0.6, TB, OVER, M]] : [[0.6, M, TA], [0.6, TA, M]])));
    setOpacity(pin, S(lt(2) + 0.2, lt(2) + 0.8, u));
    tint(rB, colLerp(C.blue, C.red, pinned ? 0 : win(t0 + gap + 0.4, lt(2) - 0.2, u)), 0.4);
    const shown = (i) => S(t0 + i * gap + 1.1, t0 + i * gap + 1.3, u);
    const fadeM = 1 - S(lt(3) + 3, lt(3) + 3.5, u);
    val.forEach((v, i) => label(v + (i < 2 ? " →" : ""), V(-9.8 + i * 1.2, -0.7, 1.2), "num s " + (!pinned && i === 1 ? "red" : ""), shown(i) * fadeM));
    label("likes = 12", V(-5.6, 2.2, 0), "code", S(lt(1), lt(1) + 0.6, u)); label("likes = 10 · lagging", V(-2.8, 3.0, 0), "code amber", S(lt(1), lt(1) + 0.6, u));
    label("went backwards ✗", V(-8.6, 2.6, 0), "tag red", pinned ? 0 : S(t0 + gap + 1.3, t0 + gap + 1.8, u));
    label("pinned: only forward ✓", V(-8.6, 2.6, 0), "tag teal", (pinned ? 1 : 0) * S(t0 + 2 * gap + 1.3, t0 + 2 * gap + 1.8, u) * fadeM);
    // causal: the reply arrives first; causal delivery holds it until its post is there
    const tR = lt(3) + 1.0, tP = lt(3) + 2.6, tR2 = lt(4) + 0.6;
    const causal = u > lt(4) - 0.2;
    place(reply, legs(u, causal ? tR2 : tR, [[1.0, V(9.0, 1.4, -2.2), TC], [causal ? 1.6 : 0.4, TC.clone().add(V(0.9, 0.6, 0))]]));
    place(post, legs(u, causal ? tR2 + 1.6 : tP, [[1.2, V(9.0, 1.4, 2.4), TC], [0.4, TC]]));
    const held = causal ? win(tR2 + 1.0, tR2 + 2.7, u, 0.2) : 0; hold.position.set(5.5, 2.3, 0); pop(hold, held); hold.rotation.z = u * 3;
    label("post", V(9.0, 2.2, 2.4), "small violet", S(lt(3), lt(3) + 0.6, u)); label("reply", V(9.0, 2.2, -2.2), "small amber", S(lt(3), lt(3) + 0.6, u));
    label("shows reply, no post ✗", V(4.6, 3.4, 0), "tag red", causal ? 0 : S(tR + 1.1, tR + 1.6, u));
    label("reply held until its post", V(4.6, 3.4, 0), "tag amber", causal ? win(tR2 + 1.0, tR2 + 2.8, u) : 0);
    label("post, then reply ✓", V(4.6, 3.4, 0), "tag teal", causal ? S(tR2 + 2.9, tR2 + 3.3, u) : 0);
    label("strongest model still available in a partition", V(4.6, -1.0, 2.0), "small violet", S(lt(4) + 4.5, lt(4) + 5.2, u));
    fx("sparkle", TC.clone().add(V(0, 0.6, 0)), u, tR2 + 2.9, { pal: "teal", size: 1.1 });   // cause before effect: consistent
    keyTag("Monotonic: pin · Causal: cause first", S(lt(4) + 1.0, lt(4) + 1.8, u), "teal");
  } };
})();

lessonRun({
  course: "System design", n: 12, title: "Consistency models", color: C.violet,
  takeaway: "Strong costs coordination; session guarantees and causal order fix what users notice.",
  beats: [
    { t: "Strong vs eventual", scene: FILM[12] },
    { t: "Linearizable", scene: B2 },
    { t: "Read-your-writes", scene: B3 },
    { t: "Monotonic and causal", scene: B4 },
  ],
});
