// Lesson video dsa-03 · Fast and slow pointers. Beat 1 reuses the film's tortoise-and-hare scene; beats 2-5 cover the
// rest of what the quiz, exercises, assignment and the code problem test. Every frame is a pure function of (u, lt).
import { THREE, C, S, V, lerp, clamp, ease, win, glow, mat, sph, arrow, setOpacity, pop, at, tint, colLerp, cell, label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, makeArray } from "../../kits/dsa/kit.js";

const panel = (txt, a, cls = "") => screenLabel(txt, 110, 290, "panel " + cls, a);
// a linked structure: node positions P, next[] (−1 = end); returns nodes, arrows
function makeList(g, P, next, color = C.blue) {
  const nodes = P.map((p) => { const n = sph(0.48, mat(color, { e: color, ei: 0.4 })); n.position.copy(p); g.add(n); return n; });
  const arrows = next.map((j, i) => {
    if (j < 0) return null;
    const a = arrow(C.grey, 0.04, 0.4); const d = P[j].clone().sub(P[i]).normalize();
    a.userData.set(P[i].clone().add(d.clone().multiplyScalar(0.55)), P[j].clone().sub(d.multiplyScalar(0.58))); g.add(a); return a;
  });
  return { nodes, arrows };
}
// a walker that has taken x steps along a path of node indices (fractional x moves along the edge)
const walk = (P, path, x) => { const i = clamp(Math.floor(x), 0, path.length - 1), j = Math.min(path.length - 1, i + 1); return P[path[i]].clone().lerp(P[path[j]], ease(clamp(x - i))); };
const ring = (n, cx, cz, r, a0 = Math.PI) => Array.from({ length: n }, (_, j) => V(cx + Math.cos(a0 - j * 2 * Math.PI / n) * r, 0.6, cz + Math.sin(a0 - j * 2 * Math.PI / n) * r));

// 2 · Why they must meet: the gap shrinks by exactly one per step; with no loop, fast hits the end
const B2 = (() => {
  const g = new THREE.Group();
  const R = ring(6, -0.5, 0, 2.8, Math.PI / 2); const RL = makeList(g, R, [1, 2, 3, 4, 5, 0]);
  const S6 = [V(-5, 0.6, 0), V(-2.5, 0.6, 0), V(0, 0.6, 0), V(2.5, 0.6, 0), V(5, 0.6, 0)]; const SL = makeList(g, S6, [1, 2, 3, 4, -1]);
  const slow = sph(0.3, glow(C.teal, 1.2)), fast = sph(0.3, glow(C.amber, 1.2)); g.add(slow, fast);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(-0.5, 10, 11), V(-0.5, 0.3, 0.2)], [lt(2) - 0.4, V(0, 7, 13), V(0, 0.6, 0), 1.2]], 0.5);
    const ringOn = 1 - S(lt(2) - 0.5, lt(2), u), listOn = S(lt(2) - 0.1, lt(2) + 0.5, u);
    RL.nodes.forEach((n) => pop(n, ringOn)); RL.arrows.forEach((a) => setOpacity(a, ringOn));
    SL.nodes.forEach((n) => pop(n, listOn)); SL.arrows.forEach((a) => a && setOpacity(a, listOn));
    // ring: slow starts at node 4, fast at node 0 (4 behind). 4 steps until they meet at node 2.
    const t0 = lt(1) + 0.6, dt = (lt(2) - 0.4 - t0) / 4; const x = clamp((u - t0) / dt, 0, 4);
    const sPath = [4, 5, 0, 1, 2], fPath = [0, 1, 2, 3, 4, 5, 0, 1, 2];
    const ps = walk(R, sPath, x), pf = walk(R, fPath, x * 2);
    const gap = Math.max(0, 4 - Math.floor(x + 0.02)), met = S(t0 + 4 * dt, t0 + 4 * dt + 0.4, u);
    // listing phase: fast at 0 → 2 → 4, then fast.next is null; slow 0 → 1 → 2
    const l0 = lt(2) + 1.6, ld = 1.2, y = clamp((u - l0) / ld, 0, 2);
    const ls = walk(S6, [0, 1, 2], y), lf = walk(S6, [0, 1, 2, 3, 4], y * 2);
    slow.position.copy(listOn > 0.5 ? ls : ps).add(V(0, 0.8, 0)); fast.position.copy(listOn > 0.5 ? lf : pf).add(V(0, listOn > 0.5 ? 1.25 : 1.2, 0));
    const vis = (S(t0 - 0.6, t0, u) * ringOn) + listOn * S(l0 - 0.5, l0, u);
    pop(slow, vis); pop(fast, vis);
    R.forEach((p, j) => label(String(j), p.clone().add(V(0, 0, 0.55)), "num s", ringOn * S(0.3, 1, u)));
    S6.forEach((p, j) => label(String(j), p.clone().add(V(0, 0, 0.55)), "num s", listOn));
    label("slow", slow.position.clone().add(V(0, 0.6, 0)), "small teal", vis * (1 - met * ringOn));
    label("fast", fast.position.clone().add(V(0, 0.6, 0)), "small amber", vis * (1 - met * ringOn));
    label(`gap ${gap}`, V(-0.5, 0.6, 0), "code " + (gap ? "amber" : "teal"), S(t0 - 0.3, t0, u) * ringOn);
    label("−1 per step: 4 → 3 → 2 → 1 → 0", V(-0.5, 0.6, 3.9), "tag violet", S(lt(1) + 3.0, lt(1) + 3.6, u) * ringOn);
    label("they meet", R[2].clone().add(V(0, 2.1, 0)), "tag teal", met * ringOn);
    fx("sparkle", R[2].clone().add(V(0, 1.1, 0)), u, t0 + 4 * dt, { size: 1.0 });   // the gap hits zero: they meet
    label("null", V(7.2, 0.6, 0), "small dim", listOn);
    const end = S(l0 + 2 * ld, l0 + 2 * ld + 0.4, u);
    label("fast.next is null → no loop → return −1", V(0, 3.4, 0), "code teal", end * listOn);
    keyTag("Gap shrinks by 1 each step", S(lt(1) + 4.5, lt(1) + 5.3, u), "teal");
  } };
})();

// 3 · Finding the entrance: a = 2, c = 5, they meet at node 5 (b = 3); restart one at the head, meet at node 2
const B3 = (() => {
  const g = new THREE.Group();
  const P = [V(-7.4, 0.6, 0), V(-5.0, 0.6, 0), ...ring(5, 0.2, 0, 2.6, Math.PI)];   // tail 0, 1; loop 2..6, 6 → 2
  const NX = [1, 2, 3, 4, 5, 6, 2]; const LL = makeList(g, P, NX);
  const slow = sph(0.3, glow(C.teal, 1.2)), fast = sph(0.3, glow(C.amber, 1.2)), head = sph(0.3, glow(C.violet, 1.2)); g.add(slow, fast, head);
  const pathFrom = (s, n) => { const p = [s]; for (let i = 0; i < n; i++) p.push(NX[p.at(-1)]); return p; };
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(-2, 10, 12), V(-1.6, 0.3, 0.3)]], 0.5);
    // phase 1 (line 2): 5 steps, slow 0→5, fast 0→5 (10 steps)
    const t0 = lt(1) + 0.4, dt = 0.75; const x = clamp((u - t0) / dt, 0, 5);
    const sp = pathFrom(0, 5), fp = pathFrom(0, 10);
    const ph2 = u >= lt(3) + 1.2; const t2 = lt(3) + 1.6, d2 = 1.3, y = clamp((u - t2) / d2, 0, 2);
    const p1vis = S(t0 - 0.5, t0, u);
    slow.position.copy(ph2 ? walk(P, pathFrom(5, 2), y) : walk(P, sp, x)).add(V(0, 0.8, 0));
    fast.position.copy(walk(P, fp, x * 2)).add(V(0, 1.2, 0));
    head.position.copy(walk(P, pathFrom(0, 2), y)).add(V(0, 1.2, 0));
    pop(slow, p1vis); pop(fast, p1vis * (1 - S(lt(3) + 0.6, lt(3) + 1.1, u))); pop(head, S(lt(3) + 0.6, lt(3) + 1.1, u));
    const met = S(t0 + 5 * dt, t0 + 5 * dt + 0.4, u), met2 = S(t2 + 2 * d2, t2 + 2 * d2 + 0.4, u);
    LL.nodes.forEach((n, j) => tint(n, colLerp(C.blue, j === 2 ? C.teal : j === 5 ? C.amber : C.blue, j === 2 ? met2 : j === 5 ? met * (1 - met2) : 0)));
    P.forEach((p, j) => label(String(j), p.clone().add(V(0, 0, 0.55)), "num s", S(0.3, 1, u)));
    // a, b, c
    label("a = 2 (tail)", V(-6.2, 0.6, 1.4), "tag violet", S(lt(0) + 3.0, lt(0) + 3.6, u));
    label("c = 5 (loop)", V(0.2, 0.6, 3.5), "tag violet", S(lt(0) + 4.6, lt(0) + 5.2, u));
    label("b = 3", P[5].clone().add(V(1.3, 0, 0.9)), "tag amber", S(lt(1) + 4.6, lt(1) + 5.2, u));
    label("entrance", P[2].clone().add(V(0, 0, 1.3)), "small teal", S(lt(0) + 4.6, lt(0) + 5.2, u));
    label("slow", slow.position.clone().add(V(0, 0.6, 0)), "small teal", p1vis * (1 - met * (1 - S(lt(3), lt(3) + 0.6, u))) * (1 - met2));
    label("fast", fast.position.clone().add(V(0, 0.6, 0)), "small amber", p1vis * (1 - met) );
    label("meet at 5", P[5].clone().add(V(0, 2.2, 0)), "tag amber", met * (1 - S(lt(3), lt(3) + 0.6, u)));
    label("from head", head.position.clone().add(V(0, 0.6, 0)), "small violet", S(lt(3) + 0.8, lt(3) + 1.3, u) * (1 - met2));
    label("meet again at 2 = entrance", P[2].clone().add(V(0, 2.2, 0)), "tag teal", met2);
    // the algebra
    label("2(a + b) = a + b + kc", V(-6.2, 0.6, -3.0), "code", S(lt(2) + 0.6, lt(2) + 1.2, u));
    label("a = kc − b   ·   2 = 5 − 3", V(-6.2, 0.6, -2.1), "code teal", S(lt(2) + 5.0, lt(2) + 5.6, u));
    fx("sparkle", P[2].clone().add(V(0, 1.2, 0)), u, t2 + 2 * d2, { size: 1.1 });   // phase two lands on the entrance
    keyTag("Restart at head, step by 1", S(lt(3) + 1.0, lt(3) + 1.8, u), "teal");
  } };
})();

// 4 · Middle of a list: 5 nodes → node 3; 6 nodes → node 4 (second middle) or node 3 (first)
const B4 = (() => {
  const g = new THREE.Group();
  const P5 = [1, 2, 3, 4, 5].map((k, j) => V((j - 2) * 2.4, 0.6, 0)); const L5 = makeList(g, P5, [1, 2, 3, 4, -1]);
  const P6 = [1, 2, 3, 4, 5, 6].map((k, j) => V((j - 2.5) * 2.2, 0.6, 0)); const L6 = makeList(g, P6, [1, 2, 3, 4, 5, -1]);
  const slow = sph(0.3, glow(C.teal, 1.2)), fast = sph(0.3, glow(C.amber, 1.2)), first = sph(0.3, glow(C.violet, 1.2)); g.add(slow, fast, first);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 7, 13.5), V(0, 0.6, 0)]], 0.5);
    const six = S(lt(1) - 0.4, lt(1) + 0.2, u), on5 = S(lt(0) + 0.4, lt(0) + 1, u) * (1 - six);
    L5.nodes.forEach((n) => pop(n, on5)); L5.arrows.forEach((a) => a && setOpacity(a, on5));
    L6.nodes.forEach((n) => pop(n, six)); L6.arrows.forEach((a) => a && setOpacity(a, six));
    // five nodes: slow 0 → 1 → 2, fast 0 → 2 → 4
    const t5 = lt(0) + 1.2, d = 1.1, x5 = clamp((u - t5) / d, 0, 2);
    // six nodes: slow 0 → 1 → 2 → 3, fast 0 → 2 → 4 → off the end
    const t6 = lt(1) + 1.4, x6 = clamp((u - t6) / d, 0, 3);
    const P6x = [...P6, V(P6[5].x + 2.2, 0.6, 0)];
    slow.position.copy(six > 0.5 ? walk(P6, [0, 1, 2, 3], x6) : walk(P5, [0, 1, 2], x5)).add(V(0, 0.8, 0));
    fast.position.copy(six > 0.5 ? walk(P6x, [0, 1, 2, 3, 4, 5, 6], x6 * 2) : walk(P5, [0, 1, 2, 3, 4], x5 * 2)).add(V(0, 1.2, 0));
    const vis = six > 0.5 ? S(t6 - 0.5, t6, u) : S(t5 - 0.5, t5, u);
    pop(slow, vis); pop(fast, vis * (six > 0.5 ? 1 - S(t6 + 2.6 * d, t6 + 3 * d, u) : 1));
    const firstOn = S(lt(2) + 0.4, lt(2) + 1.0, u); first.position.copy(P6[2]).add(V(0, 0.8, 0)); pop(first, firstOn);
    const mid5 = S(t5 + 2 * d, t5 + 2 * d + 0.4, u), mid6 = S(t6 + 3 * d, t6 + 3 * d + 0.4, u);
    L5.nodes.forEach((n, j) => tint(n, colLerp(C.blue, C.teal, j === 2 ? mid5 : 0)));
    L6.nodes.forEach((n, j) => tint(n, colLerp(C.blue, j === 3 ? C.teal : C.violet, j === 3 ? mid6 : j === 2 ? firstOn : 0)));
    P5.forEach((p, j) => label(String(j + 1), p.clone().add(V(0, 0, 0.55)), "num s", on5));
    P6.forEach((p, j) => label(String(j + 1), p.clone().add(V(0, 0, 0.55)), "num s", six));
    label("slow", slow.position.clone().add(V(0, 0.6, 0)), "small teal", vis);
    label("fast", fast.position.clone().add(V(0, 0.6, 0)), "small amber", vis * (six > 0.5 ? 1 - S(t6 + 2.6 * d, t6 + 3 * d, u) : 1));
    label("middle: 3 of 5", V(0, 3.6, 0), "tag teal", mid5 * on5);
    label("second middle: 4", P6[3].clone().add(V(0.9, -1.3, 0.6)), "tag teal", mid6);
    label("first middle: 3", P6[2].clone().add(V(-0.9, -1.3, 0.6)), "tag violet", firstOn);
    label("while fast and fast.next", V(0, 3.6, 0), "code teal", S(lt(1) + 1.0, lt(1) + 1.6, u) * (1 - firstOn));
    label("while fast.next and fast.next.next", V(0, 3.6, 0), "code violet", firstOn);
    keyTag("Fast at the end → slow at middle", S(lt(0) + 4.0, lt(0) + 4.8, u), "teal");
  } };
})();

// 5 · Pointers hiding in arrays: find the duplicate in [1, 3, 4, 2, 2] by following i → nums[i]
const B5 = (() => {
  const g = new THREE.Group(); const nums = [1, 3, 4, 2, 2];
  const A = makeArray(nums, { sp: 1.3, color: C.violet }); A.g.position.set(3.4, 0, 3.2); g.add(A.g);
  // graph nodes laid out along the walk 0 → 1 → 3 → 2 → 4 → 2
  const GP = { 0: V(-0.4, 0.6, -1.6), 1: V(1.6, 0.6, -1.6), 3: V(3.6, 0.6, -1.6), 2: V(5.6, 0.6, -1.6), 4: V(7.4, 0.6, -0.2) };
  const P = [0, 1, 2, 3, 4].map((i) => GP[i]); const GL = makeList(g, P, nums);
  const tok = sph(0.28, glow(C.amber, 1.3)); g.add(tok);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(1.0, 9.5, 12.5), V(1.0, 0.4, 0.4)]], 0.5);
    const aOn = S(lt(1) + 0.2, lt(1) + 0.8, u);
    A.cells.forEach((c) => pop(c, aOn));
    nums.forEach((v, j) => label(String(v), A.pos(j).add(V(0, 0, 0.52)), "num", aOn));
    nums.forEach((v, j) => label(`i ${j}`, A.pos(j).add(V(0, -0.85, 0.6)), "small dim", aOn));
    const gOn = S(lt(1) + 2.0, lt(1) + 3.0, u);
    GL.nodes.forEach((n) => pop(n, gOn)); GL.arrows.forEach((a) => a && setOpacity(a, gOn));
    P.forEach((p, j) => label(String(j), p.clone().add(V(0, 0, 0.55)), "num s", gOn));
    // the walk 0 → 1 → 3 → 2 → 4 → 2
    const path = [0, 1, 3, 2, 4, 2]; const t0 = lt(1) + 4.3, dt = 0.8, x = clamp((u - t0) / dt, 0, 5);
    tok.position.copy(walk(P, path, x)).add(V(0, 0.8, 0)); pop(tok, S(t0 - 0.4, t0, u) * (1 - S(lt(3) - 0.5, lt(3), u)));
    const dup = S(t0 + 5 * dt, t0 + 5 * dt + 0.4, u);
    GL.nodes.forEach((n, j) => tint(n, colLerp(C.blue, C.red, j === 2 ? dup : 0)));
    A.cells.forEach((c, j) => tint(c, colLerp(C.violet, C.red, j >= 3 ? dup : 0)));
    label("0 → 1 → 3 → 2 → 4 → 2 …", V(3.4, 0.6, -3.6), "code", S(t0, t0 + 0.5, u));
    label("2 arrows into node 2 → duplicate = 2", GP[2].clone().add(V(0, 1.9, 0)), "tag red", dup);
    fx("spark", GP[2].clone().add(V(0, 0.8, 0)), u, t0 + 5 * dt, { size: 0.9 });   // the walk lands back on 2: the loop's entrance
    // the alternatives
    label("sort: modifies the array ✗", V(-4.6, 0.6, 1.0), "tag red", S(lt(3) + 0.2, lt(3) + 0.8, u));
    label("sum trick: fails if it repeats 3+ times ✗", V(-4.6, 0.6, 2.2), "tag red", S(lt(3) + 2.0, lt(3) + 2.6, u));
    label("visited set: O(n) space", V(-4.6, 0.6, 3.4), "tag amber", S(lt(3) + 3.8, lt(3) + 4.4, u));
    label("Floyd: O(1) space ✓", V(-4.6, 0.6, 4.6), "tag teal", S(lt(3) + 6.0, lt(3) + 6.6, u));
    label("happy numbers: next(n) = sum of digit squares", V(3.4, 0.6, -4.6), "tag violet", win(lt(0) + 2.0, lt(1) + 0.5, u));
    keyTag("O(1) space, not O(n)", S(lt(3) + 6.6, lt(3) + 7.4, u), "teal");
  } };
})();

lessonRun({
  course: "DSA", n: 3, title: "Fast and slow pointers", color: C.teal,
  takeaway: "One step and two: they meet only in a loop, and a = kc − b leads back to its entrance.",
  beats: [
    { t: "Detect a loop", scene: FILM[3] },
    { t: "Why they must meet", scene: B2 },
    { t: "Find the entrance", scene: B3 },
    { t: "Middle of a list", scene: B4 },
    { t: "Pointers in arrays", scene: B5 },
  ],
});
