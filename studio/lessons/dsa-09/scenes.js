// Lesson video dsa-09 · Linked list reversal. Beat 1 reuses the film's three-pointer reversal; beats 2-5 cover the
// rest of what the quiz, exercises, assignment and the code problem test. Every frame is a pure function of (u, lt).
import { THREE, C, S, V, lerp, clamp, win, glow, mat, sph, arrow, glassBox, setOpacity, pop, at, tint, colLerp, cell, label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, pointer, seq } from "../../kits/dsa/kit.js";

const DIM = 0x24384c;
const panel = (txt, a, cls = "") => screenLabel(txt, 110, 290, "panel " + cls, a);
const node = (g, color = C.blue) => { const n = sph(0.5, mat(color, { e: color, ei: 0.4 })); g.add(n); return n; };
const link = (g, color = C.grey) => { const a = arrow(color, 0.045, 0.5); g.add(a); return a; };
// aim arrow a from node position p to q (stops short of both spheres)
function aim(a, p, q, alpha = 1) { const d = q.clone().sub(p); const L = d.length(); if (L < 1.2) { setOpacity(a, 0); return; } d.normalize(); a.userData.set(p.clone().add(d.clone().multiplyScalar(0.58)), q.clone().sub(d.multiplyScalar(0.62))); setOpacity(a, alpha); }
// node positions for an order (list of node ids, left to right) moving from order A to order B with progress k
function layout(ids, A, B, k, x0, sp, y = 0.6) {
  const P = {}; ids.forEach((id) => { const a = A.indexOf(id), b = B.indexOf(id); P[id] = V(lerp(x0 + a * sp, x0 + b * sp, k), y + (a !== b && Math.abs(a - b) > 1 ? Math.sin(k * Math.PI) * 1.6 : 0), 0); }); return P;
}

// 2 · Save next first: overwriting cur.next first loses the rest of the list
const B2 = (() => {
  const g = new THREE.Group(); const sp = 2.3, x0 = 0.2;
  const ns = [1, 2, 3, 4].map(() => node(g)); const ar = [0, 1, 2].map(() => link(g)); const back = link(g, C.teal);
  const pc = pointer(C.amber); g.add(pc);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(1.2, 5.5, 13), V(1.2, 0.8, 0)]], 0.5);
    const lost = S(lt(1) + 2.6, lt(1) + 3.6, u), fixd = S(lt(2) - 0.3, lt(2) + 0.4, u), gone = lost * (1 - fixd);
    const P = [0, 1, 2, 3].map((j) => V(x0 + j * sp, 0.6 - (j > 0 ? gone * 0.0 : 0), j > 0 ? -gone * 2.2 : 0));
    ns.forEach((n, j) => { n.position.copy(P[j]); pop(n, S(0.3, 1, u)); tint(n, colLerp(C.blue, j > 0 ? C.red : C.amber, j > 0 ? gone : S(lt(1), lt(1) + 0.5, u))); setOpacity(n, j > 0 ? 1 - 0.6 * gone : 1); });
    const cut = S(lt(1) + 1.6, lt(1) + 2.2, u) * (1 - fixd);
    aim(ar[0], P[0], P[1], 1 - cut); aim(ar[1], P[1], P[2], 1 - 0.6 * gone); aim(ar[2], P[2], P[3], 1 - 0.6 * gone);
    const nullP = V(x0 - 2.4, 0.6, 0);
    aim(back, P[0], nullP, cut);
    label("null", nullP, "small dim", S(0.3, 1, u) * (1 - fixd));
    [1, 2, 3, 4].forEach((v, j) => label(String(v), P[j].clone().add(V(0, 0, 0.6)), "num s", S(0.3, 1, u)));
    at(pc, P[0].x, 2.0, 0); pop(pc, S(lt(1), lt(1) + 0.5, u));
    label("cur", V(P[0].x, 2.8, 0), "small amber", S(lt(1), lt(1) + 0.5, u));
    label("cur.next: the only way to the rest", V(x0 + 1.5 * sp, 2.6, 0), "tag", win(lt(0) + 2.4, lt(1) + 1.4, u));
    label("cur.next = prev first → 2, 3, 4 unreachable ✗", V(x0 + 2 * sp, 2.6, -2.2), "tag red", gone);
    fx("boom", P[2].clone().add(V(0, 0.6, 0)), u, lt(1) + 2.8, { size: 1.1, pal: "smoke" });   // the rest of the list is lost
    panel("next = cur.next    # 1. save\ncur.next = prev    # 2. point back\nprev = cur         # 3. move prev\ncur = next         # 4. move cur", S(lt(2) + 0.2, lt(2) + 0.8, u), "teal");
    keyTag("Save next before you rewire", S(lt(2) + 1.4, lt(2) + 2.2, u), "amber");
  } };
})();

// 3 · Sublist with a dummy: reverse positions 1..3 of 1..5 by moving the node after cur to the front
const B3 = (() => {
  const g = new THREE.Group(); const ids = [0, 1, 2, 3, 4, 5];   // 0 = dummy
  const ns = ids.map((id) => node(g, id ? C.blue : C.violet)); const ar = [0, 1, 2, 3, 4].map(() => link(g));
  const pp = pointer(C.violet), pc = pointer(C.amber); g.add(pp, pc);
  const O = [[0, 1, 2, 3, 4, 5], [0, 2, 1, 3, 4, 5], [0, 3, 2, 1, 4, 5]];
  const sec = glassBox(1, 1.6, 1.6, C.teal, 0.08); g.add(sec);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 6, 14), V(0, 0.9, 0)]], 0.5);
    const sp = 2.2, x0 = -5.5;
    const T = [0, lt(2) + 3.6, lt(2) + 6.4]; const { i, k, prev } = seq(u, T, 1.0);
    const P = layout(ids, O[prev], O[i], k, x0, sp);
    const dOn = S(lt(1) + 2.6, lt(1) + 3.2, u);
    ns.forEach((n, id) => { n.position.copy(P[id]); pop(n, id ? S(0.3, 1, u) : dOn); });
    const ord = O[i]; for (let j = 0; j < 5; j++) aim(ar[j], P[ord[j]], P[ord[j + 1]], j === 0 ? dOn : S(0.3, 1, u));
    ids.forEach((id) => label(id ? String(id) : "D", P[id].clone().add(V(0, 0, 0.6)), "num s", id ? S(0.3, 1, u) : dOn));
    label("dummy", P[0].clone().add(V(0, -1.0, 0.5)), "small violet", dOn);
    // section box over slots 1..3
    sec.position.set(x0 + 2 * sp, 0.6, 0); sec.scale.set(3 * sp, 1, 1); setOpacity(sec, S(lt(0) + 2.4, lt(0) + 3.0, u));
    label("positions 1..3", V(x0 + 2 * sp, 2.0, 0), "small teal", S(lt(0) + 2.4, lt(0) + 3.0, u) * (1 - S(lt(2), lt(2) + 0.4, u)));
    const pv = S(lt(2) + 0.3, lt(2) + 0.8, u);
    at(pp, P[0].x, 2.0, 0); at(pc, P[1].x, 2.0, 0); pop(pp, pv); pop(pc, pv);
    label("prev", V(P[0].x, 2.8, 0), "small violet", pv); label("cur", V(P[1].x, 2.8, 0), "small amber", pv);
    label("move the node after cur to the front", V(0, 3.8, 0), "code amber", win(lt(2) + 2.8, lt(3), u));
    label("return dummy.next → 3", V(0, 3.8, 0), "code teal", S(lt(3) + 2.4, lt(3) + 3.0, u));
    fx("spark", P[3].clone().add(V(0, 0.7, 0)), u, T[2] + 1.0, { size: 0.8 });   // 3 lands at the front: the section is reversed
    keyTag("Dummy head: no head case", S(lt(1) + 3.6, lt(1) + 4.4, u), "violet");
  } };
})();

// 4 · Groups of k = 2: 1 2 3 4 5 → 2 1 4 3 5
const B4 = (() => {
  const g = new THREE.Group(); const ids = [1, 2, 3, 4, 5];
  const ns = ids.map(() => node(g)); const ar = [0, 1, 2, 3].map(() => link(g));
  const O = [[1, 2, 3, 4, 5], [2, 1, 3, 4, 5], [2, 1, 4, 3, 5]];
  const boxes = [0, 1, 2].map((j) => { const b = glassBox(1, 1.6, 1.6, j < 2 ? C.teal : C.amber, 0.08); g.add(b); return b; });
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 6, 13.5), V(0, 0.9, 0)]], 0.5);
    const sp = 2.4, x0 = -4.8;
    const T = [0, lt(1) + 2.6, lt(1) + 5.6]; const { i, k, prev } = seq(u, T, 0.9);
    const P = layout(ids, O[prev], O[i], k, x0, sp);
    ids.forEach((id, j) => { ns[j].position.copy(P[id]); pop(ns[j], S(0.3, 1, u)); });
    ids.forEach((id) => label(String(id), P[id].clone().add(V(0, 0, 0.6)), "num s", S(0.3, 1, u)));
    const ord = O[i]; for (let j = 0; j < 4; j++) aim(ar[j], P[ord[j]], P[ord[j + 1]], 1);
    // the link from group 1's new tail (1) to group 2 glows when it is reconnected
    tint(ar[1], colLerp(C.grey, C.teal, S(T[2] + 0.6, T[2] + 1.2, u)));
    [[0, 1], [2, 3], [4, 4]].forEach(([a, b], j) => { const bx = boxes[j]; bx.position.set(x0 + (a + b) / 2 * sp, 0.6, 0); bx.scale.set((b - a + 1) * sp - 0.3, 1, 1); setOpacity(bx, S(lt(1) + 0.4 + j * 0.6, lt(1) + 1.0 + j * 0.6, u)); });
    label("k = 2 left? yes", V(x0 + 0.5 * sp, 2.1, 0), "small teal", win(lt(1) + 0.6, T[1] + 0.6, u, 0.3));
    label("tail 1 → next group", V(x0 + 1.5 * sp, 2.1, 0), "small teal", S(T[2] + 0.6, T[2] + 1.2, u));
    label("only 1 left → stays", V(x0 + 4 * sp, 2.1, 0), "small amber", S(lt(2) + 1.6, lt(2) + 2.2, u));
    label("2 → 1 → 4 → 3 → 5", V(0, 3.6, 0), "code teal", S(lt(2) + 0.3, lt(2) + 0.9, u));
    keyTag("Check k, reverse, reconnect", S(lt(1) + 7.0, lt(1) + 7.8, u), "teal");
  } };
})();

// 5 · Recursion uses O(n) stack; palindrome in O(1) space: middle, reverse second half, compare, restore
const B5 = (() => {
  const g = new THREE.Group();
  const frames = [5, 4, 3, 2, 1].map(() => { const c = cell(C.violet, 2.6, 0.55, 1.0, 0.45); g.add(c); return c; });
  const vals = [1, 2, 2, 1]; const ns = vals.map(() => node(g)); const ar = [0, 1, 2].map(() => link(g));
  const slow = sph(0.26, glow(C.teal, 1.2)), fast = sph(0.26, glow(C.amber, 1.2)); g.add(slow, fast);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 6, 13.5), V(0, 1.4, 0)]], 0.5);
    // recursion: frames pile up (line 0)
    const r1 = 1 - S(lt(1) - 0.4, lt(1) + 0.1, u);
    frames.forEach((c, j) => { at(c, 0, 0.3 + j * 0.62, 0); pop(c, S(lt(0) + 1.0 + j * 0.5, lt(0) + 1.4 + j * 0.5, u) * r1); tint(c, colLerp(C.violet, C.red, S(lt(0) + 5.0, lt(0) + 5.6, u))); });
    frames.forEach((c, j) => label(`reverse(node ${j + 1})`, V(0, 0.3 + j * 0.62, 0.55), "small", S(lt(0) + 1.0 + j * 0.5, lt(0) + 1.4 + j * 0.5, u) * r1));
    label("n frames → O(n) stack", V(3.6, 2.0, 0), "tag red", S(lt(0) + 5.0, lt(0) + 5.6, u) * r1);
    // palindrome
    const on = S(lt(1) - 0.1, lt(1) + 0.5, u), sp = 2.4, x0 = -3.6;
    const P = vals.map((v, j) => V(x0 + j * sp, 0.6, 0));
    ns.forEach((n, j) => { n.position.copy(P[j]); pop(n, on); });
    vals.forEach((v, j) => label(String(v), P[j].clone().add(V(0, 0, 0.6)), "num s", on));
    // fast/slow to the middle
    const m0 = lt(1) + 3.4, mx = clamp((u - m0) / 1.6, 0, 1);
    slow.position.copy(P[0].clone().lerp(P[2], mx)).add(V(0, 0.85, 0)); fast.position.copy(P[0].clone().lerp(P[3], mx)).add(V(0, 1.25, 0));
    const mvis = S(m0 - 0.4, m0, u) * (1 - S(lt(2) - 0.4, lt(2), u)); pop(slow, mvis); pop(fast, mvis);
    // second half reversed (3 → 2 arrow flips), compare, then restore
    const rev = S(lt(1) + 6.0, lt(1) + 6.8, u) * (1 - S(lt(2) + 3.4, lt(2) + 4.2, u));
    aim(ar[0], P[0], P[1], on); aim(ar[1], P[1], P[2], on * (1 - rev));
    aim(ar[2], rev > 0.5 ? P[3] : P[2], rev > 0.5 ? P[2] : P[3], on); tint(ar[2], colLerp(C.grey, C.teal, rev));
    label("second half reversed", V(x0 + 2.5 * sp, 2.2, 0), "small teal", rev);
    const cmp = win(lt(2) + 0.3, lt(2) + 3.2, u, 0.3);
    label("1 = 1", V(0, 3.4, 0), "code teal", cmp * S(lt(2) + 0.3, lt(2) + 0.6, u));
    label("2 = 2", V(0, 2.8, 0), "code teal", cmp * S(lt(2) + 1.1, lt(2) + 1.4, u));
    fx("zap", P[0].clone().add(V(0, 0.6, 0)), u, lt(2) + 0.3, { to: P[3].clone().add(V(0, 0.6, 0)), pal: "teal" });   // walking both halves together
    label("palindrome ✓ · then restore the list", V(0, 3.6, 0), "tag teal", S(lt(2) + 3.4, lt(2) + 4.0, u));
    keyTag("O(1) space: reverse half, compare", S(lt(2) + 1.8, lt(2) + 2.6, u), "teal");
  } };
})();

lessonRun({
  course: "DSA", n: 9, title: "Reversing a linked list", color: C.teal,
  takeaway: "Save next, point back, step forward. A dummy head removes the head case.",
  beats: [
    { t: "Three pointers", scene: FILM[9] },
    { t: "Save next first", scene: B2 },
    { t: "Sublist with a dummy", scene: B3 },
    { t: "Groups of k", scene: B4 },
    { t: "Recursion, palindromes", scene: B5 },
  ],
});
