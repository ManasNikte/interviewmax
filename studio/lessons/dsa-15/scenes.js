// Lesson video dsa-15 · Union-Find. Beat 1 reuses the film's Union-Find scene; beats 2-5 cover union by size and path
// compression (α(n)), the redundant edge and component counting, Kruskal's MST, and the limits (merges only, undirected).
// Every frame is a pure function of (u, lt).
import { THREE, C, S, win, V, lerp, clamp, ease, mat, glow, sph, at, setOpacity, pop, tint, colLerp, rod, arrow, cell,
  label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM } from "../../kits/dsa/kit.js";

const PANEL = (text, a, cls = "") => screenLabel(text, 110, 290, "panel " + cls, a);
const RCAM = (u, x = 2.6) => camKeys(u, [[0, V(x, 4.4, 16), V(x, 2.8, 0)]], 0.5);
const ball = (g, c = C.blue, r = 0.5) => { const n = sph(r, mat(c, { e: c, ei: 0.4 })); g.add(n); return n; };

// 2 · Keep the trees flat: union by size; a chain; path halving
const B2 = (() => {
  const g = new THREE.Group();
  const A = new THREE.Group(); g.add(A);
  const AP0 = [V(2.6, 5.8, 0), V(1.6, 4.4, 0), V(3.6, 4.4, 0), V(7.0, 5.8, 0), V(7.0, 4.4, 0)];
  const AP1 = [V(3.6, 5.8, 0), V(2.0, 4.4, 0), V(3.6, 4.4, 0), V(5.2, 4.4, 0), V(5.2, 3.0, 0)];
  const APAR = [-1, 0, 0, 0, 3];
  const an = AP0.map((_, j) => ball(A, j < 3 ? C.teal : C.violet, 0.45));
  const ar = AP0.map(() => { const r = rod(C.grey, 0.045, 0.4); A.add(r); return r; });
  const B = new THREE.Group(); g.add(B);
  const CH = [0, 1, 2, 3, 4].map((k) => V(5.0, 6.2 - k * 1.2, 0));
  const FL = [V(5.0, 6.2, 0), V(3.6, 4.8, 0), V(6.4, 4.8, 0), V(5.6, 3.4, 0), V(7.2, 3.4, 0)];
  const bn = CH.map(() => ball(B, C.blue, 0.42));
  const br = CH.map(() => { const r = rod(C.grey, 0.045, 0.4); B.add(r); return r; });
  const tok = sph(0.2, glow(C.amber, 1.4)); g.add(tok);
  return { group: g, update(u, lt) {
    RCAM(u);
    // phase A: the 2-node tree goes under the 3-node root
    const aOn = 1 - S(lt(1) - 0.4, lt(1) + 0.1, u); setOpacity(A, aOn); A.visible = aOn > 0.01;
    const m = S(lt(0) + 3.6, lt(0) + 4.6, u);
    const ap = AP0.map((p, j) => p.clone().lerp(AP1[j], m));
    an.forEach((n, j) => n.position.copy(ap[j]));
    ar.forEach((r, j) => { const p = APAR[j]; if (p < 0 || (j === 3 && m < 0.05)) { r.visible = false; return; } r.visible = true; r.userData.set(ap[j], ap[p]); tint(r, j === 3 ? colLerp(C.grey, C.amber, m) : new THREE.Color(C.grey)); });
    label(m < 0.5 ? "size 3" : "size 5", ap[0].clone().add(V(0, 0.9, 0)), "small teal", aOn * S(0.4, 1.0, u));
    label("size 2", ap[3].clone().add(V(0, 0.9, 0)), "small violet", aOn * S(0.4, 1.0, u) * (1 - m));
    label("smaller under larger: height stays 2", V(4.6, 1.6, 0), "tag teal", aOn * S(lt(0) + 4.6, lt(0) + 5.2, u));
    // phase B: a chain, then path halving
    const bOn = S(lt(1) - 0.2, lt(1) + 0.3, u); setOpacity(B, bOn); B.visible = bOn > 0.01;
    const h1 = S(lt(2) + 2.6, lt(2) + 3.3, u), h2 = S(lt(2) + 3.8, lt(2) + 4.5, u);   // 4 → 2, then 2 → 0 (and the tree settles)
    const par = [-1, 0, 1, 2, 3]; if (h1 > 0.5) par[4] = 2; if (h2 > 0.5) par[2] = 0;
    const lay = S(lt(2) + 4.5, lt(2) + 5.3, u);
    const bp = CH.map((p, j) => p.clone().lerp(FL[j], lay));
    bn.forEach((n, j) => { n.position.copy(bp[j]); pop(n, S(lt(1) + 0.3 + j * 0.35, lt(1) + 0.6 + j * 0.35, u)); });
    br.forEach((r, j) => { const p = par[j]; if (p < 0) { r.visible = false; return; } r.visible = u > lt(1) + 0.6 + j * 0.35; r.userData.set(bp[j], bp[p]); tint(r, (j === 4 && h1 > 0.5) || (j === 2 && h2 > 0.5) ? C.amber : C.grey); });
    // the find token: climbs the chain (line 1), then climbs with halving (line 2)
    const c0 = lt(1) + 2.6, c1 = lt(2) - 0.4;
    let tp = null;
    if (u > c0 && u < c1) { const x = clamp((u - c0) / (c1 - c0 - 1.0)) * 4; const a = Math.min(3, Math.floor(x)); tp = bp[4 - a].clone().lerp(bp[3 - a], ease(x - a)); }
    if (u > lt(2) + 2.2 && u < lt(2) + 4.8) { const k1 = S(lt(2) + 2.6, lt(2) + 3.3, u), k2 = S(lt(2) + 3.8, lt(2) + 4.5, u); tp = bp[4].clone().lerp(bp[2], k1).lerp(bp[0], k2); }
    if (tp) tok.position.copy(tp).add(V(0.55, 0.35, 0)); pop(tok, tp ? 1 : 0);
    CH.forEach((_, j) => label(String(j), bp[j].clone().add(V(0, 0, 0.5)), "num s", bOn * S(lt(1) + 0.3 + j * 0.35, lt(1) + 0.6 + j * 0.35, u)));
    label("find(4): 4 steps", V(8.4, 3.6, 0), "code red", S(c0 + 0.4, c0 + 0.9, u) * (1 - S(lt(2) - 0.4, lt(2), u)));
    label("4 → grandparent 2", V(8.6, 2.0, 0), "small amber", win(lt(2) + 2.6, lt(2) + 4.0, u));
    label("2 → grandparent 0", V(8.6, 2.0, 0), "small amber", win(lt(2) + 3.8, lt(2) + 5.2, u));
    label("next find(4): 2 steps", V(5.4, 1.9, 0), "code teal", S(lt(2) + 5.4, lt(2) + 6.0, u));
    PANEL("def find(x):\n    while parent[x] != x:\n        parent[x] = parent[parent[x]]  # halve\n        x = parent[x]\n    return x\n\ndef union(a, b):\n    ra, rb = find(a), find(b)\n    if ra == rb: return False\n    if size[ra] < size[rb]: ra, rb = rb, ra\n    parent[rb] = ra; size[ra] += size[rb]\n    return True",
      S(lt(3) - 0.2, lt(3) + 0.4, u));
    keyTag("both tricks: α(n) ≤ 4", S(lt(3) + 3.2, lt(3) + 4.0, u), "teal");
  } };
})();

// 3 · Same root = cycle: edges [[1,2],[2,3],[3,4],[1,4],[1,5]] → [1, 4]; groups = n − successful unions
const B3 = (() => {
  const g = new THREE.Group();
  const P = { 1: V(3.6, 3.4, 0), 2: V(6.0, 5.0, 0), 3: V(8.4, 3.4, 0), 4: V(6.0, 1.8, 0), 5: V(3.6, 0.8, 0) };
  const ns = {}; [1, 2, 3, 4, 5].forEach((k) => { ns[k] = ball(g, C.blue, 0.48); ns[k].position.copy(P[k]); });
  const ED = [[1, 2], [2, 3], [3, 4], [1, 4], [1, 5]];
  const rs = ED.map(([a, b]) => { const r = rod(C.grey, 0.06, 0.5); r.userData.set(P[a], P[b]); g.add(r); return r; });
  return { group: g, update(u, lt) {
    RCAM(u);
    const T = [lt(1) + 1.8, lt(1) + 2.9, lt(1) + 4.0, lt(2) + 0.4, lt(3) + 3.0];
    const ok = [true, true, true, false, true];
    const red = S(lt(2) + 2.2, lt(2) + 2.8, u);
    rs.forEach((r, i) => { const k = S(T[i], T[i] + 0.4, u); setOpacity(r, k); tint(r, ok[i] ? colLerp(C.grey, C.teal, k) : colLerp(C.amber, C.red, red), ok[i] ? 0.5 + 0.5 * k : 1); });
    const inG = (j) => j === 1 ? T[0] : j === 2 ? T[0] : j === 3 ? T[1] : j === 4 ? T[2] : T[4];
    [1, 2, 3, 4, 5].forEach((j) => { tint(ns[j], colLerp(C.blue, j === 1 ? C.violet : C.teal, S(inG(j), inG(j) + 0.4, u))); label(String(j), P[j].clone().add(V(0, 0, 0.55)), "num s", S(0.3, 0.9, u)); });
    label("root", P[1].clone().add(V(-1.1, 0, 0)), "small violet", S(T[0] + 0.3, T[0] + 0.8, u));
    label("find(1) = 1 = find(4)", V(6.0, 3.4, 0), "code amber", S(lt(2) + 0.8, lt(2) + 1.4, u) * (1 - S(lt(3) - 0.3, lt(3), u)));
    label("[1, 4] closes the cycle", P[4].clone().add(V(-2.6, -0.4, 0)), "tag red", S(lt(2) + 2.6, lt(2) + 3.2, u));
    const joins = T.filter((t, i) => ok[i] && u >= t + 0.2).length;
    label(`groups: 5 − ${joins} = ${5 - joins}`, V(6.0, 6.1, 0), "code teal", S(lt(1) + 0.8, lt(1) + 1.3, u));
    PANEL("for a, b in edges:\n    ra, rb = find(a), find(b)\n    if ra == rb:\n        return [a, b]    # already connected\n    union(ra, rb)        # groups -= 1", S(lt(1) - 0.2, lt(1) + 0.4, u));
    fx("boom", P[1].clone().lerp(P[4], 0.5), u, lt(2) + 2.2, { size: 0.9, pal: "fire" });            // the redundant edge
    keyTag("same root → cycle", S(lt(2) + 3.2, lt(2) + 4.0, u), "amber");
  } };
})();

// 4 · Kruskal: sort by weight, keep edges joining different groups → MST weight 11
const B4 = (() => {
  const g = new THREE.Group();
  const P = { A: V(3.4, 6.0, 0), B: V(6.8, 6.4, 0), C: V(5.0, 3.4, 0), D: V(9.4, 4.4, 0), E: V(8.0, 1.6, 0) };
  const ns = {}; Object.keys(P).forEach((k) => { ns[k] = ball(g, C.blue, 0.48); ns[k].position.copy(P[k]); });
  const ED = [["A", "C", 1], ["B", "C", 2], ["D", "E", 3], ["A", "B", 4], ["B", "D", 5], ["C", "D", 8], ["C", "E", 9]];
  const rs = ED.map(([a, b]) => { const r = rod(C.grey, 0.06, 0.4); r.userData.set(P[a], P[b]); g.add(r); return r; });
  return { group: g, update(u, lt) {
    RCAM(u);
    const T = [lt(1) + 3.2, lt(1) + 4.6, lt(1) + 6.0, lt(2) + 1.6, lt(3) + 0.4];
    const keep = [true, true, true, false, true];
    rs.forEach((r, i) => { const k = i < 5 ? S(T[i], T[i] + 0.4, u) : 0;
      tint(r, i < 5 ? (keep[i] ? colLerp(C.grey, C.teal, k) : colLerp(C.grey, C.red, k * (1 - 0.6 * S(lt(3) - 0.4, lt(3), u)))) : new THREE.Color(C.grey), 0.4 + 0.8 * k);
      r.scale.x = r.scale.z = 1 + (keep[i] ? k : 0); });
    const grp = (k) => { const t = u; if (k === "A" || k === "C") return t >= T[0] ? 1 : 0; if (k === "B") return t >= T[1] ? 1 : 0; if (k === "D" || k === "E") return t >= T[4] ? 1 : t >= T[2] ? 2 : 0; return 0; };
    Object.keys(P).forEach((k) => { const gr = grp(k); tint(ns[k], gr === 1 ? C.teal : gr === 2 ? C.violet : C.blue); label(k, P[k].clone().add(V(0, 0, 0.55)), "num s", S(0.3, 0.9, u)); });
    ED.forEach(([a, b, w]) => label(String(w), P[a].clone().lerp(P[b], 0.5).add(V(0, 0.32, 0.3)), "small", S(0.5, 1.1, u)));
    const mark = (i) => (i < 5 && u >= T[i] ? (keep[i] ? "  ✓" : "  ✗ same root") : i >= 5 && u >= lt(3) + 3.0 ? "  — stop" : "");
    PANEL("sorted by weight:\n" + ED.map(([a, b, w], i) => `${a}–${b}  ${w}${mark(i)}`).join("\n") + (u >= lt(3) + 3.0 ? "\n\n4 edges = V − 1 · total 11" : ""), S(lt(0) + 2.2, lt(0) + 2.8, u));
    fx("sparkle", P.B.clone().lerp(P.D, 0.5), u, T[4] + 0.3, { size: 1.0 });                          // the tree is complete
    keyTag("MST weight 11", S(lt(3) + 3.2, lt(3) + 4.0, u), "teal");
  } };
})();

// 5 · Limits: merges only; undirected only (A→B, A→C, B→C is a DAG, yet B and C share a root)
const B5 = (() => {
  const g = new THREE.Group(); const P = [V(3.6, 4.6, 0), V(7.0, 6.0, 0), V(7.0, 2.8, 0)]; const NM = ["A", "B", "C"];
  const ns = P.map((p) => { const n = ball(g, C.blue, 0.5); n.position.copy(p); return n; });
  const E = [[0, 1], [0, 2], [1, 2]];
  const rs = E.map(([a, b]) => { const r = rod(C.teal, 0.05, 0.5); r.userData.set(P[a], P[b]); g.add(r); return r; });
  const ar = E.map(([a, b]) => { const x = arrow(C.grey, 0.055, 0.6); const d = P[b].clone().sub(P[a]).normalize(); x.userData.set(P[a].clone().add(d.clone().multiplyScalar(0.6)), P[b].clone().sub(d.multiplyScalar(0.65))); g.add(x); return x; });
  return { group: g, update(u, lt) {
    RCAM(u);
    const r0 = 1 - S(lt(1) - 0.3, lt(1) + 0.2, u); rs.forEach((r) => setOpacity(r, r0));
    ns.forEach((n, j) => { tint(n, colLerp(C.blue, C.teal, r0)); label(NM[j], P[j].clone().add(V(0, 0, 0.6)), "num s", S(0.3, 0.9, u)); });
    label("split C off?  ✗ not supported", V(5.4, 1.5, 0), "tag red", S(lt(0) + 3.2, lt(0) + 3.8, u) * r0);
    const T = [lt(1) + 1.6, lt(1) + 2.6, lt(1) + 4.6];
    ar.forEach((x, i) => { const k = S(T[i] - 0.4, T[i], u); setOpacity(x, S(lt(1), lt(1) + 0.5, u)); tint(x, i === 2 ? colLerp(C.grey, C.red, S(T[2] + 1.0, T[2] + 1.6, u)) : colLerp(C.grey, C.teal, k)); });
    label("union(A, B) · union(A, C)", V(5.4, 7.2, 0), "code teal", S(T[0], T[0] + 0.5, u) * (1 - S(lt(2) - 0.3, lt(2), u)));
    label("B → C: same root → \"cycle\"", V(9.6, 4.4, 0), "tag red", S(T[2] + 1.0, T[2] + 1.6, u));
    label("but no directed cycle: it is a DAG", V(5.4, 1.5, 0), "tag amber", S(T[2] + 2.4, T[2] + 3.0, u));
    PANEL("directed cycles:\n  DFS with 3 colours\n  (edge to in-progress node)\nor\n  Kahn's: output < V nodes", S(lt(2) - 0.1, lt(2) + 0.5, u), "teal");
    keyTag("merges only · undirected only", S(lt(2) + 1.0, lt(2) + 1.8, u), "amber");
  } };
})();

lessonRun({
  course: "DSA", n: 15, title: "Union-Find", color: C.teal,
  takeaway: "Roots name groups; same root means a cycle; flat trees make every operation near O(1).",
  beats: [
    { t: "Roots name groups", scene: FILM[15] },
    { t: "Keep the trees flat", scene: B2 },
    { t: "Same root: a cycle", scene: B3 },
    { t: "Kruskal's spanning tree", scene: B4 },
    { t: "Know the limits", scene: B5 },
  ],
});
