// Lesson video dsa-20 · Greedy. Beat 1 reuses the film's interval-scheduling scene; beats 2-5 cover the exchange argument
// and counter-examples, assign cookies (code problem, JS sort trap), the jump game, and when greedy fails (coins, knapsack).
// Every frame is a pure function of (u, lt).
import { THREE, C, S, win, V, lerp, clamp, ease, mat, glow, sph, at, setOpacity, pop, tint, colLerp, rod, arrow, cell, glassBox,
  label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM } from "../../kits/dsa/kit.js";

const PANEL = (text, a, cls = "") => screenLabel(text, 110, 290, "panel " + cls, a);
const RCAM = (u, x = 2.6) => camKeys(u, [[0, V(x, 4.4, 16), V(x, 2.8, 0)]], 0.5);

// 2 · Prove it (exchange argument), and break other keys with counter-examples
const B2 = (() => {
  const g = new THREE.Group(); const X = (t) => 1.6 + t * 0.62;
  const bars = Array.from({ length: 6 }, () => { const b = cell(C.violet, 1, 0.55, 0.5); g.add(b); return b; });
  const axis = rod(C.grey, 0.02, 0.3); axis.userData.set(V(X(0), 1.6, 0), V(X(13), 1.6, 0)); g.add(axis);
  const put = (b, s, e, y, col, a) => { b.scale.set(Math.max(0.01, (e - s) * 0.62 - 0.06), 1, 1); b.position.set((X(s) + X(e)) / 2, y, 0); pop(b, 1); b.scale.x = Math.max(0.01, (e - s) * 0.62 - 0.06); setOpacity(b, a); b.visible = a > 0.01; tint(b, col); };
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(5.6, 4.4, 15.5), V(5.6, 3.4, 0)]], 0.4);
    const p1 = 1 - S(lt(3) - 0.3, lt(3) + 0.1, u), p2 = S(lt(3) - 0.1, lt(3) + 0.4, u) * (1 - S(lt(4) - 0.3, lt(4) + 0.1, u)), p3 = S(lt(4) - 0.1, lt(4) + 0.4, u);
    [0, 5, 10].forEach((v) => label(String(v), V(X(v), 1.05, 0), "small dim", S(0.4, 1.0, u)));
    if (p1 > 0.01) {
      const sw = S(lt(1) + 0.4, lt(1) + 1.6, u);
      put(bars[0], 1, 5, lerp(5.6, 6.9, sw), C.violet, S(lt(0) + 2.4, lt(0) + 2.9, u) * p1 * (1 - 0.7 * sw));
      put(bars[1], 6, 8, 5.6, C.violet, S(lt(0) + 2.6, lt(0) + 3.1, u) * p1);
      put(bars[2], 9, 12, 5.6, C.violet, S(lt(0) + 2.8, lt(0) + 3.3, u) * p1);
      put(bars[3], 2, 4, lerp(3.8, 5.6, sw), sw > 0.5 ? C.teal : C.amber, S(lt(0) + 3.6, lt(0) + 4.2, u) * p1);
      bars[4].visible = bars[5].visible = false;
      label("best schedule", V(X(0) - 0.4, 5.6, 0), "small violet", S(lt(0) + 2.4, lt(0) + 2.9, u) * p1 * (1 - S(lt(1) + 1.6, lt(1) + 2.0, u)));
      label("ends first", V(X(3), 3.0, 0), "small amber", S(lt(0) + 3.6, lt(0) + 4.2, u) * p1 * (1 - sw));
      label("ends at 4 ≤ 5 → nothing after it clashes", V(X(6.5), 7.6, 0), "tag teal", S(lt(1) + 1.6, lt(1) + 2.2, u) * p1);
      label("still 3 meetings: still optimal", V(X(6.5), 4.3, 0), "tag teal", S(lt(1) + 3.6, lt(1) + 4.2, u) * p1);
    }
    if (p2 > 0.01) {
      put(bars[0], 0, 10, 5.6, u > lt(3) + 2.2 ? C.red : C.amber, p2);
      put(bars[1], 1, 3, 3.9, C.teal, p2); put(bars[2], 4, 6, 3.9, C.teal, p2);
      bars[3].visible = bars[4].visible = bars[5].visible = false;
      label("earliest start: takes 0–10 → 1", V(X(5), 6.6, 0), "tag red", S(lt(3) + 2.0, lt(3) + 2.6, u) * p2);
      label("best: 1–3 and 4–6 → 2", V(X(9.5), 3.9, 0), "tag teal", S(lt(3) + 4.2, lt(3) + 4.8, u) * p2);
    }
    if (p3 > 0.01) {
      put(bars[0], 0, 5, 3.9, C.teal, p3); put(bars[1], 6, 11, 3.9, C.teal, p3); put(bars[2], 4, 7, 5.6, u > lt(4) + 2.0 ? C.red : C.amber, p3);
      bars[3].visible = bars[4].visible = bars[5].visible = false;
      label("shortest first: takes 4–7 → 1", V(X(5.5), 6.6, 0), "tag red", S(lt(4) + 1.8, lt(4) + 2.4, u) * p3);
      label("best: 0–5 and 6–11 → 2", V(X(5.5), 2.6, 0), "tag teal", S(lt(4) + 2.6, lt(4) + 3.2, u) * p3);
    }
    fx("boom", V(X(5), 5.6, 0.3), u, lt(3) + 2.2, { size: 0.9, pal: "smoke" });                      // the counter-example breaks it
    keyTag("exchange argument", S(lt(2) + 0.4, lt(2) + 1.2, u) * (1 - S(lt(3) + 4.6, lt(3) + 5.2, u)), "teal");
    keyTag("1 counterexample is enough", S(lt(3) + 5.2, lt(3) + 6.0, u), "amber");
  } };
})();

// 3 · Assign cookies: sort both, smallest cookie that works; JS sort needs a comparator
const B3 = (() => {
  const g = new THREE.Group(); const GR = [1, 2, 3], CK = [1, 1];
  const kids = GR.map((v, i) => { const s = sph(0.3 + v * 0.1, mat(C.violet, { e: C.violet, ei: 0.45 })); at(s, 4.4 + i * 1.8, 4.0, 0); g.add(s); return s; });
  const cks = CK.map((v, i) => { const c = cell(C.amber, 0.9, 0.5, 0.9); at(c, 4.4 + i * 1.8, 1.4, 0); g.add(c); return c; });
  const js = [0, 1].map(() => [0, 1, 2].map(() => { const c = cell(C.blue, 0.95, 0.8, 0.5); g.add(c); return c; }));
  return { group: g, update(u, lt) {
    RCAM(u);
    const p = 1 - S(lt(4) - 0.3, lt(4) + 0.1, u);
    const t1 = lt(2) + 0.8, t2 = lt(2) + 3.4;
    const fly = S(t1, t1 + 0.7, u);
    kids.forEach((k, i) => { pop(k, S(0.4 + i * 0.2, 0.9 + i * 0.2, u) * p); tint(k, i === 0 && fly > 0.9 ? C.teal : C.violet); });
    GR.forEach((v, i) => label(`greed ${v}`, V(4.4 + i * 1.8, 4.9, 0), "small", S(0.6, 1.2, u) * p));
    cks.forEach((c, i) => { const pos = i === 0 ? V(4.4, 1.4, 0).lerp(V(4.4, 3.15, 0), fly) : V(6.2, 1.4, 0); c.position.copy(pos);
      pop(c, S(lt(0) + 2.0 + i * 0.3, lt(0) + 2.5 + i * 0.3, u) * p * (i === 1 ? 1 - S(t2 + 0.8, t2 + 1.1, u) : 1)); tint(c, i === 1 ? colLerp(C.amber, C.red, S(t2, t2 + 0.4, u)) : C.amber);
      if (c.visible) label(`size ${CK[i]}`, pos.clone().add(V(0, -0.65, 0)), "small amber", p); });
    label("sorted ↑", V(9.6, 4.0, 0), "small dim", S(lt(1) + 0.4, lt(1) + 1.0, u) * p); label("sorted ↑", V(9.6, 1.4, 0), "small dim", S(lt(1) + 0.4, lt(1) + 1.0, u) * p);
    const cp = u < t1 + 0.6 ? 0 : 1, kp = u < t1 + 0.6 ? 0 : 1;
    label("▼ child", V(4.4 + kp * 1.8, 5.5, 0), "small teal", S(lt(1) + 1.6, lt(1) + 2.0, u) * p);
    label("▲ cookie", V(4.4 + cp * 1.8, 0.5, 0), "small amber", S(lt(1) + 2.4, lt(1) + 2.8, u) * p * (1 - S(t2 + 0.8, t2 + 1.1, u)));
    label("1 ≥ 1 ✓ both move on", V(5.3, 2.4, 0), "tag teal", win(t1 + 0.4, t2 - 0.2, u, 0.3) * p);
    label("1 < 2: too small for everyone left → skip", V(6.2, 2.4, 0), "tag red", win(t2, lt(3) + 0.6, u, 0.3) * p);
    label("content children: 1", V(6.2, 2.4, 0), "code teal", S(lt(3) + 0.6, lt(3) + 1.1, u) * p);
    PANEL("greed, sizes = sorted(greed), sorted(sizes)\nchild = 0\nfor cookie in sizes:\n    if child < len(greed) and \\\n            cookie >= greed[child]:\n        child += 1      # smallest that works\nreturn child", S(lt(1) - 0.2, lt(1) + 0.4, u) * p);
    // JavaScript sort
    const q = S(lt(4) - 0.1, lt(4) + 0.4, u);
    const A = ["1", "10", "9"], B = ["1", "9", "10"];
    js.forEach((row, r) => row.forEach((c, i) => { at(c, 4.6 + i * 1.15, r === 0 ? 4.4 : 2.2, 0); pop(c, q * S(lt(4) + 1.6 + r * 1.4, lt(4) + 2.0 + r * 1.4, u)); tint(c, r === 0 ? C.red : C.teal);
      label((r === 0 ? A : B)[i], V(4.6 + i * 1.15, r === 0 ? 4.4 : 2.2, 0.4), "num s", q * S(lt(4) + 1.6 + r * 1.4, lt(4) + 2.0 + r * 1.4, u)); }));
    label(".sort() compares text", V(5.75, 5.4, 0), "small red", q * S(lt(4) + 1.6, lt(4) + 2.0, u));
    label(".sort((a, b) => a - b)", V(5.75, 3.2, 0), "small teal", q * S(lt(4) + 3.0, lt(4) + 3.4, u));
    PANEL("[10, 9, 1].sort()                  // [1, 10, 9]\n[10, 9, 1].sort((a, b) => a - b)   // [1, 9, 10]", q, "amber");
    fx("poof", V(6.2, 1.4, 0.3), u, t2 + 0.7, { size: 0.9 });                                         // the too-small cookie is skipped
    keyTag("smallest cookie that works", S(lt(3) + 3.0, lt(3) + 3.8, u) * (1 - S(lt(4) + 3.6, lt(4) + 4.2, u)), "teal");
    keyTag("JS: sort((a, b) => a - b)", S(lt(4) + 4.2, lt(4) + 5.0, u), "amber");
  } };
})();

// 4 · Jump game: track the farthest reachable index
const B4 = (() => {
  const g = new THREE.Group(); const X = (i) => 4.4 + i * 1.2, Y = 3.8;
  const cs = [0, 1, 2, 3, 4].map((i) => { const c = cell(C.blue, 0.95, 0.85, 0.6); at(c, X(i), Y, 0); g.add(c); return c; });
  const reach = glassBox(1, 0.3, 1.0, C.teal, 0.25); g.add(reach);
  const ptr = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.55, 16), glow(C.amber, 1)); ptr.rotation.x = Math.PI; g.add(ptr);
  return { group: g, update(u, lt) {
    RCAM(u);
    const ex2 = u >= lt(3) - 0.2; const A = ex2 ? [3, 2, 1, 0, 4] : [2, 3, 1, 1, 4];
    const T = ex2 ? [0, 1, 2, 3, 4].map((i) => lt(3) + 0.6 + i * 0.9) : [lt(2) + 0.8, lt(2) + 2.0];
    let i = -1; T.forEach((t, q) => { if (u >= t) i = q; });
    let far = 0; for (let q = 0; q <= i; q++) if (q <= far) far = Math.max(far, q + A[q]);
    const stuck = ex2 && i === 4;
    cs.forEach((c, q) => { pop(c, S(0.4 + q * 0.1, 0.9 + q * 0.1, u)); tint(c, stuck && q === 4 ? C.red : i >= 0 && q <= Math.min(far, 4) ? colLerp(C.blue, C.teal, 0.6) : C.blue);
      label(String(A[q]), V(X(q), Y, 0.45), "num s", S(0.4, 0.9, u)); label(String(q), V(X(q), Y - 0.8, 0), "small dim", S(0.6, 1.1, u)); });
    const on = i >= 0 ? 1 : 0; const fx2 = Math.min(far, 4);
    reach.scale.set(X(fx2) - X(0) + 1.0, 1, 1); reach.position.set((X(0) + X(fx2)) / 2, Y - 0.62, 0.0); setOpacity(reach, on); reach.visible = on > 0;
    at(ptr, X(Math.max(0, i)), Y + 1.0 + Math.sin(u * 3) * 0.06, 0); pop(ptr, on);
    label(`i = ${Math.max(0, i)} · farthest = ${far}`, V(X(2), Y + 2.0, 0), "code " + (stuck ? "red" : far >= 4 ? "teal" : "amber"), on);
    label("reachable ✓", V(X(2), Y - 1.7, 0), "tag teal", !ex2 ? S(T[1] + 0.5, T[1] + 1.0, u) : 0);
    label("4 > farthest 3: stuck", V(X(2), Y - 1.7, 0), "tag red", stuck ? S(T[4], T[4] + 0.4, u) : 0);
    label("max jump from here", V(X(0), Y + 1.25, 0), "small", win(lt(0) + 2.6, lt(1) + 2.0, u, 0.3));
    PANEL("farthest = 0\nfor i, step in enumerate(nums):\n    if i > farthest:\n        return False        # stuck\n    farthest = max(farthest, i + step)\nreturn True", S(lt(1) - 0.2, lt(1) + 0.4, u));
    fx("sparkle", V(X(4), Y + 0.5, 0.4), u, lt(2) + 2.4, { size: 1.0 });
    fx("boom", V(X(4), Y, 0.4), u, lt(3) + 4.2, { size: 0.8, pal: "smoke" });
    keyTag("O(n) time · O(1) space", S(lt(4) + 0.4, lt(4) + 1.2, u), "teal");
  } };
})();

// 5 · When greedy fails: coins [1, 3, 4] → 6; fractional knapsack 240 vs 0/1 knapsack 160 (greedy) vs 220 (best)
const B5 = (() => {
  const g = new THREE.Group(); const U = 0.13;                                         // 1 kg = 0.13 units
  const IT = [[10, 60, C.teal], [20, 100, C.violet], [30, 120, C.amber]];
  const items = IT.map(([w, v, c]) => { const b = cell(c, w * U - 0.05, 0.8, 0.8); g.add(b); return b; });
  const bestB = [1, 2].map((j) => { const b = cell(IT[j][2], IT[j][0] * U - 0.05, 0.8, 0.8); g.add(b); return b; });
  const sackA = glassBox(50 * U + 0.1, 1.1, 1.0, C.white, 0.06); g.add(sackA);
  const sackB = glassBox(50 * U + 0.1, 1.1, 1.0, C.white, 0.06); g.add(sackB);
  const coins = [4, 1, 1, 3, 3].map((v, i) => { const s = sph(0.3 + v * 0.05, mat(i < 3 ? C.red : C.teal, { e: i < 3 ? C.red : C.teal, ei: 0.5 })); g.add(s); return s; });
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(5.6, 4.4, 15.5), V(5.6, 3.4, 0)]], 0.4);
    const c0 = 1 - S(lt(1) - 0.3, lt(1) + 0.1, u);
    coins.forEach((s, i) => { at(s, i < 3 ? 3.4 + i * 1.0 : 6.8 + (i - 3) * 1.1, 4.4, 0); pop(s, S(lt(0) + 4.0 + i * 0.4, lt(0) + 4.4 + i * 0.4, u) * c0); });
    [4, 1, 1, 3, 3].forEach((v, i) => label(String(v), V(i < 3 ? 3.4 + i * 1.0 : 6.8 + (i - 3) * 1.1, 4.4, 0.6), "num s", S(lt(0) + 4.0 + i * 0.4, lt(0) + 4.4 + i * 0.4, u) * c0));
    label("largest first: 3 coins", V(4.4, 5.6, 0), "tag red", S(lt(0) + 5.0, lt(0) + 5.6, u) * c0);
    label("best: 2 coins", V(7.35, 5.6, 0), "tag teal", S(lt(0) + 6.2, lt(0) + 6.8, u) * c0);
    // knapsack
    const k0 = S(lt(1) - 0.1, lt(1) + 0.4, u);
    const SX = 3.0, SY = 2.7, home = [V(3.2, 5.3, 0), V(5.4, 5.3, 0), V(8.6, 5.3, 0)];
    const frac = S(lt(2) + 3.0, lt(2) + 3.8, u) * (1 - S(lt(3) - 0.3, lt(3) + 0.1, u));
    const fly = (j) => S(lt(2) + 1.0 + j * 1.0, lt(2) + 1.6 + j * 1.0, u);
    let off = 0;
    IT.forEach(([w, v], j) => {
      const b = items[j]; const ww = j === 2 && u < lt(3) ? lerp(1, 20 / 30, frac) : 1;
      const inSack = j < 2 ? fly(j) : u < lt(3) ? frac : 0;
      const dest = V(SX + (off + w * ww / 2) * U, SY, 0); off += w * (j === 2 ? 20 / 30 : 1);
      b.position.copy(home[j].clone().lerp(dest, inSack)); b.scale.set(ww, 1, 1); pop(b, k0);
      label(`${v} / ${w} kg`, home[j].clone().add(V(0, 0.75, 0)), "small", k0 * S(lt(1) + 0.4 + j * 0.5, lt(1) + 0.9 + j * 0.5, u));
      label(`${v / w}/kg`, home[j].clone().add(V(0, 1.25, 0)), "small amber", S(lt(2) + 0.2, lt(2) + 0.8, u));
    });
    at(sackA, SX + 25 * U, SY, 0); setOpacity(sackA, k0); label("capacity 50", V(SX + 25 * U, SY - 0.95, 0), "small", k0);
    label("fractional: 60 + 100 + ⅔ × 120 = 240 ✓", V(SX + 25 * U + 0.2, SY + 1.0, 0), "tag teal", S(lt(2) + 3.8, lt(2) + 4.4, u) * (1 - S(lt(3) - 0.3, lt(3), u)));
    label("whole items, same rule: 160, 20 kg wasted", V(SX + 25 * U + 0.2, SY + 1.0, 0), "tag red", S(lt(3) + 0.6, lt(3) + 1.2, u));
    const bb = S(lt(3) + 2.6, lt(3) + 3.2, u);
    at(sackB, SX + 25 * U, 0.9, 0); setOpacity(sackB, bb);
    bestB.forEach((b, q) => { const w = IT[q + 1][0]; at(b, SX + ((q === 0 ? 0 : 20) + w / 2) * U, 0.9, 0); pop(b, bb); });
    label("best: 100 + 120 = 220 → DP", V(SX + 25 * U + 4.4, 0.9, 0), "tag teal", S(lt(3) + 3.0, lt(3) + 3.6, u));
    keyTag("no safe choice → DP", S(lt(3) + 4.0, lt(3) + 4.8, u), "amber");
  } };
})();

lessonRun({
  course: "DSA", n: 20, title: "Greedy", color: C.teal,
  takeaway: "Take the best local choice only when you can prove it; one counterexample sends you to DP.",
  beats: [
    { t: "Earliest end first", scene: FILM[20] },
    { t: "Prove it", scene: B2 },
    { t: "Assign cookies", scene: B3 },
    { t: "The jump game", scene: B4 },
    { t: "When greedy fails", scene: B5 },
  ],
});
