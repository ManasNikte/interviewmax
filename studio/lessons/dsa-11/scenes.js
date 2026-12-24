// Lesson video dsa-11 · Tree BFS. Beat 1 reuses the film's Tree BFS scene; beats 2-5 cover the per-level loop, zigzag /
// right-side view / averages, minimum depth, and the queue's memory (O(w), deque vs list.pop(0)).
// Every frame is a pure function of (u, lt).
import { THREE, C, S, win, V, lerp, clamp, ease, mat, glow, sph, at, setOpacity, pop, tint, colLerp, rod, arrow, cell,
  label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, seq } from "../../kits/dsa/kit.js";

const PANEL = (text, a, cls = "") => screenLabel(text, 110, 290, "panel " + cls, a);
function mkTree(g, P, PAR, r = 0.5) {
  const ns = P.map((p) => { const n = sph(r, mat(C.blue, { e: C.blue, ei: 0.4 })); n.position.copy(p); g.add(n); return n; });
  const rs = PAR.map((p, i) => { if (p < 0) return null; const x = rod(C.grey, 0.04, 0.3); x.userData.set(P[p], P[i]); g.add(x); return x; });
  return { ns, rs };
}
// the small tree of the code problem: [3, 9, 20, null, null, 15, 7]
const TP = [V(4, 5.2, 0), V(2, 3.4, 0), V(6, 3.4, 0), V(5, 1.6, 0), V(7, 1.6, 0)], TV = [3, 9, 20, 15, 7], TPAR = [-1, 0, 0, 2, 2];
const RCAM = (u) => camKeys(u, [[0, V(1.4, 4.6, 16), V(1.4, 2.5, 0)]], 0.5);

// 2 · One level per round: size = len(queue) at the start of each round
const B2 = (() => {
  const g = new THREE.Group(); const { ns, rs } = mkTree(g, TP, TPAR);
  const ghosts = [V(1.2, 1.6, 0), V(2.8, 1.6, 0)].map((p) => { const n = sph(0.3, mat(C.grey, { e: C.grey, ei: 0.2, op: 0.35 })); n.position.copy(p); g.add(n); return n; });
  const AV = ["3", "9", "20", "null", "null", "15", "7"], AMAP = [0, 1, 2, -1, -2, 3, 4];
  const arr = AV.map((v, i) => { const c = cell(v === "null" ? C.grey : C.violet, 0.95, 0.7, 0.7); at(c, 1.6 + i * 1.05, 0.2, 0); g.add(c); return c; });
  const qc = TV.map(() => { const c = cell(C.amber, 0.85, 0.85, 0.85); g.add(c); return c; });
  const QX = (j) => 3.4 + j * 1.05, QY = 0.25;
  return { group: g, update(u, lt) {
    RCAM(u);
    const tr = (k) => lt(1) + 0.7 + k * 0.45;                            // array item k is read
    const readA = (k) => S(tr(k), tr(k) + 0.4, u);
    const arrOut = 1 - S(lt(2) - 0.2, lt(2) + 0.4, u);
    arr.forEach((c, k) => { pop(c, S(lt(1) + 0.2, lt(1) + 0.6, u) * arrOut); tint(c, colLerp(AV[k] === "null" ? C.grey : C.violet, C.teal, readA(k) * (AV[k] === "null" ? 0 : 1))); });
    AV.forEach((v, k) => label(v, arr[k].position.clone().add(V(0, 0, 0.4)), "num s" + (v === "null" ? " dim" : ""), S(lt(1) + 0.4, lt(1) + 0.8, u) * arrOut));
    // tree builds as the list is read (before line 1 it is already there, faint)
    const nodeOn = (j) => S(tr(AMAP.indexOf(j)), tr(AMAP.indexOf(j)) + 0.4, u);
    ns.forEach((n, j) => { const k = Math.max(nodeOn(j), 1 - S(lt(1) - 0.4, lt(1) + 0.3, u)); pop(n, Math.max(0.001, k)); });
    rs.forEach((r, j) => { if (r) r.visible = nodeOn(j) > 0.5 || u < lt(1); });
    ns.forEach((n, j) => { if (n.visible) label(String(TV[j]), TP[j].clone().add(V(0, 0, 0.55)), "num s", n.scale.x); });
    ghosts.forEach((n, i) => setOpacity(n, S(tr(3 + i), tr(3 + i) + 0.4, u)));
    ghosts.forEach((n, i) => label("null", n.position.clone().add(V(0, -0.6, 0)), "small dim", S(tr(3 + i), tr(3 + i) + 0.4, u)));
    // the rounds
    const ST = [
      { t: lt(2) + 0.6, q: [0], size: 1, done: [], out: "" },
      { t: lt(3) + 0.6, q: [1, 2], size: 1, done: [0], out: "[3]" },
      { t: lt(3) + 2.8, q: [1, 2], size: 2, done: [0], out: "[3]" },
      { t: lt(4) + 0.3, q: [2], size: 2, done: [0, 1], out: "[3]  [9" },
      { t: lt(4) + 1.1, q: [3, 4], size: 2, done: [0, 1, 2], out: "[3]  [9, 20]" },
      { t: lt(4) + 2.4, q: [3, 4], size: 2, done: [0, 1, 2], out: "[3]  [9, 20]" },
      { t: lt(4) + 3.3, q: [4], size: 2, done: [0, 1, 2, 3], out: "[3]  [9, 20]  [15" },
      { t: lt(4) + 4.1, q: [], size: 2, done: [0, 1, 2, 3, 4], out: "[3]  [9, 20]  [15, 7]" },
    ];
    const { i, k } = seq(u, ST.map((s) => s.t), 0.5); const on = u >= ST[0].t - 0.4;
    const lv = [0, 1, 1, 2, 2], LC = [C.teal, C.violet, C.amber];
    ns.forEach((n, j) => { const d = on && ST[i].done.includes(j), q = on && ST[i].q.includes(j); tint(n, d ? LC[lv[j]] : q ? colLerp(C.blue, C.amber, 0.6) : new THREE.Color(C.blue)); });
    const qa = S(ST[0].t - 0.4, ST[0].t, u);
    qc.forEach((c, j) => {
      const q = ST[i].q.indexOf(j), qp = ST[Math.max(0, i - 1)].q.indexOf(j);
      if (q < 0 || !on) { pop(c, 0); return; }
      const x = qp >= 0 ? lerp(QX(qp), QX(q), k) : QX(q); at(c, x, QY + (qp < 0 ? (1 - k) * 1.2 : 0), 0); pop(c, qa * (qp < 0 ? k : 1));
      label(String(TV[j]), c.position.clone().add(V(0, 0, 0.45)), "num s", qa * (qp < 0 ? k : 1));
    });
    const rnd = i >= 5 ? 3 : i >= 2 ? 2 : 1;
    label(`queue: round ${rnd} · size = ${ST[i].size}`, V(7.4, QY + 0.1, 0), "code amber", qa);
    label(ST[i].out ? "levels: " + ST[i].out : "", V(2.8, 6.45, 0), "code teal", ST[i].out ? S(ST[1].t, ST[1].t + 0.5, u) : 0);
    PANEL("queue = deque([root])\nwhile queue:\n    size = len(queue)\n    level = []\n    for _ in range(size):\n        node = queue.popleft()\n        level.append(node.val)\n        if node.left:  queue.append(node.left)\n        if node.right: queue.append(node.right)\n    out.append(level)",
      S(lt(2) - 0.2, lt(2) + 0.4, u) * (1 - S(lt(5) - 0.6, lt(5) - 0.2, u)));
    keyTag("size = len(queue), every round", S(lt(4) + 4.6, lt(4) + 5.4, u), "amber");
  } };
})();

// 3 · Zigzag, right-side view, level averages: the same rounds, a different line at the end of each
const B3 = (() => {
  const g = new THREE.Group(); const { ns } = mkTree(g, TP, TPAR);
  const a1 = arrow(C.amber, 0.05, 0.9), a2 = arrow(C.amber, 0.05, 0.9); g.add(a1, a2);
  const LV = [[0], [1, 2], [3, 4]], Y = [5.2, 3.4, 1.6];
  return { group: g, update(u, lt) {
    RCAM(u);
    const zz = [lt(1) + 1.6, lt(1) + 3.4, lt(1) + 5.2];                    // level k collected
    const flip = S(lt(1) + 4.0, lt(1) + 4.8, u);
    const p1 = S(zz[1] - 0.6, zz[1], u) * (1 - S(lt(2) - 0.3, lt(2), u)), p2 = S(zz[2] - 0.6, zz[2], u) * (1 - S(lt(2) - 0.3, lt(2), u));
    const L = V(2.2, 2.45, 0.4), R = V(5.8, 2.45, 0.4);
    a1.userData.set(L.clone().lerp(R, flip), R.clone().lerp(L, flip)); setOpacity(a1, p1); tint(a1, colLerp(C.teal, C.amber, flip));
    a2.userData.set(V(5.2, 0.65, 0.4), V(6.8, 0.65, 0.4)); setOpacity(a2, p2); tint(a2, C.teal);
    const rv = S(lt(2) + 0.6, lt(2) + 1.4, u), av = S(lt(3) + 0.6, lt(3) + 1.4, u);
    ns.forEach((n, j) => {
      const lvl = j === 0 ? 0 : j < 3 ? 1 : 2; const got = S(zz[lvl] - 0.5, zz[lvl], u);
      const right = [0, 2, 4].includes(j);
      tint(n, colLerp(colLerp(C.blue, C.teal, got * (1 - rv)), C.amber, right ? rv * (1 - av) : 0));
      n.scale.setScalar(1 + (right ? 0.25 * rv * (1 - av) : 0));
    });
    TP.forEach((p, j) => label(String(TV[j]), p.clone().add(V(0, 0, 0.55)), "num s", 1));
    const ZZ = ["[3]", flip > 0.5 ? "[20, 9] ↺" : "[9, 20]", "[15, 7]"], RV = ["3", "20", "7"], AV = ["3 / 1 = 3", "29 / 2 = 14.5", "22 / 2 = 11"];
    LV.forEach((_, lvl) => {
      const got = S(zz[lvl] - 0.3, zz[lvl] + 0.2, u);
      label(ZZ[lvl], V(8.7, Y[lvl], 0), "code " + (lvl === 1 && flip > 0.5 ? "amber" : "teal"), got * (1 - S(lt(2) - 0.3, lt(2), u)));
      label("last → " + RV[lvl], V(8.7, Y[lvl], 0), "code amber", S(lt(2) + 0.8 + lvl * 0.5, lt(2) + 1.2 + lvl * 0.5, u) * (1 - S(lt(3) - 0.3, lt(3), u)));
      label("avg " + AV[lvl], V(8.5, Y[lvl], 0), "code violet", S(lt(3) + 1.8 + lvl * 0.7, lt(3) + 2.2 + lvl * 0.7, u));
    });
    PANEL("# end of each round:\nout.append(level if len(out) % 2 == 0\n           else level[::-1])", S(lt(1) - 0.3, lt(1) + 0.3, u) * (1 - S(lt(2) - 0.3, lt(2), u)), "teal");
    PANEL("# end of each round:\nright.append(level[-1])", S(lt(2) - 0.1, lt(2) + 0.4, u) * (1 - S(lt(3) - 0.3, lt(3), u)), "amber");
    PANEL("# end of each round:\navgs.append(sum(level) / size)", S(lt(3) - 0.1, lt(3) + 0.4, u), "violet");
    fx("sparkle", V(8.7, Y[1], 0.3), u, lt(1) + 4.6, { size: 0.9, pal: "teal" });          // level 1 reversed: the zigzag is right
    keyTag("zigzag: reverse every 2nd level", S(lt(1) + 5.6, lt(1) + 6.4, u), "teal");
  } };
})();

// 4 · Minimum depth: DFS dives the long branch; BFS stops at the first leaf it pops
const B4 = (() => {
  const g = new THREE.Group();
  const P = [V(0, 5.8, 0), V(-2.2, 4.5, 0), V(2.2, 4.5, 0), V(-3.4, 3.2, 0), V(-4.6, 1.9, 0), V(-5.8, 0.6, 0)];
  const PAR = [-1, 0, 0, 1, 3, 4], DEP = [1, 2, 2, 3, 4, 5];
  const { ns } = mkTree(g, P, PAR);
  const tok = sph(0.24, glow(C.amber, 1.3)); g.add(tok);
  const WALK = [0, 1, 3, 4, 5, 4, 3, 1, 0, 2];
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(-0.6, 4.8, 15.5), V(-0.6, 3.0, 0)]], 0.5);
    // DFS walk across line 2
    const t0 = lt(2) + 0.4, t1 = le2(lt) - 0.2;
    const x = clamp((u - t0) / (t1 - t0)) * (WALK.length - 1); const a = Math.min(WALK.length - 2, Math.floor(x));
    tok.position.copy(P[WALK[a]].clone().lerp(P[WALK[a + 1]], ease(x - a))).add(V(0, 0.8, 0));
    const dfsOn = win(t0 - 0.3, lt(3) + 0.1, u, 0.3); pop(tok, dfsOn);
    const seen = new Set(WALK.slice(0, Math.round(x) + 1));
    const b0 = lt(3) + 1.2, RT = [b0, b0 + 1.4, b0 + 2.4];                   // BFS pops: root, then 2, then the leaf 3
    const bfs = (j) => (j === 0 ? S(RT[0], RT[0] + 0.4, u) : j === 1 ? S(RT[1], RT[1] + 0.4, u) : j === 2 ? S(RT[2], RT[2] + 0.4, u) : 0);
    const inB = u >= lt(3);
    ns.forEach((n, j) => {
      const c = inB ? colLerp(colLerp(C.blue, 0x26323c, j >= 3 ? S(RT[2] + 0.6, RT[2] + 1.4, u) : 0), j === 2 ? C.teal : C.violet, bfs(j))
        : colLerp(C.blue, C.amber, u >= t0 && seen.has(j) ? 1 : 0);
      tint(n, c);
    });
    P.forEach((p, j) => label(String(j + 1), p.clone().add(V(0, 0, 0.55)), "num s", S(0.3, 1.0, u)));
    [1, 2, 3, 4, 5].forEach((d) => label(`depth ${d}`, V(5.6, 7.1 - d * 1.3, 0), "small dim", S(lt(1) + 0.3 + d * 0.25, lt(1) + 0.8 + d * 0.25, u)));
    label("leaf", P[2].clone().add(V(0, -0.85, 0)), "small teal", S(lt(1) + 1.2, lt(1) + 1.8, u));
    label("leaf", P[5].clone().add(V(0, -0.85, 0)), "small", S(lt(1) + 2.4, lt(1) + 3.0, u));
    label(`DFS: visited ${Math.min(6, seen.size)} of 6 before it is sure`, V(0, 7.15, 0), "code amber", S(t0, t0 + 0.4, u) * (1 - S(lt(3) - 0.3, lt(3), u)));
    label(u < RT[2] + 0.4 ? `BFS round ${u < RT[1] ? 1 : 2}` : "BFS: first leaf at depth 2 → stop", V(0, 7.15, 0), "code teal", S(lt(3), lt(3) + 0.4, u));
    label("never visited", P[4].clone().add(V(1.9, 0, 0)), "small dim", S(RT[2] + 1.0, RT[2] + 1.6, u));
    fx("sparkle", P[2].clone().add(V(0, 0.4, 0)), u, RT[2] + 0.2, { size: 1.1 });          // the shallowest leaf: answer found
    keyTag("min depth: BFS stops at 1st leaf", S(RT[2] + 1.6, RT[2] + 2.4, u), "teal");
  } };
})();
function le2(lt) { return lt(3) - 0.2; }

// 5 · What the queue costs: O(w) space (n/2 on a full tree, 1 on a skewed one), and deque vs list.pop(0)
const B5 = (() => {
  const g = new THREE.Group(); const cx = 3.2;
  const P = [], PAR = [];
  for (let d = 0; d < 4; d++) for (let i = 0; i < 1 << d; i++) { const sp = 8 / (1 << d); P.push(V(cx + (i - ((1 << d) - 1) / 2) * sp * 0.98, 5.8 - d * 1.35, 0)); PAR.push(d === 0 ? -1 : (1 << (d - 1)) - 1 + (i >> 1)); }
  const full = new THREE.Group(); g.add(full); const T = mkTree(full, P, PAR, 0.32);
  const qc = Array.from({ length: 8 }, (_, j) => { const c = cell(C.amber, 0.8, 0.8, 0.8); at(c, cx + (j - 3.5) * 0.98, 0.95, 0); g.add(c); return c; });
  const SKP = [0, 1, 2, 3, 4].map((d) => V(-6.6 + d * 0.7, 5.6 - d * 1.15, 0));
  const skew = new THREE.Group(); g.add(skew); const K = mkTree(skew, SKP, [-1, 0, 1, 2, 3], 0.3);
  const sq = cell(C.amber, 0.8, 0.8, 0.8); g.add(sq);
  const LIST = Array.from({ length: 6 }, () => { const c = cell(C.blue, 0.85, 0.85, 0.85); g.add(c); return c; });
  const DQ = Array.from({ length: 6 }, () => { const c = cell(C.blue, 0.85, 0.85, 0.85); g.add(c); return c; });
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0.8, 4.6, 16), V(0.8, 3.0, 0)]], 0.4);
    const out4 = 1 - S(lt(3) - 0.2, lt(3) + 0.4, u);
    // in and out once: a sweep in level order
    T.ns.forEach((n, j) => { const k = win(lt(0) + 2.4 + j * 0.13, lt(0) + 3.1 + j * 0.13, u, 0.25); const last = j >= 7 ? S(lt(1) + 2.0, lt(1) + 2.8, u) : 0;
      const path = [0, 1, 3, 7].includes(j) ? S(lt(2) + 0.6, lt(2) + 1.4, u) * (1 - S(lt(2) + 4.0, lt(2) + 4.6, u)) : 0;
      tint(n, colLerp(colLerp(colLerp(C.blue, C.teal, k), C.amber, last * (1 - path * 0)), C.violet, path)); });
    setOpacity(full, out4);
    qc.forEach((c, j) => { const k = S(lt(1) + 2.6 + j * 0.15, lt(1) + 3.0 + j * 0.15, u) * out4 * (1 - S(lt(2) + 4.2, lt(2) + 4.8, u)); pop(c, k); });
    label("queue holds 8 = about n / 2", V(cx, 0.15, 0), "tag amber", S(lt(1) + 3.6, lt(1) + 4.2, u) * (1 - S(lt(2) + 4.2, lt(2) + 4.8, u)));
    label("DFS keeps one path: 4 = log n", V(cx - 4.6, 6.6, 0), "tag violet", win(lt(2) + 1.0, lt(2) + 4.6, u));
    // skewed tree: queue of 1 throughout
    const sk = S(lt(2) + 4.4, lt(2) + 5.0, u) * out4; setOpacity(skew, sk); skew.visible = sk > 0.01;
    const st = clamp((u - (lt(2) + 5.2)) / 0.7, 0, 4.99), si = Math.floor(st);
    K.ns.forEach((n, j) => tint(n, colLerp(C.blue, C.teal, j < si ? 1 : 0)));
    at(sq, -2.0, 1.2, 0); pop(sq, sk * S(lt(2) + 5.0, lt(2) + 5.4, u));
    label(String(si + 1), V(-2.0, 1.2, 0.45), "num s", sk * S(lt(2) + 5.0, lt(2) + 5.4, u));
    label("skewed: queue size 1", V(-2.0, 0.35, 0), "tag teal", sk * S(lt(2) + 5.4, lt(2) + 6.0, u));
    // list.pop(0) vs deque.popleft()
    const t4 = lt(3) + 0.4, pa = S(lt(3) + 2.2, lt(3) + 2.8, u);
    const rowX = (j) => 2.6 + j * 1.05;
    LIST.forEach((c, j) => {
      const sh = j === 0 ? 0 : S(lt(3) + 2.9 + j * 0.45, lt(3) + 3.3 + j * 0.45, u);
      at(c, j === 0 ? rowX(0) - pa * 1.4 : rowX(j) - sh * 1.05, j === 0 ? 3.6 + pa * 0.9 : 3.6, 0);
      pop(c, S(t4, t4 + 0.4, u) * (j === 0 ? 1 - S(lt(3) + 2.7, lt(3) + 3.0, u) : 1)); tint(c, colLerp(C.blue, C.red, j > 0 ? win(lt(3) + 2.9 + j * 0.45, lt(3) + 3.6 + j * 0.45, u, 0.2) : 0));
    });
    DQ.forEach((c, j) => {
      at(c, j === 0 ? rowX(0) - pa * 1.4 : rowX(j), j === 0 ? 1.1 + pa * 0.9 : 1.1, 0);
      pop(c, S(t4, t4 + 0.4, u) * (j === 0 ? 1 - S(lt(3) + 2.7, lt(3) + 3.0, u) : 1)); tint(c, colLerp(C.blue, C.teal, j > 0 ? S(lt(3) + 3.0, lt(3) + 3.4, u) : 0));
    });
    const moves = [1, 2, 3, 4, 5].filter((j) => u > lt(3) + 3.3 + j * 0.45).length;
    label(`list.pop(0): ${moves} shifts`, V(rowX(2.5), 4.75, 0), "code red", S(t4, t4 + 0.4, u));
    label("deque.popleft(): 0 shifts", V(rowX(2.5), 2.25, 0), "code teal", S(t4, t4 + 0.4, u));
    PANEL("from collections import deque\n\nqueue = deque([root])\nnode = queue.popleft()   # O(1)\n\n# list.pop(0) is O(n) per pop\n# → BFS becomes O(n²)", S(lt(3) - 0.1, lt(3) + 0.5, u));
    keyTag("O(n) time · O(w) space", S(lt(1) + 4.4, lt(1) + 5.2, u), "teal");
  } };
})();

lessonRun({
  course: "DSA", n: 11, title: "Tree BFS", color: C.teal,
  takeaway: "A FIFO queue, one level per round: zigzag, right view, min depth, O(w) memory.",
  beats: [
    { t: "Level by level", scene: FILM[11] },
    { t: "One level per round", scene: B2 },
    { t: "Zigzag and right view", scene: B3 },
    { t: "Shallowest leaf first", scene: B4 },
    { t: "What the queue costs", scene: B5 },
  ],
});
