// Lesson video dsa-14 · Topological sort. Beat 1 reuses the film's Kahn's-algorithm scene; beats 2-5 cover edge
// direction and the min-heap rule (the code problem), cycles as leftovers, the DFS version, and parallel rounds.
// Every frame is a pure function of (u, lt).
import { THREE, C, S, win, V, lerp, clamp, ease, mat, glow, sph, at, setOpacity, pop, tint, colLerp, rod, arrow, cell, tube,
  label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM } from "../../kits/dsa/kit.js";

const PANEL = (text, a, cls = "") => screenLabel(text, 110, 290, "panel " + cls, a);
const RCAM = (u, x = 2.6) => camKeys(u, [[0, V(x, 4.4, 16), V(x, 2.8, 0)]], 0.5);
function mkGraph(g, P, E, s = 1.0, off = []) {
  const ns = P.map((p) => { const n = cell(C.blue, s, s, s); n.position.copy(p); g.add(n); return n; });
  const ar = E.map(([a, b], i) => { const x = arrow(C.grey, 0.05, 0.5); const o = off[i] || V(0, 0, 0); const d = P[b].clone().sub(P[a]).normalize();
    x.userData.set(P[a].clone().add(o).add(d.clone().multiplyScalar(s * 0.75)), P[b].clone().add(o).sub(d.multiplyScalar(s * 0.8))); g.add(x); return x; });
  return { ns, ar };
}
// the code problem's graph: 0 → 1, 0 → 2, 1 → 3, 2 → 3
const CP = [V(2.4, 4.2, 0), V(5.0, 5.6, 0), V(5.0, 2.8, 0), V(7.6, 4.2, 0)], CE = [[0, 1], [0, 2], [1, 3], [2, 3]];

// 2 · Edges point forward; the min-heap gives the smallest label first
const B2 = (() => {
  const g = new THREE.Group(); const { ns, ar } = mkGraph(g, CP, CE);
  return { group: g, update(u, lt) {
    RCAM(u);
    const all = S(lt(2) + 0.2, lt(2) + 0.8, u);
    const T = [lt(2) + 2.6, lt(3) + 2.4, lt(3) + 3.1, lt(3) + 3.8];               // when 0, 1, 2, 3 are taken
    const tk = (j) => S(T[j], T[j] + 0.6, u);
    const slot = (k) => V(3.4 + k * 1.3, 0.5, 0);
    ns.forEach((n, j) => { const k = tk(j); n.position.copy(CP[j].clone().lerp(slot(j), k)); n.position.y += Math.sin(k * Math.PI) * 0.8;
      pop(n, j < 2 ? S(0.3, 0.9, u) : all); tint(n, colLerp(C.blue, C.teal, k)); });
    ar.forEach((x, i) => { setOpacity(x, (i === 0 ? S(lt(1) + 0.4, lt(1) + 1.0, u) : all) * (1 - tk(CE[i][0]))); tint(x, i === 0 ? colLerp(C.grey, C.amber, win(lt(1) + 0.4, lt(2), u)) : new THREE.Color(C.grey)); });
    ns.forEach((n, j) => label(String(j), n.position.clone().add(V(0, 0, 0.6)), "num s", j < 2 ? S(0.3, 0.9, u) : all));
    const indeg = (j) => CE.filter(([a, b]) => b === j && u < T[a] + 0.3).length;
    ns.forEach((n, j) => label(`in ${indeg(j)}`, n.position.clone().add(V(0, 0.95, 0)), "small " + (indeg(j) === 0 ? "teal" : "amber"), S(lt(1) + 3.0, lt(1) + 3.6, u) * (j < 2 ? 1 : all) * (1 - tk(j))));
    label("[1, 0]: 0 before 1", V(5.0, 7.0, 0), "code amber", S(lt(0) + 2.2, lt(0) + 2.8, u) * (1 - S(lt(2) - 0.3, lt(2), u)));
    label("0 → 1", V(3.6, 5.4, 0.4), "small amber", win(lt(1) + 0.8, lt(2), u));
    const ready = u < T[0] ? "[0]" : u < T[1] ? "[1, 2]" : u < T[2] ? "[2]" : u < T[3] ? "[3]" : "[ ]";
    label(`ready (min-heap): ${ready}`, V(5.0, 7.0, 0), "code teal", S(lt(2) + 1.0, lt(2) + 1.5, u));
    label("order", V(2.1, 0.5, 0), "small teal", S(T[0], T[0] + 0.5, u));
    PANEL("for a, b in prereqs:          # b → a\n    after[b].append(a)\n    indeg[a] += 1\nready = courses with indeg 0\nheapify(ready)                # smallest first\nwhile ready:\n    c = heappop(ready)\n    order.append(c)\n    for nxt in after[c]:\n        indeg[nxt] -= 1\n        if indeg[nxt] == 0:\n            heappush(ready, nxt)\nreturn order if len(order) == n else []",
      S(lt(2) - 0.2, lt(2) + 0.4, u));
    fx("sparkle", slot(3).add(V(0, 0.5, 0)), u, T[3] + 0.5, { size: 0.9 });                         // full order: [0, 1, 2, 3]
    keyTag("queue O(V+E) · heap ×log V", S(lt(4) + 0.4, lt(4) + 1.2, u), "teal");
  } };
})();

// 3 · Leftovers mean a cycle: the 2-cycle outputs nothing; 7 of 10 out → 3 on or behind a cycle
const B3 = (() => {
  const g = new THREE.Group();
  const two = new THREE.Group(); g.add(two);
  const T2 = mkGraph(two, [V(3.4, 4.4, 0), V(6.8, 4.4, 0)], [[0, 1], [1, 0]], 1.1, [V(0, 0.3, 0), V(0, -0.3, 0)]);
  const ten = new THREE.Group(); g.add(ten);
  const P = [V(1.4, 4.2, 0), V(3.3, 4.2, 0), V(5.2, 4.2, 0), V(7.1, 4.2, 0), V(9.0, 4.2, 0), V(1.4, 2.0, 0), V(3.3, 2.0, 0), V(5.2, 2.0, 0), V(7.1, 2.0, 0), V(9.0, 2.0, 0)];
  const E = [[0, 1], [1, 2], [2, 3], [3, 4], [5, 6], [2, 7], [7, 8], [8, 7], [8, 9]];
  const T10 = mkGraph(ten, P, E, 0.8, [0, 0, 0, 0, 0, 0, 0, V(0, 0.22, 0), V(0, -0.22, 0)]);
  const CYC = [7, 8, 9], ORDER = [0, 5, 1, 6, 2, 3, 4];
  return { group: g, update(u, lt) {
    RCAM(u, 4.6);
    const a2 = 1 - S(lt(3) - 0.3, lt(3) + 0.2, u); setOpacity(two, a2); two.visible = a2 > 0.01;
    T2.ns.forEach((n, j) => tint(n, colLerp(C.blue, C.red, S(lt(1) + 2.6, lt(1) + 3.2, u))));
    T2.ar.forEach((x) => tint(x, colLerp(C.grey, C.amber, win(lt(2), lt(3) - 0.3, u))));
    ["0", "1"].forEach((s, j) => label(s, T2.ns[j].position.clone().add(V(0, 0, 0.65)), "num s", a2 * S(0.3, 0.9, u)));
    ["0", "1"].forEach((s, j) => label("in 1", T2.ns[j].position.clone().add(V(0, 1.1, 0)), "small amber", a2 * S(lt(1), lt(1) + 0.6, u)));
    label("ready: [ ]   output: [ ]", V(5.1, 2.4, 0), "code red", a2 * S(lt(1) + 2.0, lt(1) + 2.6, u));
    label("each keeps an arrow from the cycle", V(5.1, 6.4, 0), "tag amber", a2 * S(lt(2) + 0.6, lt(2) + 1.2, u));
    // ten nodes
    const a10 = S(lt(3) - 0.2, lt(3) + 0.4, u); setOpacity(ten, a10); ten.visible = a10 > 0.01;
    const ot = (k) => lt(3) + 0.8 + k * 0.45;
    const out = ORDER.filter((j, k) => u >= ot(k)).length;
    T10.ns.forEach((n, j) => { const k = ORDER.indexOf(j); tint(n, k >= 0 ? colLerp(C.blue, C.teal, S(ot(k), ot(k) + 0.3, u)) : colLerp(C.blue, C.red, S(ot(7), ot(7) + 0.5, u))); });
    T10.ns.forEach((n, j) => label(String.fromCharCode(65 + j), n.position.clone().add(V(0, 0, 0.5)), "num s", a10));
    CYC.forEach((j) => label("in 1", P[j].clone().add(V(0, -0.85, 0)), "small red", S(ot(7), ot(7) + 0.5, u)));
    label(`output: ${out} of 10`, V(5.2, 5.6, 0), "code " + (out === 7 && u > ot(7) ? "red" : "teal"), a10);
    label("on a cycle, or behind one", V(8.1, 0.7, 0), "tag red", S(ot(7) + 0.4, ot(7) + 1.0, u));
    label("separate piece: still output", V(2.35, 1.0, 0), "tag teal", S(lt(3) + 5.6, lt(3) + 6.2, u));
    keyTag("output < V → cycle", S(ot(7) + 1.0, ot(7) + 1.8, u), "amber");
  } };
})();

// 4 · DFS version: three states, post-order finish list reversed, a back edge = cycle
const B4 = (() => {
  const g = new THREE.Group(); const { ns, ar } = mkGraph(g, CP, CE);
  const back = arrow(C.red, 0.06, 1.0); back.userData.set(CP[3].clone().add(V(-0.75, 0, 0)), CP[0].clone().add(V(0.8, 0, 0))); g.add(back);
  // events: [time index, node, state]  1 = in progress, 2 = done
  const EV = [[0, 1], [1, 1], [3, 1], [3, 2], [1, 2], [2, 1], [2, 2], [0, 2]];
  return { group: g, update(u, lt) {
    RCAM(u);
    const cyc = u >= lt(3) - 0.2;
    const te = (i) => lt(1) + 0.6 + i * ((lt(2) - lt(1) - 1.4) / (EV.length - 1));
    const st = [0, 0, 0, 0]; const fin = [];
    if (!cyc) EV.forEach(([j, s], i) => { if (u >= te(i)) { st[j] = s; if (s === 2) fin.push(j); } });
    else { const c0 = lt(3) + 0.4; [0, 1, 3].forEach((j, i) => { if (u >= c0 + i * 0.6) st[j] = 1; }); }
    ns.forEach((n, j) => tint(n, [C.blue, C.amber, C.teal][st[j]]));
    CP.forEach((p, j) => label(String(j), p.clone().add(V(0, 0, 0.6)), "num s", S(0.3, 0.9, u)));
    label("unvisited", V(9.6, 5.4, 0), "small blue", S(lt(0) + 2.4, lt(0) + 2.9, u));
    label("in progress", V(9.6, 4.8, 0), "small amber", S(lt(0) + 3.2, lt(0) + 3.7, u));
    label("done", V(9.6, 4.2, 0), "small teal", S(lt(0) + 4.0, lt(0) + 4.5, u));
    const finAll = [3, 1, 2, 0];
    label(`finish: [${(u >= lt(2) ? finAll : fin).join(", ")}]`, V(5.0, 0.6, 0), "code amber", S(te(0), te(0) + 0.4, u) * (1 - S(lt(3) - 0.4, lt(3) - 0.1, u)));
    label("reversed: [0, 2, 1, 3]", V(5.0, -0.3, 0), "code teal", S(lt(2) + 1.2, lt(2) + 1.8, u) * (1 - S(lt(3) - 0.4, lt(3) - 0.1, u)));
    const ba = S(lt(3) + 0.2, lt(3) + 0.7, u); setOpacity(back, ba); ar.forEach((x) => setOpacity(x, 1 - 0.5 * ba));
    label("3 → 0, and 0 is in progress: cycle", V(5.0, 0.6, 0), "tag red", S(lt(3) + 2.6, lt(3) + 3.2, u));
    PANEL("def dfs(u):\n    state[u] = IN_PROGRESS\n    for v in adj[u]:\n        if state[v] == IN_PROGRESS:\n            raise Cycle      # back edge\n        if state[v] == UNVISITED:\n            dfs(v)\n    state[u] = DONE\n    finish.append(u)         # post-order\n\norder = finish[::-1]",
      S(lt(1) - 0.2, lt(1) + 0.4, u));
    fx("boom", CP[0].clone().add(V(0.9, 0, 0.3)), u, lt(3) + 2.4, { size: 0.9, pal: "fire" });      // the back edge: a cycle
    keyTag("reverse post-order", S(lt(2) + 1.8, lt(2) + 2.6, u), "teal");
  } };
})();

// 5 · Rounds = what can run in parallel; deploy → lint makes the output empty
const B5 = (() => {
  const g = new THREE.Group(); const NM = ["lint", "compile", "test", "docs", "package", "deploy"];
  const P = [V(1.2, 4.2, 0), V(3.4, 4.2, 0), V(5.6, 5.5, 0), V(5.6, 2.9, 0), V(7.8, 4.2, 0), V(10.0, 4.2, 0)];
  const E = [[0, 1], [1, 2], [1, 3], [2, 4], [3, 4], [4, 5]];
  const ns = P.map((p) => { const n = cell(C.blue, 1.7, 0.85, 0.9); n.position.copy(p); g.add(n); return n; });
  const ar = E.map(([a, b]) => { const x = arrow(C.grey, 0.05, 0.5); const d = P[b].clone().sub(P[a]).normalize(); x.userData.set(P[a].clone().add(d.clone().multiplyScalar(0.95)), P[b].clone().sub(d.multiplyScalar(0.95))); g.add(x); return x; });
  const loop = tube([V(10.0, 3.7, 0), V(9.4, 1.6, 0), V(5.6, 1.0, 0), V(1.8, 1.6, 0), V(1.35, 3.2, 0)], 0.06, C.red, { ei: 1.0 }); g.add(loop);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.4, 14), glow(C.red, 1.0)); at(tip, 1.3, 3.45, 0); tip.rotation.z = 0.15; g.add(tip);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(5.6, 4.4, 16), V(5.6, 3.1, 0)]], 0.5);
    const RT = [lt(1) + 1.6, lt(1) + 3.0, lt(1) + 4.8, lt(1) + 4.8, lt(2) + 0.2, lt(2) + 1.2];   // round each task is taken
    const cyc = S(lt(3) - 0.2, lt(3) + 0.4, u);
    const tk = (j) => S(RT[j], RT[j] + 0.4, u) * (1 - cyc);
    ns.forEach((n, j) => tint(n, colLerp(colLerp(C.blue, C.teal, tk(j)), C.red, j === 0 ? S(lt(3) + 2.0, lt(3) + 2.6, u) : 0)));
    ns.forEach((n, j) => label(NM[j], P[j].clone().add(V(0, 0, 0.5)), "num s", S(0.3, 0.9, u) * 0.95));
    const indeg = (j) => E.filter(([a, b]) => b === j && !(u >= RT[a] + 0.2 && cyc < 0.5)).length + (j === 0 && cyc > 0.5 ? 1 : 0);
    ns.forEach((n, j) => label(`in ${indeg(j)}`, P[j].clone().add(V(0, 0.85, 0)), "small " + (indeg(j) ? "amber" : "teal"), S(lt(0) + 4.4, lt(0) + 5.0, u)));
    ["round 1", "round 2", "round 3", "", "round 4", "round 5"].forEach((s, j) => { if (s) label(s, V(P[j].x, j === 2 ? 1.95 : P[j].y - 0.85, 0), "small teal", S(RT[j], RT[j] + 0.4, u) * (1 - cyc)); });
    label("parallel", V(5.6, 4.2, 0), "tag teal", S(RT[2] + 0.4, RT[2] + 1.0, u) * (1 - cyc));
    label("lint, compile, test, docs, package, deploy", V(5.6, 0.2, 0), "code teal", S(lt(2) + 2.0, lt(2) + 2.6, u) * (1 - cyc));
    setOpacity(loop, S(lt(3) + 0.4, lt(3) + 1.0, u)); setOpacity(tip, S(lt(3) + 0.4, lt(3) + 1.0, u));
    label("ready: [ ] → output: [ ]", V(5.6, 0.2, 0), "code red", S(lt(3) + 2.4, lt(3) + 3.0, u));
    keyTag("one round = one parallel stage", S(RT[2] + 1.0, RT[2] + 1.8, u) * (1 - cyc), "teal");
    keyTag("no in-degree 0 → empty", S(lt(3) + 3.0, lt(3) + 3.8, u), "amber");
  } };
})();

lessonRun({
  course: "DSA", n: 14, title: "Topological sort", color: C.teal,
  takeaway: "Edges from prerequisite to dependant; take what's ready; leftovers mean a cycle.",
  beats: [
    { t: "Remove what's ready", scene: FILM[14] },
    { t: "Edges point forward", scene: B2 },
    { t: "Leftovers mean a cycle", scene: B3 },
    { t: "The DFS version", scene: B4 },
    { t: "Parallel rounds", scene: B5 },
  ],
});
