// Lesson video dsa-05 · Hashing. Beat 1 reuses the film's Two Sum scene; beats 2-5 cover the rest of what the quiz,
// exercises, assignment and the code problem test. Every frame is a pure function of (u, lt).
import { THREE, C, S, V, lerp, clamp, win, glassBox, box, mat, setOpacity, pop, at, tint, colLerp, cell, label, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, makeArray } from "../../kits/dsa/kit.js";

// 2 · Check before insert: [3, 2, 4], target 6
const B2 = (() => {
  const g = new THREE.Group(); const a = [3, 2, 4];
  const A = makeArray(a, { sp: 1.6 }); A.g.position.set(-3.6, 0, 0); g.add(A.g);
  const slots = [0, 1, 2].map((j) => { const s = glassBox(2.2, 0.5, 1.2, C.violet, 0.06); at(s, 3.2, 0.25, -1.6 + j * 1.5); g.add(s); return s; });
  const ent = [0, 1, 2].map(() => { const c = cell(C.violet, 1.9, 0.4, 0.9, 0.5); g.add(c); return c; });
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 8.5, 12), V(0, 0.4, 0.2)]], 0.5);
    const on = S(lt(1) - 0.2, lt(1) + 0.5, u);
    A.cells.forEach((c) => pop(c, on)); a.forEach((v, j) => label(String(v), A.pos(j).add(V(0, 0, 0.52)), "num", on));
    a.forEach((v, j) => label(`i ${j}`, A.pos(j).add(V(0, -0.85, 0.6)), "small dim", on));
    slots.forEach((s) => setOpacity(s, on)); label("map: value → index", V(3.2, 0.6, -3.2), "tag violet", on);
    label("target 6", V(-7.0, 0.6, 0), "tag", on);
    // wrong way (line 2): insert 3, then look up 3 → itself
    const w1 = S(lt(1) + 2.4, lt(1) + 2.9, u), w2 = S(lt(1) + 4.4, lt(1) + 4.9, u), wOut = S(lt(2) - 0.4, lt(2) + 0.1, u);
    // right way (lines 3-4): step at 3 (store), at 2 (store), at 4 (found)
    const r0 = lt(2) + 1.0, r1 = lt(2) + 3.6, r2 = lt(3) + 0.3, rf = S(r2 + 1.4, r2 + 1.9, u);
    const stored = [Math.max(w1 * (1 - wOut), S(r0 + 1.6, r0 + 2.0, u)), S(r1 + 1.6, r1 + 2.0, u), 0];
    ent.forEach((c, j) => { at(c, 3.2, 0.25, -1.6 + j * 1.5); pop(c, stored[j]); });
    label("3 → 0", V(3.2, 0.5, -1.6 + 0.5), "num s", stored[0]); label("2 → 1", V(3.2, 0.5, -0.1 + 0.5), "num s", stored[1]);
    // the lookups
    label("insert 3 first", A.pos(0).add(V(0, 2.4, 0)), "code amber", win(lt(1) + 2.2, lt(1) + 4.4, u, 0.3) * (1 - wOut));
    label("need 3 → finds itself: [0, 0] ✗", A.pos(0).add(V(1.2, 2.4, 0)), "code red", w2 * (1 - wOut));
    fx("boom", A.pos(0).add(V(0, 0.8, 0)), u, lt(1) + 4.6, { size: 0.9, pal: "smoke" });   // an element paired with itself
    const steps = [[r0, 0, "need 3: map empty → store"], [r1, 1, "need 4: no → store"], [r2, 2, "need 2: at index 1 ✓"]];
    steps.forEach(([t, j, s], q) => label(s, A.pos(j).add(V(0, 2.4, 0)), "code " + (q === 2 ? "teal" : "dim"), win(t, q === 2 ? lt(4) + 4 : t + 2.6, u, 0.3)));
    A.cells.forEach((c, j) => tint(c, colLerp(C.blue, C.teal, j >= 1 ? rf : 0)));
    tint(ent[1], colLerp(C.violet, C.teal, rf));
    fx("zap", A.pos(2).add(V(0, 0.6, 0)), u, r2 + 0.6, { to: V(3.2, 0.9, -0.1), pal: "teal" });   // the O(1) lookup hits
    label("answer [1, 2]", V(-3.6, -1.4, 1.2), "tag teal", rf);
    label("O(n) time · O(n) space   vs   O(n²) double loop", V(0, 0.4, 3.4), "tag", S(lt(4) + 1.8, lt(4) + 2.4, u));
    keyTag("Look up before you insert", S(lt(2) + 2.0, lt(2) + 2.8, u), "teal");
  } };
})();

// 3 · Counting: first unique letter in "swiss"; anagrams; majority
const B3 = (() => {
  const g = new THREE.Group(); const w = "swiss".split("");
  const A = makeArray(w, { sp: 1.4, color: C.violet }); A.g.position.set(-3.4, 0, 0); g.add(A.g);
  const KEYS = ["s", "w", "i"]; const CNT = [3, 1, 1];
  const towers = KEYS.map((k, j) => { const t = box(1, 1, 1, mat(C.violet, { e: C.violet, ei: 0.4 }), 0.05); g.add(t); return t; });
  const L1 = makeArray("listen".split(""), { sp: 1.05, w: 0.9, h: 0.9, color: C.blue }); L1.g.position.set(-2.8, 0, -2.2); g.add(L1.g);
  const L2 = makeArray("silent".split(""), { sp: 1.05, w: 0.9, h: 0.9, color: C.blue }); L2.g.position.set(-2.8, 0, 1.6); g.add(L2.g);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 7, 13), V(0, 0.8, 0)]], 0.5);
    const sw = 1 - S(lt(3) - 0.4, lt(3) + 0.2, u), on = S(lt(1) - 0.2, lt(1) + 0.5, u) * sw;
    A.cells.forEach((c) => pop(c, on)); w.forEach((v, j) => label(v, A.pos(j).add(V(0, 0, 0.52)), "num", on));
    w.forEach((v, j) => label(String(j), A.pos(j).add(V(0, -0.85, 0.6)), "small dim", on));
    // first pass: each letter adds to its tower
    const t0 = lt(1) + 1.6, d = 0.55; const seen = w.map((ch, j) => S(t0 + j * d, t0 + j * d + 0.3, u));
    towers.forEach((t, j) => { const h = Math.max(0.05, w.reduce((acc, ch, q) => acc + (ch === KEYS[j] ? seen[q] : 0), 0)) * 0.7; t.scale.set(1, h, 1); at(t, 2.4 + j * 1.6, h / 2, 0); pop(t, on); t.scale.y = h; });
    KEYS.forEach((k, j) => label(k, V(2.4 + j * 1.6, -0.6, 0.7), "num s", on));
    KEYS.forEach((k, j) => label(String(CNT[j]), V(2.4 + j * 1.6, CNT[j] * 0.7 + 0.45, 0), "small", on * S(t0 + 5 * d, t0 + 5 * d + 0.4, u)));
    // second pass: scan for count 1, stop at w (index 1)
    const s0 = lt(2) + 0.6, sx = clamp((u - s0) / 1.2, 0, 1);
    const hit = S(s0 + 1.2, s0 + 1.6, u);
    A.cells.forEach((c, j) => tint(c, colLerp(C.violet, j === 0 ? C.red : C.teal, j === 0 ? S(s0, s0 + 0.4, u) : j === 1 ? hit : 0)));
    label("s: 3 ✗", A.pos(0).add(V(0, 1.6, 0)), "small red", on * S(s0, s0 + 0.4, u));
    label("w: 1 → first unique, index 1", A.pos(1).add(V(0.6, 1.6, 0)), "tag teal", on * hit);
    fx("sparkle", A.pos(1).add(V(0, 0.8, 0)), u, s0 + 1.2, { size: 0.9 });   // the first count-1 letter is found
    // anagrams: equal counts
    const an = S(lt(3) + 0.1, lt(3) + 0.7, u);
    [L1, L2].forEach((L) => { L.cells.forEach((c) => pop(c, an)); L.vals.forEach((v, j) => label(v, L.pos(j).add(V(0, 0, 0.47)), "num s", an)); });
    label("counts: e1 i1 l1 n1 s1 t1", V(4.4, 0.5, -2.2), "code", an * S(lt(3) + 1.0, lt(3) + 1.6, u));
    label("counts: e1 i1 l1 n1 s1 t1", V(4.4, 0.5, 1.6), "code", an * S(lt(3) + 1.6, lt(3) + 2.2, u));
    label("same counts → anagrams ✓", V(4.4, 0.5, -0.3), "tag teal", an * S(lt(3) + 2.6, lt(3) + 3.2, u));
    label("majority: count > n / 2", V(4.4, 0.5, 3.4), "tag violet", S(lt(3) + 4.6, lt(3) + 5.2, u));
    keyTag("One pass to count", S(lt(1) + 3.0, lt(1) + 3.8, u), "violet");
  } };
})();

// 4 · Grouping by a canonical key: letter-count tuples
const B4 = (() => {
  const g = new THREE.Group(); const W = ["eat", "tea", "ate", "tan", "nat", "bat"], GRP = [0, 0, 0, 1, 1, 2];
  const KEY = ["a1 e1 t1", "a1 n1 t1", "a1 b1 t1"];
  const bins = KEY.map((k, j) => { const b = glassBox(3.0, 1.4, 2.0, C.violet, 0.06); at(b, (j - 1) * 4.0, 0.7, -1.2); g.add(b); return b; });
  const chips = W.map(() => { const c = cell(C.blue, 1.4, 0.5, 0.52, 0.45); g.add(c); return c; });
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 8.5, 12.5), V(0, 0.4, 0.6)]], 0.5);
    const on = S(lt(1) - 0.2, lt(1) + 0.5, u), binOn = S(lt(1) + 3.0, lt(1) + 3.6, u);
    bins.forEach((b) => setOpacity(b, binOn));
    KEY.forEach((k, j) => label(`key: ${k}`, V((j - 1) * 4.0, 0.6, -2.8), "code violet", binOn));
    const slotIn = (j) => W.slice(0, j).filter((x, q) => GRP[q] === GRP[j]).length;
    W.forEach((wd, j) => {
      const t = lt(2) + 0.2 + j * 0.75 + (j >= 3 ? 0.8 : 0) + (j >= 5 ? 0.8 : 0), k = S(t, t + 0.7, u);
      const from = V((j - 2.5) * 2.0, 0.25, 2.6), to = V((GRP[j] - 1) * 4.0, 0.25, -1.8 + slotIn(j) * 0.62);
      const p = from.clone().lerp(to, k); p.y += Math.sin(k * Math.PI) * 1.4;
      chips[j].position.copy(p); pop(chips[j], on); tint(chips[j], colLerp(C.blue, [C.teal, C.amber, C.violet][GRP[j]], k));
      label(wd, p.clone().add(V(0, 0, 0.42)), "num s", on);
    });
    label("26 slots of letter counts", V(0, 3.4, -1.2), "tag", S(lt(1) + 3.4, lt(1) + 4.0, u) * (1 - S(lt(3) - 0.3, lt(3), u)));
    label("count key: O(k) · sorted letters: O(k log k)", V(0, 3.4, -1.2), "tag teal", S(lt(3) + 0.3, lt(3) + 0.9, u));
    label("ad → 1 + 4 = 5   bc → 2 + 3 = 5   ✗ collide", V(0, 2.9, -1.2), "code red", S(lt(3) + 5.2, lt(3) + 5.8, u));
    keyTag("Canonical key → one bucket", S(lt(2) + 4.5, lt(2) + 5.3, u), "violet");
  } };
})();

// 5 · Costs: O(n) space, collisions turn a bucket into an O(n) chain, keys, Map vs {}, and when two pointers wins
const B5 = (() => {
  const g = new THREE.Group(); const NB = 6;
  const buckets = Array.from({ length: NB }, (_, j) => { const b = glassBox(1.2, 0.3, 1.2, C.violet, 0.1); at(b, (j - 2.5) * 1.6, 0.15, 0); g.add(b); return b; });
  const GOOD = [0, 3, 1, 5, 2, 4, 0, 3];   // a good hash spreads 8 keys
  const keys = GOOD.map(() => { const c = cell(C.blue, 0.9, 0.42, 0.9, 0.45); g.add(c); return c; });
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0, 7.5, 12.5), V(0, 1.2, 0)]], 0.5);
    const on = S(lt(0) + 0.3, lt(0) + 0.9, u);
    buckets.forEach((b) => setOpacity(b, on));
    const bad = S(lt(1) + 2.6, lt(1) + 3.8, u);
    keys.forEach((c, j) => {
      const gb = GOOD[j], hg = GOOD.slice(0, j).filter((x) => x === gb).length;
      const good = V((gb - 2.5) * 1.6, 0.5 + hg * 0.5, 0), worst = V((2 - 2.5) * 1.6, 0.5 + j * 0.5, 0);
      c.position.copy(good.lerp(worst, bad)); pop(c, S(lt(0) + 0.6 + j * 0.15, lt(0) + 1.0 + j * 0.15, u));
      tint(c, colLerp(C.blue, C.red, bad));
    });
    label("n keys → O(n) space", V(0, 3.6, 0), "tag violet", S(lt(0) + 1.6, lt(0) + 2.2, u) * (1 - S(lt(1) + 1.5, lt(1) + 2.0, u)));
    label("all collide → one chain → O(n) lookup", V(3.2, 3.2, 0), "tag red", S(lt(1) + 4.2, lt(1) + 4.8, u));
    fx("fire", V((2 - 2.5) * 1.6, 2.4, 0.3), u, lt(1) + 3.8, { until: lt(2) + 0.5, w: 0.8, size: 0.9 });   // one hot bucket
    label("keys: hashable, immutable", V(4.6, 2.2, 0.6), "tag", S(lt(2) + 0.3, lt(2) + 0.9, u));
    label("JS: new Map()  not  {}  (\"__proto__\")", V(4.6, 1.3, 0.6), "code amber", S(lt(2) + 2.6, lt(2) + 3.2, u));
    label("sorted + O(1) space → two pointers", V(4.6, 0.4, 0.6), "code teal", S(lt(3) + 0.6, lt(3) + 1.2, u));
    keyTag("O(1) average, O(n) worst", S(lt(1) + 5.0, lt(1) + 5.8, u), "amber");
  } };
})();

lessonRun({
  course: "DSA", n: 5, title: "Hashing", color: C.teal,
  takeaway: "Ask the map for target − x before inserting x. O(1) on average, O(n) space.",
  beats: [
    { t: "Complement lookup", scene: FILM[5] },
    { t: "Check before insert", scene: B2 },
    { t: "Counting", scene: B3 },
    { t: "Grouping by a key", scene: B4 },
    { t: "What hashing costs", scene: B5 },
  ],
});
