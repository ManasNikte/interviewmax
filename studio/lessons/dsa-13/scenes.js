// Lesson video dsa-13 · Graph traversal. Beat 1 reuses the film's islands scene; beats 2-5 cover grids as implicit
// graphs (flood fill), marking visited on push, BFS shortest paths and O(V + E), and multi-source BFS (rotting oranges).
// Every frame is a pure function of (u, lt).
import { THREE, C, S, win, V, lerp, clamp, ease, mat, glow, sph, at, setOpacity, pop, tint, colLerp, rod, arrow, cell,
  label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, seq } from "../../kits/dsa/kit.js";

const PANEL = (text, a, cls = "") => screenLabel(text, 110, 290, "panel " + cls, a);
const RCAM = (u, x = 2.6) => camKeys(u, [[0, V(x, 4.4, 16), V(x, 2.8, 0)]], 0.5);
// a front-facing grid of cells: (r, c) → position
function grid(g, R, Cn, x0, y0, sp = 1.2, s = 1.05) {
  const cs = []; for (let r = 0; r < R; r++) for (let c = 0; c < Cn; c++) { const k = cell(C.blue, s, s, 0.6); at(k, x0 + c * sp, y0 - r * sp, 0); g.add(k); cs.push(k); }
  return { cs, at: (r, c) => V(x0 + c * sp, y0 - r * sp, 0), id: (r, c) => r * Cn + c };
}

// 2 · Grids are graphs: neighbours, and flood fill
const B2 = (() => {
  const g = new THREE.Group(); const IM = [[1, 1, 1], [1, 1, 0], [1, 0, 1]];
  const G = grid(g, 3, 3, 4.2, 4.8);
  const arrs = [[-1, 0], [1, 0], [0, -1], [0, 1]].map(() => { const a = arrow(C.amber, 0.05, 1); g.add(a); return a; });
  const DIST = [[2, 1, 2], [1, 0, -1], [2, -1, -1]];
  return { group: g, update(u, lt) {
    RCAM(u);
    const nb = win(lt(0) + 2.4, lt(1) + 0.2, u, 0.4);
    [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([dr, dc], i) => { const a = G.at(1, 1), b = G.at(1 + dr, 1 + dc); arrs[i].userData.set(a.clone().lerp(b, 0.42).add(V(0, 0, 0.5)), a.clone().lerp(b, 0.92).add(V(0, 0, 0.5))); setOpacity(arrs[i], nb); });
    const wave = (d) => lt(1) + 2.4 + d * 1.0;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      const d = DIST[r][c], k = d >= 0 ? S(wave(d), wave(d) + 0.5, u) : 0, v = IM[r][c];
      const stay = r === 2 && c === 2 ? S(lt(2) + 1.6, lt(2) + 2.2, u) : 0;
      tint(G.cs[G.id(r, c)], v === 0 ? colLerp(0x26323c, 0x26323c, 0) : colLerp(colLerp(C.blue, C.teal, k), C.amber, stay));
      label(String(k > 0.5 ? 2 : v), G.at(r, c).add(V(0, 0, 0.45)), "num s" + (v === 0 ? " dim" : ""), S(0.3, 1.0, u));
    }
    label("(r±1, c)  (r, c±1)  inside the grid", V(5.4, 1.2, 0), "code amber", S(lt(0) + 3.0, lt(0) + 3.6, u) * (1 - S(lt(1) - 0.2, lt(1) + 0.2, u)));
    label("start (1, 1) → color 2", V(5.4, 1.2, 0), "code teal", S(lt(1) + 0.6, lt(1) + 1.2, u) * (1 - S(lt(3) - 0.3, lt(3), u)));
    label("corner only → stays 1", G.at(2, 2).add(V(2.2, 0, 0.3)), "tag amber", S(lt(2) + 1.8, lt(2) + 2.4, u));
    label("if image[sr][sc] == color: return image", V(5.4, 1.2, 0), "code red", S(lt(3) + 0.8, lt(3) + 1.4, u));
    PANEL("def flood_fill(image, sr, sc, color):\n    old = image[sr][sc]\n    if old == color: return image\n    image[sr][sc] = color\n    stack = [(sr, sc)]\n    while stack:\n        r, c = stack.pop()\n        for nr, nc in 4 neighbours inside:\n            if image[nr][nc] == old:\n                image[nr][nc] = color\n                stack.append((nr, nc))\n    return image",
      S(lt(1) - 0.2, lt(1) + 0.4, u));
    fx("ring", G.at(1, 1).add(V(0, 0, 0.5)), u, wave(0), { size: 1.2 });                           // the fill fans out from the start
    keyTag("a grid is an implicit graph", S(lt(0) + 4.5, lt(0) + 5.3, u), "teal");
  } };
})();

// 3 · Mark when you push: marking on pop queues D twice
const B3 = (() => {
  const g = new THREE.Group(); const NM = ["A", "B", "C", "D"];
  const P = [V(2.4, 4.4, 0), V(4.8, 5.8, 0), V(4.8, 3.0, 0), V(7.2, 4.4, 0)];
  const E = [[0, 1], [0, 2], [1, 3], [2, 3]];
  const ns = P.map((p) => { const n = sph(0.55, mat(C.blue, { e: C.blue, ei: 0.4 })); n.position.copy(p); g.add(n); return n; });
  const ar = E.map(([a, b]) => { const x = arrow(C.grey, 0.05, 0.5); const d = P[b].clone().sub(P[a]).normalize(); x.userData.set(P[a].clone().add(d.clone().multiplyScalar(0.65)), P[b].clone().sub(d.multiplyScalar(0.7))); g.add(x); return x; });
  const qc = [0, 1, 2, 3].map(() => { const c = cell(C.amber, 0.85, 0.85, 0.7); g.add(c); return c; });
  return { group: g, update(u, lt) {
    RCAM(u);
    const pushV = u >= lt(3);
    const A = [
      { t: lt(1) + 0.3, q: [0], seen: [], e: -1 },
      { t: lt(1) + 1.6, q: [1, 2], seen: [0], e: 0 },
      { t: lt(1) + 3.0, q: [2, 3], seen: [0, 1], e: 2 },
      { t: lt(1) + 4.4, q: [3, 3], seen: [0, 1, 2], e: 3 },
    ];
    const B = [
      { t: lt(3) + 0.3, q: [0], seen: [0], e: -1 },
      { t: lt(3) + 1.3, q: [1, 2], seen: [0, 1, 2], e: 0 },
      { t: lt(3) + 2.4, q: [2, 3], seen: [0, 1, 2, 3], e: 2 },
      { t: lt(3) + 3.5, q: [3], seen: [0, 1, 2, 3], e: 3 },
    ];
    const ST = pushV ? B : A; const { i, k } = seq(u, ST.map((s) => s.t), 0.45); const on = u >= ST[0].t - 0.4 && (pushV || u < lt(3) - 0.3);
    const s = ST[i];
    ns.forEach((n, j) => tint(n, on && s.seen.includes(j) ? colLerp(C.blue, C.teal, 1) : new THREE.Color(C.blue)));
    ar.forEach((x, j) => tint(x, on && (s.e === j || (s.e === 0 && j === 1)) ? colLerp(C.grey, C.amber, k) : new THREE.Color(C.grey)));
    P.forEach((p, j) => label(NM[j], p.clone().add(V(0, 0, 0.6)), "num s", S(0.3, 1.0, u)));
    const dup = !pushV && i === 3 ? S(ST[3].t, ST[3].t + 0.5, u) : 0;
    qc.forEach((c, j) => {
      const v = s.q[j]; if (v === undefined || !on) { pop(c, 0); return; }
      at(c, 3.0 + j * 1.05, 0.9, 0); pop(c, S(ST[0].t - 0.4, ST[0].t, u)); tint(c, colLerp(C.amber, C.red, v === 3 ? dup : 0));
      label(NM[v], V(3.0 + j * 1.05, 0.9, 0.45), "num s", 1);
    });
    label("queue →", V(1.6, 0.9, 0), "small amber", on ? 1 : 0);
    label("D queued twice ✗", V(5.4, -0.15, 0), "tag red", dup * (1 - S(lt(3) - 0.4, lt(3) - 0.1, u)));
    label(pushV ? "mark on push" : "mark on pop", V(4.8, 7.1, 0), "code " + (pushV ? "teal" : "red"), on ? S(lt(1) - 0.2, lt(1) + 0.3, u) : 0);
    label("C: D already seen → skip", V(4.8, 1.85, 0.4), "tag teal", pushV ? S(B[3].t - 0.2, B[3].t + 0.4, u) : 0);
    PANEL("node = queue.popleft()\nseen.add(node)        # ✗ too late\nfor nb in adj[node]:\n    if nb not in seen:\n        queue.append(nb)", S(lt(1) - 0.2, lt(1) + 0.4, u) * (1 - S(lt(3) - 0.3, lt(3), u)), "red");
    PANEL("node = queue.popleft()\nfor nb in adj[node]:\n    if nb not in seen:\n        seen.add(nb)  # ✓ on push\n        queue.append(nb)", S(lt(3) - 0.1, lt(3) + 0.4, u), "teal");
    fx("fire", V(4.0, 0.9, 0.4), u, lt(2) - 0.2, { until: lt(3) - 0.3, w: 2.4, size: 1.0 });       // duplicate entries pile up
    fx("sparkle", V(3.0, 0.9, 0.4), u, B[3].t + 0.2, { size: 0.9 });                                 // one entry per node
    keyTag("mark visited on push", S(lt(3) + 3.8, lt(3) + 4.6, u), "teal");
  } };
})();

// 4 · Shortest paths: BFS by distance (4 moves) vs a DFS path (10 moves); O(V + E) with lists
const B4 = (() => {
  const g = new THREE.Group(); const R = 3, Cn = 5; const X = (c) => 2.0 + c * 1.6, Y = (r) => 5.4 - r * 1.6;
  const ns = []; for (let r = 0; r < R; r++) for (let c = 0; c < Cn; c++) { const n = sph(0.42, mat(C.blue, { e: C.blue, ei: 0.4 })); at(n, X(c), Y(r), 0); g.add(n); ns.push(n); }
  const rods = [];
  for (let r = 0; r < R; r++) for (let c = 0; c < Cn; c++) {
    if (c < Cn - 1) { const x = rod(C.grey, 0.04, 0.3); x.userData.set(V(X(c), Y(r), 0), V(X(c + 1), Y(r), 0)); g.add(x); rods.push(x); }
    if (r < R - 1) { const x = rod(C.grey, 0.04, 0.3); x.userData.set(V(X(c), Y(r), 0), V(X(c), Y(r + 1), 0)); g.add(x); rods.push(x); }
  }
  const DFS = [[1, 0], [0, 0], [0, 1], [1, 1], [2, 1], [2, 2], [1, 2], [0, 2], [0, 3], [0, 4], [1, 4]];
  const tok = sph(0.22, glow(C.amber, 1.3)); g.add(tok);
  return { group: g, update(u, lt) {
    RCAM(u);
    const d = (r, c) => Math.abs(r - 1) + c;                                    // distance from S = (1, 0)
    const wave = (k) => lt(0) + 4.2 + k * 1.1;
    const dfsOn = u >= lt(2) - 0.2 && u < lt(3) - 0.2;
    ns.forEach((n, j) => { const r = Math.floor(j / Cn), c = j % Cn; const k = S(wave(d(r, c)), wave(d(r, c)) + 0.4, u);
      tint(n, (r === 1 && c === 4) ? colLerp(C.violet, C.teal, k) : colLerp(C.blue, colLerp(C.teal, C.blue, d(r, c) / 6), k * (dfsOn ? 0.3 : 1))); });
    for (let r = 0; r < R; r++) for (let c = 0; c < Cn; c++) label(String(d(r, c)), V(X(c), Y(r), 0.5), "num s", S(wave(d(r, c)), wave(d(r, c)) + 0.4, u) * (dfsOn ? 0.25 : 1));
    label("S", V(X(0) - 0.85, Y(1), 0), "tag teal", S(0.4, 1.0, u)); label("T", V(X(4) + 0.85, Y(1), 0), "tag violet", S(0.4, 1.0, u));
    label("first reach of T: 4 moves", V(X(2), Y(0) + 1.1, 0), "code teal", S(wave(4) + 0.3, wave(4) + 0.8, u) * (1 - S(lt(2) - 0.4, lt(2) - 0.1, u)));
    const t0 = lt(2) + 0.2, t1 = lt(3) - 0.8, x = clamp((u - t0) / (t1 - t0)) * (DFS.length - 1), a = Math.min(DFS.length - 2, Math.floor(x));
    const pa = V(X(DFS[a][1]), Y(DFS[a][0]), 0.6), pb = V(X(DFS[a + 1][1]), Y(DFS[a + 1][0]), 0.6);
    tok.position.copy(pa.lerp(pb, ease(x - a))); pop(tok, dfsOn ? 1 : 0);
    label(`DFS path: ${Math.round(x)} moves`, V(X(2), Y(0) + 1.1, 0), "code amber", dfsOn ? S(t0, t0 + 0.4, u) : 0);
    label("V = 15 nodes · E = 22 edges", V(X(2), Y(2) - 1.1, 0), "tag", S(lt(3) + 0.4, lt(3) + 1.0, u));
    PANEL("adjacency lists:\n  each node queued once   V\n  each list read once     E\n  → O(V + E)\n\nadjacency matrix:\n  scan a full row per node\n  → O(V²)", S(lt(3) - 0.2, lt(3) + 0.4, u));
    fx("sparkle", V(X(4), Y(1), 0.5), u, wave(4) + 0.2, { size: 1.0 });                                // T reached first = shortest
    keyTag("equal costs → BFS = shortest", S(wave(4) + 1.0, wave(4) + 1.8, u), "teal");
  } };
})();

// 5 · Multi-source BFS: rotting oranges, 4 minutes; a walled-off orange → −1
const B5 = (() => {
  const g = new THREE.Group(); const GR = [[2, 1, 1], [1, 1, 0], [0, 1, 1]];
  const G = grid(g, 3, 3, 4.6, 5.4);
  const MIN = [[0, 1, 2], [1, 2, -1], [-1, 3, 4]];
  const mini = [2, 0, 1].map((v, i) => { const c = cell(v === 1 ? C.amber : v === 2 ? C.green : 0x26323c, 0.85, 0.85, 0.5); at(c, 4.6 + i * 1.0, 0.6, 0); g.add(c); return c; });
  return { group: g, update(u, lt) {
    RCAM(u);
    const m0 = lt(1) + 0.6, mt = (m) => (m === 0 ? m0 : lt(2) + 2.0 + (m - 1) * 0.9);
    let minute = 0; for (let m = 1; m <= 4; m++) if (u >= mt(m)) minute = m;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      const v = GR[r][c], m = MIN[r][c]; const rot = m >= 0 ? S(mt(m), mt(m) + 0.4, u) : 0;
      tint(G.cs[G.id(r, c)], v === 0 ? new THREE.Color(0x26323c) : v === 2 ? new THREE.Color(C.green) : colLerp(C.amber, C.green, rot));
      label(v === 0 ? "0" : rot > 0.5 || v === 2 ? "2" : "1", G.at(r, c).add(V(0, 0, 0.45)), "num s" + (v === 0 ? " dim" : ""), S(0.3, 1.0, u));
      if (m > 0) label(`m${m}`, G.at(r, c).add(V(0.38, 0.38, 0.45)), "small", rot * (1 - S(lt(4) - 0.2, lt(4) + 0.2, u)));
    }
    const QS = ["(0,0)", "(0,1) (1,0)", "(0,2) (1,1)", "(2,1)", "(2,2)"];
    label(`minute ${minute} · queue: ${QS[minute]}`, V(5.8, 7.0, 0), "code amber", S(m0 - 0.3, m0 + 0.2, u) * (1 - S(lt(3) - 0.3, lt(3), u)));
    label("4 minutes", V(5.8, 7.0, 0), "code teal", S(lt(3) - 0.1, lt(3) + 0.3, u) * (1 - S(lt(4) - 0.3, lt(4), u)));
    // walled off: 2 0 1 → −1
    const w = S(lt(3) + 0.2, lt(3) + 0.8, u); mini.forEach((c) => pop(c, w));
    [2, 0, 1].forEach((v, i) => label(String(v), V(4.6 + i * 1.0, 0.6, 0.4), "num s" + (v === 0 ? " dim" : ""), w));
    label("walled off → −1", V(8.6, 0.6, 0), "tag red", S(lt(3) + 1.4, lt(3) + 2.0, u));
    // DFS gets the minutes wrong: from (0,0) it reaches (1,0) third
    const dw = S(lt(4) + 0.4, lt(4) + 1.0, u);
    label("DFS: 3 · true: 1 ✗", G.at(1, 0).add(V(-2.0, 0, 0.4)), "tag red", dw);
    PANEL("queue = deque(every rotten cell)   # minute 0\nwhile queue and fresh > 0:\n    minutes += 1\n    for _ in range(len(queue)):\n        r, c = queue.popleft()\n        for each fresh neighbour:\n            make it rotten; fresh -= 1\n            queue.append(neighbour)\nreturn minutes if fresh == 0 else -1",
      S(lt(1) - 0.3, lt(1) + 0.3, u) * (1 - S(lt(4) - 0.3, lt(4), u)));
    keyTag("all sources start at 0", S(lt(1) + 2.2, lt(1) + 3.0, u) * (1 - S(lt(3) + 2.2, lt(3) + 2.8, u)), "teal");
    keyTag("O(rows × cols)", S(lt(3) + 2.8, lt(3) + 3.6, u), "teal");
  } };
})();

lessonRun({
  course: "DSA", n: 13, title: "Graph traversal", color: C.teal,
  takeaway: "Visited set marked on push, O(V + E); BFS for equal-cost shortest paths and many sources.",
  beats: [
    { t: "Counting islands", scene: FILM[13] },
    { t: "Grids are graphs", scene: B2 },
    { t: "Mark when you push", scene: B3 },
    { t: "Shortest paths", scene: B4 },
    { t: "Many sources at once", scene: B5 },
  ],
});
