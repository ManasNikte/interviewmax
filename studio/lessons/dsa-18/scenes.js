// Lesson video dsa-18 · Backtracking. Beat 1 reuses the film's subsets scene; beats 2-5 cover the template and the
// permutation tree (16 nodes), copying the path and undoing exactly, N-Queens with diagonal keys, and skipping equal siblings.
// Every frame is a pure function of (u, lt).
import { THREE, C, S, win, V, lerp, clamp, ease, mat, glow, sph, at, setOpacity, pop, tint, colLerp, rod, arrow, cell,
  label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM } from "../../kits/dsa/kit.js";

const PANEL = (text, a, cls = "") => screenLabel(text, 110, 290, "panel " + cls, a);
const RCAM = (u, x = 2.6) => camKeys(u, [[0, V(x, 4.4, 16), V(x, 2.8, 0)]], 0.5);
const ball = (g, c = C.blue, r = 0.3) => { const n = sph(r, mat(c, { e: c, ei: 0.45 })); g.add(n); return n; };

// 2 · The template; permutations of [1, 2, 3]: 1 + 3 + 6 + 6 = 16 nodes
const B2 = (() => {
  const g = new THREE.Group(); const P = {}; const ORDER = [];
  (function dfs(path, x, w) { ORDER.push(path); P[path] = V(x, 6.6 - path.length * 1.45, 0);
    const rest = [1, 2, 3].filter((d) => !path.includes(String(d))); rest.forEach((d, i) => dfs(path + d, rest.length === 1 ? x : x + (i - (rest.length - 1) / 2) * w, w / (rest.length === 3 ? 3.3 : 1)));
  })("", 5.8, 2.0);
  const ns = {}; ORDER.forEach((p) => { ns[p] = ball(g, C.blue, p.length === 3 ? 0.32 : 0.28); ns[p].position.copy(P[p]); });
  const rs = ORDER.filter((p) => p).map((p) => { const r = rod(C.grey, 0.03, 0.3); r.userData.set(P[p.slice(0, -1)], P[p]); g.add(r); return [p, r]; });
  return { group: g, update(u, lt) {
    RCAM(u);
    const T = (i) => lt(1) + 0.4 + i * ((lt(2) + 1.2 - lt(1) - 0.4) / (ORDER.length - 1));
    const n = ORDER.filter((p, i) => u >= T(i)).length;
    ORDER.forEach((p, i) => { pop(ns[p], S(T(i), T(i) + 0.3, u)); tint(ns[p], p.length === 3 ? C.teal : i === n - 1 ? C.amber : C.violet); });
    rs.forEach(([p, r]) => { r.visible = u >= T(ORDER.indexOf(p)); });
    ORDER.forEach((p, i) => { if (p) label(p.split("").join(" "), P[p].clone().add(V(0, p.length === 3 ? -0.6 : 0.48, 0)), "small" + (p.length === 3 ? " teal" : ""), S(T(i), T(i) + 0.3, u)); });
    label(`nodes: ${n} · complete: ${ORDER.filter((p, i) => u >= T(i) && p.length === 3).length}`, V(5.8, 7.5, 0), "code", S(T(0), T(0) + 0.4, u));
    label("1 + 3 + 6 + 6 = 16", V(5.8, 0.6, 0), "tag teal", S(lt(2) + 1.4, lt(2) + 2.0, u) * (1 - S(lt(3) - 0.3, lt(3), u)));
    label("orders: n · n! · subsets: n · 2ⁿ", V(5.8, 0.6, 0), "tag amber", S(lt(3) + 0.4, lt(3) + 1.0, u));
    PANEL("def backtrack(path):\n    if complete(path):\n        result.append(path[:])\n        return\n    for option in options(path):\n        if valid(option):\n            path.append(option)   # choose\n            backtrack(path)       # explore\n            path.pop()            # un-choose",
      S(lt(0) - 0.2, lt(0) + 0.4, u));
    keyTag("time ~ number of results", S(lt(3) + 1.2, lt(3) + 2.0, u), "teal");
  } };
})();

// 3 · Copy the path; undo exactly
const B3 = (() => {
  const g = new THREE.Group(); const PERM = ["123", "132", "213", "231", "312", "321"];
  const path = [0, 1, 2].map((j) => { const c = cell(C.amber, 0.8, 0.8, 0.6); at(c, 4.8 + j * 1.0, 4.2, 0); g.add(c); return c; });
  const slots = PERM.map((_, i) => { const c = cell(C.blue, 0.95, 0.7, 0.5); at(c, 3.6 + i * 1.15, 1.0, 0); g.add(c); return c; });
  const refs = PERM.map((_, i) => { const r = rod(C.amber, 0.03, 0.8); r.userData.set(V(3.6 + i * 1.15, 1.4, 0), V(5.8, 3.75, 0)); g.add(r); return r; });
  const lamps = [1, 2, 3].map((d, j) => { const s = sph(0.32, mat(C.grey, { e: C.grey, ei: 0.4 })); at(s, 4.8 + j * 1.0, 4.2, 0); g.add(s); return s; });
  return { group: g, update(u, lt) {
    RCAM(u);
    const p3 = 1 - S(lt(3) - 0.4, lt(3), u);
    const empty = S(lt(1) + 0.6, lt(1) + 1.2, u), copy = S(lt(2) + 0.6, lt(2) + 1.2, u);
    path.forEach((c, j) => { pop(c, S(0.3, 0.8, u) * (1 - empty * (1 - copy)) * p3); });
    [1, 2, 3].forEach((d, j) => label(String(d), path[j].position.clone().add(V(0, 0, 0.45)), "num s", S(0.3, 0.8, u) * (1 - empty * (1 - copy)) * p3));
    label("path", V(3.6, 4.2, 0), "small amber", S(0.4, 0.9, u) * p3);
    slots.forEach((c, i) => { pop(c, S(lt(0) + 2.6 + i * 0.12, lt(0) + 3.0 + i * 0.12, u) * p3); tint(c, copy > 0.5 ? C.teal : empty > 0.5 ? C.red : C.blue); });
    refs.forEach((r) => setOpacity(r, S(lt(0) + 3.4, lt(0) + 4.0, u) * (1 - copy) * p3));
    PERM.forEach((s, i) => label(copy > 0.5 ? s.split("").join(",") : empty > 0.5 ? "[ ]" : "→", V(3.6 + i * 1.15, 1.0, 0.4), "small" + (copy > 0.5 ? " teal" : empty > 0.5 ? " red" : ""), S(lt(0) + 3.0, lt(0) + 3.5, u) * p3));
    label("result", V(2.4, 1.0, 0), "small", S(lt(0) + 2.6, lt(0) + 3.0, u) * p3);
    label("6 references to 1 list", V(6.5, 2.3, 0), "tag amber", win(lt(0) + 4.0, lt(1) + 0.4, u, 0.3) * p3);
    label("result = [[], [], [], [], [], []]", V(6.5, 2.3, 0), "code red", S(lt(1) + 1.2, lt(1) + 1.8, u) * (1 - copy));
    PANEL("result.append(path)      # ✗ the same object", S(lt(0) - 0.2, lt(0) + 0.4, u) * (1 - S(lt(2) - 0.3, lt(2), u)), "red");
    PANEL("result.append(path[:])   # ✓ a copy\nresult.append(list(path))", S(lt(2) - 0.1, lt(2) + 0.4, u) * p3, "teal");
    // the leaking mark
    const l3 = S(lt(3) - 0.2, lt(3) + 0.3, u);
    const leak = S(lt(3) + 2.4, lt(3) + 3.0, u);
    lamps.forEach((s, j) => { pop(s, l3); tint(s, j === 2 && leak > 0 ? colLerp(C.teal, C.red, leak) : colLerp(C.grey, C.teal, S(lt(3) + 0.6 + j * 0.4, lt(3) + 0.9 + j * 0.4, u) * (j === 1 ? 1 - S(lt(3) + 2.4, lt(3) + 2.8, u) : 1))); });
    [1, 2, 3].forEach((d, j) => label(String(d), V(4.8 + j * 1.0, 4.2, 0.45), "num s", l3));
    label("used", V(3.6, 4.2, 0), "small", l3);
    label("3 still marked after its undo", V(5.8, 5.3, 0), "tag red", S(lt(3) + 3.0, lt(3) + 3.6, u));
    label("branch 1 → 3 is blocked: [1, 3, 2] never found", V(5.8, 2.8, 0), "code red", S(lt(3) + 4.4, lt(3) + 5.0, u));
    PANEL("used[x] = True;  path.append(x)\nbacktrack(path)\npath.pop();      used[x] = False   # undo both", S(lt(3) - 0.1, lt(3) + 0.4, u), "amber");
    fx("poof", V(5.8, 4.2, 0.3), u, lt(1) + 0.6, { size: 1.2 });                                    // the shared list empties
    keyTag("append a copy: path[:]", S(lt(2) + 1.2, lt(2) + 2.0, u) * (1 - S(lt(3) + 4.4, lt(3) + 5.0, u)), "teal");
    keyTag("undo exactly what you did", S(lt(3) + 5.0, lt(3) + 5.8, u), "amber");
  } };
})();

// 4 · N-Queens: one queen per row; cols, row − col, row + col; 4 × 4 → 2 solutions
const B4 = (() => {
  const g = new THREE.Group(); const X = (c) => 4.6 + c * 1.1, Y = (r) => 5.9 - r * 1.1;
  const tiles = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const t = cell((r + c) % 2 ? C.blue : C.glass, 1.0, 1.0, 0.25); at(t, X(c), Y(r), 0); g.add(t); tiles.push(t); }
  const qs = [0, 1, 2, 3].map(() => { const q = sph(0.3, glow(C.amber, 1.2)); g.add(q); return q; });
  const S1 = [1, 3, 0, 2], S2 = [2, 0, 3, 1];
  return { group: g, update(u, lt) {
    RCAM(u);
    const sol2 = S(lt(4) + 2.6, lt(4) + 3.2, u);
    const qT = [lt(0) + 3.2, lt(3) + 1.2, lt(3) + 2.4, lt(3) + 3.6];
    qs.forEach((q, r) => { const c = sol2 > 0.5 ? S2[r] : S1[r]; at(q, X(c), Y(r) + (1 - S(qT[r], qT[r] + 0.4, u)) * 1.2, 0.45); pop(q, S(qT[r] - 0.2, qT[r] + 0.2, u) * (1 - win(lt(4) + 2.3, lt(4) + 3.0, u, 0.3) * 0.999)); });
    const att = (r, c) => { const k1 = S(lt(1) + 0.4, lt(1) + 0.9, u), k2 = S(lt(1) + 1.6, lt(1) + 2.1, u), k3 = S(lt(1) + 2.6, lt(1) + 3.1, u);
      if (r === 0) return null; if (c === 1 && k1) return colLerp(C.blue, C.red, k1); if (r - c === -1 && k2) return colLerp(C.blue, C.amber, k2); if (r + c === 1 && k3) return colLerp(C.blue, C.violet, k3); return null; };
    const fade = 1 - S(lt(3) - 0.3, lt(3), u);
    tiles.forEach((t, i) => { const r = Math.floor(i / 4), c = i % 4; const a = att(r, c); tint(t, a && fade > 0.5 ? a : new THREE.Color((r + c) % 2 ? C.blue : C.glass)); });
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      if (r - c === -1) label(`r−c = ${r - c}`, V(X(c), Y(r) - 0.28, 0.3), "small amber", win(lt(2) + 0.8, lt(3) - 0.2, u, 0.3));
      if (r + c === 1) label(`r+c = ${r + c}`, V(X(c), Y(r) + 0.28, 0.3), "small violet", win(lt(2) + 3.0, lt(3) - 0.2, u, 0.3));
    }
    [0, 1, 2, 3].forEach((r) => label(`row ${r}`, V(X(0) - 1.1, Y(r), 0), "small dim", S(0.5, 1.1, u)));
    label("col · diagonal · anti-diagonal", V(X(1.5), Y(3) - 1.0, 0), "tag red", win(lt(1) + 0.6, lt(2) + 0.6, u, 0.3));
    label(sol2 > 0.5 ? "[2, 0, 3, 1]" : "[1, 3, 0, 2]", V(X(1.5), Y(3) - 1.0, 0), "code teal", S(lt(4) + 1.0, lt(4) + 1.5, u));
    label("count = 2", V(X(3) + 1.9, Y(0), 0), "code teal", S(lt(4) + 3.2, lt(4) + 3.8, u));
    PANEL("def place(row):\n    if row == n: return 1\n    count = 0\n    for c in range(n):\n        if (c in cols or row - c in diag\n                or row + c in anti):\n            continue           # attacked\n        cols.add(c); diag.add(row - c)\n        anti.add(row + c)      # choose\n        count += place(row + 1)\n        cols.remove(c); diag.remove(row - c)\n        anti.remove(row + c)   # un-choose\n    return count",
      S(lt(3) - 0.2, lt(3) + 0.4, u));
    fx("sparkle", V(X(3) + 1.9, Y(0), 0.3), u, lt(4) + 3.3, { size: 1.0 });
    keyTag("diagonal key: row − col", S(lt(2) + 3.8, lt(2) + 4.6, u), "amber");
  } };
})();

// 5 · Duplicate choices: [2, 2, 3], target 5 → sort, skip equal siblings
const B5 = (() => {
  const g = new THREE.Group();
  const P = { r: V(5.8, 6.4, 0), a: V(3.8, 4.8, 0), b: V(5.8, 4.8, 0), c: V(7.8, 4.8, 0), ab: V(3.0, 3.1, 0), ac: V(4.6, 3.1, 0), bc: V(5.8, 3.1, 0), abc: V(3.0, 1.5, 0) };
  const PAR = { a: "r", b: "r", c: "r", ab: "a", ac: "a", bc: "b", abc: "ab" };
  const ns = {}; Object.keys(P).forEach((k) => { ns[k] = ball(g, C.blue, 0.34); ns[k].position.copy(P[k]); });
  const rs = {}; Object.keys(PAR).forEach((k) => { const r = rod(C.grey, 0.035, 0.3); r.userData.set(P[PAR[k]], P[k]); g.add(r); rs[k] = r; });
  const TXT = { r: "0", a: "2", b: "2′", c: "3", ab: "4", ac: "5 ✓", bc: "5", abc: "7" };
  return { group: g, update(u, lt) {
    RCAM(u);
    const order = ["r", "a", "ab", "abc", "ac", "b", "bc", "c"]; const t = (i) => lt(0) + 2.8 + i * 0.45;
    const fix = S(lt(3) - 0.2, lt(3) + 0.6, u);
    order.forEach((k, i) => { const on = S(t(i), t(i) + 0.3, u) * ((k === "b" || k === "bc") ? 1 - 0.85 * fix : 1); pop(ns[k], Math.max(0.001, on)); if (rs[k]) setOpacity(rs[k], on); });
    const ok = S(lt(1) + 0.6, lt(1) + 1.1, u), dup = S(lt(1) + 2.0, lt(1) + 2.6, u), skip = S(lt(2) + 2.4, lt(2) + 3.0, u);
    tint(ns.ac, colLerp(C.blue, C.teal, ok)); tint(ns.bc, colLerp(C.blue, C.red, dup)); tint(ns.b, colLerp(C.blue, C.red, skip)); tint(ns.abc, C.grey);
    order.forEach((k, i) => label(TXT[k], P[k].clone().add(V(0.62, 0.0, 0)), "small" + (k === "ac" ? " teal" : k === "bc" && dup > 0.5 ? " red" : ""), S(t(i), t(i) + 0.3, u) * ((k === "b" || k === "bc") ? 1 - 0.7 * fix : 1)));
    label("7 > 5: prune", P.abc.clone().add(V(1.7, 0, 0)), "small dim", S(t(3) + 0.3, t(3) + 0.7, u));
    label("duplicate [2, 3]", P.bc.clone().add(V(0, -0.85, 0)), "tag red", dup * (1 - fix));
    label("sorted: 2, 2, 3", V(5.8, 7.5, 0), "code", S(lt(2) + 0.4, lt(2) + 1.0, u));
    label("equal to the sibling before → skip", P.b.clone().add(V(1.6, 0.85, 0)), "tag red", skip * (1 - S(lt(3) + 3.0, lt(3) + 3.6, u)));
    label("result: [[2, 3]]", V(5.8, 0.6, 0), "code teal", S(lt(3) + 2.4, lt(3) + 3.0, u));
    PANEL("nums.sort()\ndef bt(start, path, remain):\n    if remain == 0:\n        result.append(path[:]); return\n    for i in range(start, len(nums)):\n        if i > start and nums[i] == nums[i-1]:\n            continue          # equal sibling\n        if nums[i] > remain: break\n        path.append(nums[i])\n        bt(i + 1, path, remain - nums[i])\n        path.pop()",
      S(lt(2) - 0.2, lt(2) + 0.4, u));
    fx("poof", P.b, u, lt(3) + 0.1, { size: 1.0 });                                                    // the duplicate branch is cut at the source
    keyTag("sort, then skip equal siblings", S(lt(3) + 3.4, lt(3) + 4.2, u), "teal");
  } };
})();

lessonRun({
  course: "DSA", n: 18, title: "Backtracking", color: C.teal,
  takeaway: "Choose, explore, un-choose: record copies, undo exactly, and prune as early as you can.",
  beats: [
    { t: "Choose, explore, undo", scene: FILM[18] },
    { t: "The template", scene: B2 },
    { t: "Copy, and undo exactly", scene: B3 },
    { t: "N-Queens", scene: B4 },
    { t: "Duplicate choices", scene: B5 },
  ],
});
