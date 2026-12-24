// Lesson video sysdesign-08 · Replication. Beat 1 reuses the film's leader/follower scene; beats 2-4 cover async vs sync
// replication, the stale-read code problem on a timeline, and failover with fencing (plus multi-leader, RPO and RTO).
// Every frame is a pure function of (u, lt).
import { THREE, C, S, win, V, clamp, glow, box, at, glassBox, setOpacity, pop, tint, colLerp, cell, dbCyl, rod,
  label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, user, mkPool, legs, place, lineV } from "../../kits/sysdesign/kit.js";

const panel = (text, a, cls = "", y = 290, x = 110) => screenLabel(text, x, y, "panel " + cls, a);

// 2 · Async vs sync: an acknowledged write lost on failover; sync waits for a follower and pays latency
const B2 = (() => {
  const g = new THREE.Group(); const CL = V(-7.2, 0, 0), LD = V(-1.6, 0, 0), FW = V(4.6, 0, 0);
  const cl = user(C.blue); cl.position.copy(CL); g.add(cl);
  const lead = dbCyl(C.teal, 0.9, 1.6); lead.position.copy(LD); g.add(lead);
  const fol = dbCyl(C.blue, 0.8, 1.4); fol.position.copy(FW); g.add(fol);
  const w = mkPool(g, 1, C.amber, 0.32)[0], ack = mkPool(g, 1, C.teal, 0.3)[0], rep = mkPool(g, 1, C.violet, 0.28)[0], fak = mkPool(g, 1, C.teal, 0.24)[0];
  const pC = V(-6.6, 1.2, 0), pL = V(-2.5, 1.2, 0), pR = V(-0.7, 1.2, 0), pF = V(3.8, 1.2, 0);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(-1.0, 7.5, 15), V(-1.0, 1.2, 0)]], 0.5);
    // async: write → leader → ack at once; leader crashes before shipping
    const a0 = lt(0) + 1.8, crash = lt(1) + 0.6;
    const syn = lt(2) + 0.6, back = S(lt(2) - 0.6, lt(2) - 0.1, u);
    place(w, legs(u, a0, [[1.0, pC, pL]]) || legs(u, syn, [[1.0, pC, pL]]));
    place(ack, legs(u, a0 + 1.1, [[1.0, pL, pC]]) || legs(u, syn + 3.4, [[1.0, pL, pC]]));
    place(rep, legs(u, syn + 1.1, [[1.0, pR, pF]]));
    place(fak, legs(u, syn + 2.2, [[1.0, pF, pR]]));
    const dead = S(crash, crash + 0.3, u) * (1 - back);
    tint(lead, colLerp(C.teal, C.red, dead), 0.45); setOpacity(lead, 1 - 0.7 * S(crash + 0.5, crash + 1.2, u) * (1 - back));
    tint(fol, colLerp(C.blue, C.teal, S(crash + 1.0, crash + 1.6, u) * (1 - back)), 0.45);
    fx("boom", V(LD.x, 1.0, 0.4), u, crash, { size: 1.1 });                 // the leader dies before replicating
    label("client", V(CL.x, 2.3, 0), "small", S(0.3, 0.9, u));
    label(dead > 0.5 ? "old leader · down" : "leader", V(LD.x, 2.4, 0), "small " + (dead > 0.5 ? "red" : "teal"), S(0.3, 0.9, u));
    label(u > crash + 1.2 && back < 0.5 ? "follower → new leader" : "follower", V(FW.x, 2.2, 0), "small blue", S(0.3, 0.9, u));
    label("write x = 2", V(-4.4, 2.0, 0), "code amber", win(a0, a0 + 2.0, u) + win(syn, syn + 1.0, u));
    label("OK (not shipped yet)", V(-4.4, -0.3, 1.0), "tag amber", win(a0 + 1.1, crash + 0.4, u));
    label("new leader never got x = 2", V(FW.x, 3.0, 0), "tag red", win(crash + 1.4, lt(2) - 0.2, u));
    label("acknowledged write: lost", V(-4.4, -0.3, 1.0), "tag red", win(crash + 2.2, lt(2) - 0.2, u));
    label("1 · leader writes", V(LD.x, 3.1, 0), "small", win(syn + 0.9, lt(3), u));
    label("2 · a follower confirms", V(FW.x, 3.0, 0), "small teal", win(syn + 2.4, lt(3), u));
    label("3 · then OK", V(-4.4, -0.3, 1.0), "tag teal", win(syn + 4.2, lt(3), u));
    label("+80 ms round trip on every write", V(1.4, -0.6, 1.4), "code red", S(lt(3) + 1.0, lt(3) + 1.6, u));
    keyTag("Async can lose · sync is slower", S(syn + 4.4, syn + 5.2, u), "amber");
  } };
})();

// 3 · Stale reads on a timeline (the code problem's example 1)
const B3 = (() => {
  const g = new THREE.Group(); const T2X = (t) => 3.4 + t * 0.45, RZ = [-1.2, 1.4];   // rows: primary, r1
  const axis = rod(C.grey, 0.03, 0.3); axis.userData.set(V(T2X(0), 0, 2.6), V(T2X(16), 0, 2.6)); g.add(axis);
  const rows = RZ.map((z) => { const b = box(T2X(16) - T2X(0) + 0.6, 0.1, 1.0, glow(C.dim, 0.1), 0.04); at(b, (T2X(0) + T2X(16)) / 2, -0.05, z); g.add(b); return b; });
  const W = [[0, 1], [10, 2]], LAG = 5;
  const marks = RZ.map((z, r) => W.map(([t]) => { const c = cell(r ? C.blue : C.teal, 0.42, 0.42, 0.42, 0.5); at(c, T2X(t + (r ? LAG : 0)), 0.25, z); g.add(c); return c; }));
  const reads = [12, 15].map(() => { const b = box(0.08, 0.12, 3.6, glow(C.amber, 0.9), 0.01); g.add(b); return b; });
  const ships = W.map(() => mkPool(g, 1, C.violet, 0.24)[0]);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(3.0, 9.0, 13.5), V(3.0, 0, 0.2)]], 0.3);
    setOpacity(axis, S(0.3, 0.8, u)); rows.forEach((b) => setOpacity(b, S(0.3, 0.8, u)));
    marks[0].forEach((c, j) => pop(c, S(lt(0) + 1.6 + j * 1.6, lt(0) + 2.0 + j * 1.6, u)));
    marks[1].forEach((c, j) => pop(c, S(lt(0) + 4.4 + j * 0.8, lt(0) + 4.8 + j * 0.8, u)));
    ships.forEach((p, j) => place(p, legs(u, lt(0) + 3.6 + j * 0.8, [[0.8, V(T2X(W[j][0]), 0.4, RZ[0]), V(T2X(W[j][0] + LAG), 0.4, RZ[1])]])));
    const r12 = S(lt(1) + 0.3, lt(1) + 0.8, u), r15 = S(lt(2) + (lt(3) - lt(2)) * 0.55, lt(2) + (lt(3) - lt(2)) * 0.55 + 0.5, u);
    reads[0].position.set(T2X(12), 0.14, 0.1); pop(reads[0], r12 * (1 - r15 * 0.6)); reads[1].position.set(T2X(15), 0.14, 0.1); pop(reads[1], r15);
    // the write at 10 reaches r1 at 15: highlight the gap at read time 12
    tint(marks[1][1], colLerp(C.blue, C.red, win(lt(1) + 1.6, lt(2) + 0.6, u)), 0.5);
    [0, 4, 8, 12, 16].forEach((t) => label(String(t), V(T2X(t), 0, 3.2), "small dim", S(0.4, 1.0, u)));
    label("primary", V(T2X(0) - 1.2, 0, RZ[0]), "small teal", S(0.4, 1.0, u)); label("r1 · lag 5", V(T2X(0) - 1.3, 0, RZ[1]), "small blue", S(0.4, 1.0, u));
    W.forEach(([t, v], j) => { label(`x = ${v}`, V(T2X(t), 0.85, RZ[0]), "small", S(lt(0) + 1.8 + j * 1.6, lt(0) + 2.2 + j * 1.6, u)); label(`x = ${v} @ ${t + LAG}`, V(T2X(t + LAG), 0.85, RZ[1]), "small", S(lt(0) + 4.6 + j * 0.8, lt(0) + 5.0 + j * 0.8, u)); });
    label("read @ 12", V(T2X(12), 1.6, -2.4), "code amber", r12 * (1 - r15));
    label("10 + 5 = 15 > 12: not yet", V(T2X(10) + 1.6, -0.5, 2.2), "tag red", win(lt(1) + 1.6, lt(2) + 0.6, u));
    label("r1 → 1", V(T2X(12) + 1.2, 0.9, RZ[1]), "code red", S(lt(1) + (lt(2) - lt(1)) * 0.8, lt(1) + (lt(2) - lt(1)) * 0.8 + 0.5, u) * (1 - r15));
    label("primary → 2 · stale = true", V(T2X(12) + 2.0, 0.9, RZ[0]), "code amber", S(lt(2) + 0.2, lt(2) + 0.7, u) * (1 - r15));
    label("read @ 15: both 2 · stale = false", V(T2X(15) - 1.0, 1.6, -2.4), "tag teal", r15);
    panel("has(write) = t_write + lag <= t_read\nvalue(node, key, t) = latest it has\nstale = value(r) != value(primary)\nprimary = lag 0", S(lt(3) - 0.2, lt(3) + 0.4, u), "teal");
    label("read-your-writes: after a write, read the leader", V(T2X(8), 0, 4.0), "tag violet", S(lt(3) + (lt(4) - lt(3)) * 0.55, lt(3) + (lt(4) - lt(3)) * 0.55 + 0.6, u));
    keyTag("Stale only if the value differs", S(lt(2) + 3.2, lt(2) + 4.0, u), "teal");
  } };
})();

// 4 · Failover: election by majority, split brain, fencing tokens; then multi-leader, RPO and RTO
const B4 = (() => {
  const g = new THREE.Group(); const N = [V(-5.2, 0, -1.8), V(-1.4, 0, 1.8), V(2.2, 0, -1.8)]; const ST = V(6.4, 0, 0);
  const nodes = N.map((p, i) => { const d = dbCyl(i === 0 ? C.teal : C.blue, 0.75, 1.3); d.position.copy(p); g.add(d); return d; });
  const store = box(1.8, 1.2, 1.6, glow(C.grey, 0.2), 0.1); at(store, ST.x, 0.6, ST.z); g.add(store);
  const votes = mkPool(g, 2, C.violet, 0.22), w8 = mkPool(g, 1, C.teal, 0.3)[0], w7 = mkPool(g, 1, C.red, 0.3)[0];
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 9.5, 15.5), V(0, 0.8, 0)]], 0.5);
    const tDn = lt(0) + 1.4, tV = lt(0) + 3.0, tUp = lt(1) + 0.4, tF = lt(2) + 1.2, mlt = lt(3) + 0.2;
    const dn = S(tDn, tDn + 0.4, u) * (1 - S(tUp, tUp + 0.4, u));
    tint(nodes[0], colLerp(C.teal, C.grey, dn), 0.4); setOpacity(nodes[0], 1 - 0.6 * dn);
    const elect = S(tV + 1.2, tV + 1.6, u); tint(nodes[1], colLerp(C.blue, C.teal, elect), 0.45);
    place(votes[0], legs(u, tV, [[1.0, V(N[2].x - 0.6, 1.2, N[2].z), V(N[1].x + 0.6, 1.2, N[1].z)]])); place(votes[1], legs(u, tV + 0.2, [[0.6, V(N[1].x, 1.8, N[1].z), V(N[1].x, 2.4, N[1].z)]]));
    const brain = win(tUp + 0.6, tF + 2.0, u, 0.3); tint(nodes[0], colLerp(colLerp(C.teal, C.grey, dn), C.red, brain), 0.45);
    place(w8, legs(u, tF - 0.6, [[1.4, V(N[1].x + 0.6, 1.0, N[1].z), V(ST.x - 1.0, 0.9, 0.3)]]));
    place(w7, legs(u, tF + 1.0, [[1.6, V(N[0].x + 0.6, 1.0, N[0].z), V(ST.x - 1.0, 0.9, -0.3)], [0.6, V(ST.x - 1.0, 0.9, -0.3), V(ST.x - 2.0, 1.6, -0.8)]]));
    fx("boom", V(ST.x - 1.0, 1.1, -0.3), u, tF + 2.6, { size: 0.9, pal: "smoke" });   // the stale leader's write is rejected
    const tok = u > tV + 1.4 ? 8 : 7;
    label(dn > 0.5 ? "leader · no answer" : brain > 0.5 ? "old leader (thinks: leader) · token 7" : u > tUp ? "old leader · token 7 · fenced" : "leader · token 7", N[0].clone().add(V(0, 2.1, 0)), "small " + (brain > 0.5 ? "red" : dn > 0.5 ? "dim" : "teal"), S(0.3, 0.9, u));
    label(elect > 0.5 ? "new leader · token 8" : "follower", N[1].clone().add(V(0, 2.1, 0)), "small " + (elect > 0.5 ? "teal" : "blue"), S(0.3, 0.9, u));
    label("follower", N[2].clone().add(V(0, 2.1, 0)), "small blue", S(0.3, 0.9, u));
    label("2 of 3 votes: majority", V(N[1].x, 3.2, N[1].z), "tag violet", win(tV + 0.6, lt(1) + 0.4, u));
    label("two leaders: split brain", V(-3.2, 3.4, 0), "tag red", win(tUp + 0.8, tF, u));
    label(`storage · current token ${tok}`, V(ST.x, 1.85, 0), "small", S(0.4, 1.0, u));
    label("token 7 < 8 → rejected", V(ST.x - 0.6, 3.0, 0), "tag red", win(tF + 2.4, lt(3) + 0.4, u));
    label("multi-leader / leaderless: writes in many places → resolve conflicts", V(0, -0.9, 3.4), "code amber", S(mlt, mlt + 0.6, u));
    label("RPO: data you may lose · RTO: time to recover", V(0, 3.6, 0), "tag teal", S(lt(3) + (lt(4) - lt(3)) * 0.55, lt(3) + (lt(4) - lt(3)) * 0.55 + 0.6, u));
    keyTag("Majority vote + fencing tokens", S(tF + 2.8, tF + 3.6, u), "teal");
  } };
})();

lessonRun({
  course: "System design", n: 8, title: "Replication", color: C.teal,
  takeaway: "Async can lose writes, sync costs latency, lag means stale reads, fence old leaders.",
  beats: [
    { t: "Leader and followers", scene: FILM[8] },
    { t: "Sync vs async", scene: B2 },
    { t: "Stale reads, in code", scene: B3 },
    { t: "Failover, split brain", scene: B4 },
  ],
});
