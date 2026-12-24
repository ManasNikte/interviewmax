// Lesson video dsa-08 · Cyclic sort. Beat 1 reuses the film's cyclic-sort scene; beats 2-4 cover the rest of what the
// quiz, exercises, assignment and the code problem test. Every frame is a pure function of (u, lt).
import { THREE, C, S, V, lerp, clamp, win, glassBox, setOpacity, pop, at, tint, colLerp, cell, label, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, pointer, seq } from "../../kits/dsa/kit.js";

const DIM = 0x24384c, SP = 1.9;
// home slots + value cubes. vals[id] is cube id's value; a state is the list of cube ids per slot.
function makeRow(g, vals) {
  const n = vals.length, x0 = -(n - 1) * SP / 2;
  const homes = vals.map((_, j) => { const h = glassBox(1.4, 0.2, 1.4, C.glass, 0.1); at(h, x0 + j * SP, 0.05, 0); g.add(h); return h; });
  const cubes = vals.map(() => { const c = cell(C.blue, 1, 1, 1); g.add(c); return c; });
  const X = (j) => x0 + j * SP;
  // place cubes for a move from state A to state B with progress k (moving cubes arc over)
  const place = (A, B, k) => cubes.forEach((c, id) => {
    const a = A.indexOf(id), b = B.indexOf(id), mv = a !== b;
    c.position.set(lerp(X(a), X(b), k), 0.65 + (mv ? Math.sin(k * Math.PI) * 1.5 : 0), mv ? Math.sin(k * Math.PI) * (a < b ? 1 : -1) : 0);
  });
  return { homes, cubes, X, place, n };
}
const homeOk = (v, slot) => v === slot + 1;

// 2 · Swap, then advance: [3, 1, 2]
const B2 = (() => {
  const g = new THREE.Group(); const vals = [3, 1, 2]; const R = makeRow(g, vals);
  const ip = pointer(C.amber); g.add(ip);
  const ST = [[0, 1, 2], [2, 1, 0], [1, 2, 0]];
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 6, 12), V(0, 0.8, 0)]], 0.5);
    const T = [0, lt(1) + 1.6, lt(1) + 5.0]; const { i, k, prev } = seq(u, T, 0.9);
    R.place(ST[prev], ST[i], k);
    const on = S(lt(1) - 0.4, lt(1) + 0.3, u);
    R.cubes.forEach((c, id) => { pop(c, on); const slot = ST[i].indexOf(id); tint(c, colLerp(C.blue, C.teal, homeOk(vals[id], slot) ? S(T[i] + 0.8, T[i] + 1.2, u) : 0)); });
    R.homes.forEach((h) => setOpacity(h, on));
    vals.forEach((v, id) => label(String(v), R.cubes[id].position.clone().add(V(0, 0, 0.52)), "num", on));
    vals.forEach((_, j) => label(`index ${j}`, V(R.X(j), 0, 1.3), "small dim", on));
    // i stays at 0 through both swaps, then advances 1, 2
    const adv = clamp((u - (lt(2) + 0.8)) / 0.8, 0, 2);
    const ix = lerp(R.X(0), R.X(2), adv / 2);
    at(ip, ix, 2.3 + Math.sin(u * 3) * 0.07, 0); pop(ip, on);
    label("i", V(ix, 3.1, 0), "amber", on);
    label("3 → index 2", V(0, 3.9, 0), "code amber", win(lt(1) + 1.2, T[2] - 0.2, u, 0.3));
    label("2 → index 1", V(0, 3.9, 0), "code amber", win(T[2] - 0.1, lt(2) + 0.2, u, 0.3));
    label("index 0 holds 1 → advance", V(0, 3.9, 0), "code teal", win(lt(2) + 0.3, lt(3), u, 0.3));
    label("2 swaps ≤ n · each value placed once", V(0, 3.9, 0), "tag teal", S(lt(3) + 0.4, lt(3) + 1.0, u));
    keyTag("Swap until home, then i++", S(lt(2) + 2.0, lt(2) + 2.8, u), "teal");
  } };
})();

// 3 · The duplicate guard: [1, 3, 3]
const B3 = (() => {
  const g = new THREE.Group(); const vals = [1, 3, 3]; const R = makeRow(g, vals);
  const ip = pointer(C.amber); g.add(ip);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 6, 12), V(0, 0.8, 0)]], 0.5);
    const on = S(lt(0) + 1.4, lt(0) + 2.0, u);
    // the futile swap: cube 1 and cube 2 trade places again and again (they look identical)
    const spin = win(lt(1) + 3.4, lt(2) + 0.3, u, 0.3), ph = ((u - lt(1) - 3.4) * 1.2) % 1;
    const k = spin > 0 ? Math.max(0, ph) : 0;
    R.place([0, 1, 2], [0, 2, 1], k * (spin > 0.5 ? 1 : 0));
    R.cubes.forEach((c, id) => { pop(c, on); });
    R.homes.forEach((h) => setOpacity(h, on));
    const scan = S(lt(3) + 0.4, lt(3) + 1.0, u);
    R.cubes.forEach((c, id) => tint(c, colLerp(C.blue, id === 0 || id === 2 ? C.teal : C.red, id === 1 ? Math.max(spin, scan) : scan)));
    vals.forEach((v, id) => label(String(v), R.cubes[id].position.clone().add(V(0, 0, 0.52)), "num", on));
    vals.forEach((_, j) => label(`index ${j}`, V(R.X(j), 0, 1.3), "small dim", on));
    const adv = S(lt(2) + 2.4, lt(2) + 3.0, u);
    const ix = lerp(R.X(1), R.X(2), adv);
    at(ip, ix, 2.3, 0); pop(ip, S(lt(1), lt(1) + 0.5, u) * (1 - scan));
    label("i", V(ix, 3.1, 0), "amber", S(lt(1), lt(1) + 0.5, u) * (1 - scan));
    label("home of 3 already holds 3", V(0, 3.9, 0), "code amber", win(lt(1) + 1.6, lt(1) + 3.6, u, 0.3));
    label("swap 3 ↔ 3 … forever", V(0, 3.9, 0), "tag red", win(lt(1) + 3.6, lt(2) + 0.3, u, 0.3));
    fx("fire", V(R.X(1.5), 2.0, 0.3), u, lt(1) + 3.6, { until: lt(2) + 0.3, w: 1.0, size: 0.9 });   // an infinite loop
    label("swap only if nums[i] != nums[home]", V(0, 3.9, 0), "code teal", win(lt(2) + 0.4, lt(3), u, 0.3));
    label("index 1 holds 3, not 2", V(R.X(1), -0.9, 1.6), "tag red", scan);
    label("missing 2 · duplicate 3", V(0, 3.9, 0), "tag teal", S(lt(3) + 2.2, lt(3) + 2.8, u));
    keyTag("Guard: nums[i] != nums[home]", S(lt(2) + 1.6, lt(2) + 2.4, u), "amber");
  } };
})();

// 4 · First missing positive: [2, −5, 7, 1] → place 1..n, ignore the rest → answer 3
const B4 = (() => {
  const g = new THREE.Group(); const vals = [2, -5, 7, 1]; const R = makeRow(g, vals);
  const ip = pointer(C.amber); g.add(ip);
  const ST = [[0, 1, 2, 3], [1, 0, 2, 3], [3, 0, 2, 1]];
  const inRange = (v) => v >= 1 && v <= 4;
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 6.5, 13.5), V(0, 0.8, 0)]], 0.5);
    const on = S(lt(0) + 1.4, lt(0) + 2.0, u);
    const T = [0, lt(1) + 0.6, lt(1) + 5.0]; const { i, k, prev } = seq(u, T, 0.9);
    R.place(ST[prev], ST[i], k);
    const ign = S(lt(1) + 2.6, lt(1) + 3.2, u);
    R.cubes.forEach((c, id) => { pop(c, on); const slot = ST[i].indexOf(id); tint(c, !inRange(vals[id]) ? colLerp(C.blue, DIM, ign) : colLerp(C.blue, C.teal, homeOk(vals[id], slot) ? S(T[i] + 0.8, T[i] + 1.2, u) : 0)); });
    R.homes.forEach((h) => setOpacity(h, on));
    vals.forEach((v, id) => label(String(v), R.cubes[id].position.clone().add(V(0, 0, 0.52)), "num", on));
    vals.forEach((_, j) => label(`wants ${j + 1}`, V(R.X(j), 0, 1.3), "small dim", on));
    label("out of 1..4 → ignore", V(0, 3.9, 0), "tag", ign * (1 - S(lt(2) - 0.3, lt(2), u)));
    // the scan: 0 ✓, 1 ✓, 2 ✗ → 3
    const sx = clamp((u - (lt(2) + 0.4)) / 0.9, 0, 2), sOn = S(lt(2) + 0.2, lt(2) + 0.6, u);
    at(ip, lerp(R.X(0), R.X(2), sx / 2), 2.3, 0); pop(ip, sOn);
    const hit = S(lt(2) + 2.3, lt(2) + 2.8, u);
    label("index 2 holds 7, not 3 → answer 3", V(0, 3.9, 0), "tag teal", hit * (1 - S(lt(3) - 0.2, lt(3) + 0.3, u)));
    fx("sparkle", V(R.X(2), 1.6, 0), u, lt(2) + 2.3, { size: 1.0 });   // the first missing positive
    label("O(1) space, rewrites input · seen[]: O(n) · sort: O(n log n)", V(0, 3.5, 0), "code violet", S(lt(3) + 0.6, lt(3) + 1.2, u));
    keyTag("Ignore values outside 1..n", S(lt(1) + 3.4, lt(1) + 4.2, u), "violet");
  } };
})();

lessonRun({
  course: "DSA", n: 8, title: "Cyclic sort", color: C.teal,
  takeaway: "Swap each value home to v − 1, guard duplicates, then scan for the empty seats.",
  beats: [
    { t: "Every number's home", scene: FILM[8] },
    { t: "Swap, then advance", scene: B2 },
    { t: "The duplicate guard", scene: B3 },
    { t: "First missing positive", scene: B4 },
  ],
});
