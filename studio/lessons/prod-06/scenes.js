// Lesson video prod-06 · State management on the front end. Beat 1 reuses the film's front-end-state scene; beats 2-4 cover
// a pure reducer with derived `visible` (the code problem), derived vs stored values, and where each kind of state lives.
import { THREE, C, S, win, V, clamp, glow, box, at, glassBox, setOpacity, pop, tint, colLerp, cell, server, packet, pad, label,
  screenLabel, keyTag, camKeys, fx, rod, arrow, dbCyl } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, fly, orb, laptop } from "../../kits/prod/kit.js";

const CAM = (u, x = 5.2, y = 1.7) => camKeys(u, [[0, V(x, y + 4.7, 15.5), V(x, y, 0)]], 0.35);
const panel = (text, a, cls = "") => screenLabel(text, 110, 290, "panel " + cls, a);

// 2 · A pure reducer: (state, action) → new state; add, add, toggle, setFilter → visible [2]; ignored actions; no mutation
const B2 = (() => {
  const g = new THREE.Group();
  const red = glassBox(1.6, 1.6, 1.4, C.violet, 0.14); at(red, 4.8, 1.6, 0); g.add(red);
  const acts = Array.from({ length: 7 }, () => { const p = packet(C.amber, 0.34); g.add(p); return p; });
  const rows = [0, 1].map(() => { const c = cell(C.blue, 2.6, 0.55, 0.4, 0.35); g.add(c); return c; });
  const sA = cell(C.blue, 1.6, 1.0, 0.5, 0.3), sB = cell(C.teal, 1.6, 1.0, 0.5, 0.3); g.add(sA, sB);
  return { group: g, update(u, lt) {
    CAM(u, 5.4);
    const A = 1 - S(lt(4) - 0.3, lt(4) + 0.2, u);
    setOpacity(red, S(0.6, 1.2, u) * A);
    // [label, line, offset, effect]
    const AC = [["add \"write tests\"", 1, 0.8], ["add \"ship\"", 1, 2.4], ["toggle 1", 2, 0.3], ["setFilter \"active\"", 2, 2.0], ["add \"   \"", 3, 0.6], ["setFilter \"urgent\"", 3, 1.9], ["type \"explode\"", 3, 3.2]];
    const at_ = AC.map(([, ln, off]) => lt(ln) + off);
    AC.forEach(([t], i) => { fly(acts[i], [V(0.8, 1.6, 0.4), V(4.8, 1.6, 0.4)], (u - at_[i]) / 1.0); if (acts[i].visible) label(t, acts[i].position.clone().add(V(0, 0.55, 0)), "code amber", A); });
    const done = (i) => u > at_[i] + 1.0;
    rows.forEach((c, i) => { at(c, 8.8, 2.4 - i * 0.75, 0); pop(c, S(at_[i] + 1.0, at_[i] + 1.3, u) * A); });
    const t1 = done(2), vis = done(3);
    tint(rows[0], t1 ? (vis ? C.dim : C.teal) : C.blue, 0.35); tint(rows[1], vis ? C.amber : C.blue, 0.35);
    label(`1  write tests  ${t1 ? "☑" : "☐"}`, V(8.8, 2.4, 0.3), "num s", S(at_[0] + 1.1, at_[0] + 1.4, u) * A);
    label("2  ship  ☐", V(8.8, 1.65, 0.3), "num s", S(at_[1] + 1.1, at_[1] + 1.4, u) * A);
    label(`filter: ${vis ? "active" : "all"} · nextId: ${done(1) ? 3 : done(0) ? 2 : 1}`, V(8.8, 3.3, 0), "code", S(lt(1), lt(1) + 0.5, u) * A);
    label("visible = [2]  (derived)", V(8.8, 0.7, 0.3), "tag teal", S(at_[3] + 1.2, at_[3] + 1.6, u) * A);
    label("reducer(state, action)", V(4.8, 3.0, 0), "tag violet", S(0.8, 1.4, u) * A);
    fx("sparkle", V(8.8, 1.65, 0.3), u, at_[3] + 1.0, { pal: "teal", size: 0.9 });
    [4, 5, 6].forEach((i) => label("ignored → same state", V(4.8, 0.3, 0.8), "small amber", win(at_[i] + 1.0, at_[i] + 1.9, u, 0.2) * A));
    label("text.trim() → empty", V(2.4, 3.0, 0.4), "small", win(at_[4] + 0.2, at_[4] + 1.6, u, 0.2) * A);
    // line 4: a new object vs mutation
    const m0 = lt(4) + 0.3, mA = S(m0 - 0.4, m0 + 0.2, u);
    at(sA, 3.4, 1.6, 0); const nx = S(m0 + 0.6, m0 + 1.4, u); at(sB, 3.4 + 3.2 * nx, 1.6, 0);
    pop(sA, mA); pop(sB, mA * S(m0 + 0.5, m0 + 0.7, u)); setOpacity(sA, mA); setOpacity(sB, mA * (1 - S(m0 + 3.6, m0 + 4.0, u)));
    label("prev", V(3.4, 1.6, 0.4), "num s", mA); label("next", V(3.4 + 3.2 * nx, 1.6, 0.4), "num s teal", mA * S(m0 + 0.6, m0 + 1.0, u) * (1 - S(m0 + 3.6, m0 + 4.0, u)));
    label("{ ...state, todos: [...] }  → prev !== next → re-render ✓", V(5.0, 3.2, 0), "code teal", S(m0 + 1.2, m0 + 1.7, u) * (1 - S(m0 + 3.6, m0 + 4.0, u)));
    label("state.todos.push(t)  → prev === next → missed ✗, undo lost", V(5.0, 3.2, 0), "code red", S(m0 + 4.0, m0 + 4.5, u));
    tint(sA, colLerp(C.blue, C.red, S(m0 + 4.2, m0 + 4.6, u)), 0.35);
    fx("boom", V(3.4, 1.6, 0.4), u, m0 + 4.4, { pal: "fire", size: 0.9 });
    keyTag("Pure reducer · new objects", S(lt(4) + 2.4, lt(4) + 3.2, u), "violet");
  } };
})();

// 3 · Derived, not stored: a hand-kept total drifts ($35 vs $47); compute it; props copied into state go stale
const B3 = (() => {
  const g = new THREE.Group();
  const PR = [12, 15, 20];
  const items = PR.map((p, i) => { const c = cell(C.violet, 0.9, 0.9, 0.6, 0.45); at(c, 2.4 + i * 1.2, 2.6, 0); g.add(c); return c; });
  const total = cell(C.amber, 1.6, 0.8, 0.6, 0.45); at(total, 8.6, 2.6, 0); g.add(total);
  const H = ["addItem", "removeItem", "applyCoupon"];
  const hs = H.map((_, i) => { const c = cell(C.blue, 2.0, 0.5, 0.4, 0.35); at(c, 5.4, 0.4 - i * 0.0 + i * -0.0, 0); g.add(c); return c; });
  const ar = H.map(() => { const a = arrow(C.grey, 0.035, 0.6); g.add(a); return a; });
  const par = cell(C.blue, 1.8, 0.8, 0.6, 0.4), kid = cell(C.teal, 1.8, 0.8, 0.6, 0.4); g.add(par, kid);
  const prop = packet(C.amber, 0.3); g.add(prop);
  return { group: g, update(u, lt) {
    CAM(u, 5.6);
    const A = 1 - S(lt(3) - 0.3, lt(3) + 0.2, u);
    items.forEach((c, i) => { pop(c, S(0.6 + i * 0.2, 1.0 + i * 0.2, u) * (A > 0.01 ? 1 : 0)); setOpacity(c, A); label(`$${PR[i]}`, c.position.clone().add(V(0, 0, 0.4)), "num s", S(0.8 + i * 0.2, 1.2 + i * 0.2, u) * A); });
    const gone = S(lt(2) + 0.6, lt(2) + 1.0, u);
    pop(total, S(1.4, 1.8, u) * (1 - gone)); tint(total, colLerp(C.amber, C.red, S(lt(1) + 1.6, lt(1) + 2.0, u)), 0.45);
    label(u > lt(1) + 1.6 ? "total: $35 ✗" : "total: $35", V(8.6, 2.6, 0.4), "num s " + (u > lt(1) + 1.6 ? "red" : ""), S(1.6, 2.0, u) * (1 - gone) * A);
    label("stored total", V(8.6, 3.5, 0), "small amber", S(1.6, 2.0, u) * (1 - gone) * A);
    hs.forEach((c, i) => { at(c, 3.2 + i * 2.6, 0.5, 0.4); pop(c, S(lt(0) + 2.6 + i * 0.4, lt(0) + 3.0 + i * 0.4, u) * (1 - gone)); setOpacity(c, A);
      ar[i].userData.set(V(3.2 + i * 2.6, 0.9, 0.4), V(8.3, 2.2, 0.2)); setOpacity(ar[i], S(lt(0) + 3.0 + i * 0.4, lt(0) + 3.4 + i * 0.4, u) * (1 - gone) * A);
      tint(ar[i], i === 2 ? colLerp(C.grey, C.red, S(lt(1) + 0.4, lt(1) + 0.8, u)) : C.grey, 0.6);
      label(H[i], V(3.2 + i * 2.6, 0.5, 0.7), "num s", S(lt(0) + 2.8 + i * 0.4, lt(0) + 3.2 + i * 0.4, u) * (1 - gone) * A); });
    label("forgot to update total ✗", V(8.4, 1.0, 0.6), "tag red", S(lt(1) + 0.6, lt(1) + 1.0, u) * (1 - gone) * A);
    label("items: 12 + 15 + 20 = $47", V(3.6, 3.7, 0), "tag teal", S(lt(1) + 2.6, lt(1) + 3.0, u) * A);
    fx("poof", V(8.6, 2.6, 0.3), u, lt(2) + 0.6, { size: 1.1 });
    label("total = items.reduce((s, i) => s + i.price, 0) → $47", V(5.6, 1.2, 0.6), "code teal", S(lt(2) + 1.2, lt(2) + 1.7, u) * A);
    label("expensive? memoize (useMemo / selector)", V(5.6, 0.3, 0.6), "small", S(lt(2) + 3.6, lt(2) + 4.1, u) * A);
    fx("sparkle", V(5.6, 1.6, 0.6), u, lt(2) + 1.4, { pal: "teal", size: 1.0 });
    // props (line 3): parent passes name; the child copied it into state, so a rename never reaches it
    const p0 = lt(3) + 0.2, pA = S(p0, p0 + 0.5, u);
    at(par, 3.2, 1.8, 0); at(kid, 8.0, 1.8, 0); pop(par, pA); pop(kid, pA);
    fly(prop, [V(4.2, 1.8, 0.3), V(7.0, 1.8, 0.3)], (u - p0 - 0.8) / 1.0);
    const ren = S(p0 + 2.6, p0 + 3.0, u);
    label(ren > 0.5 ? "parent: name = \"Ada L.\"" : "parent: name = \"Ada\"", V(3.2, 2.7, 0.3), "code", pA);
    label("child: useState(props.name) → \"Ada\"", V(8.0, 2.7, 0.3), "code " + (ren > 0.5 ? "red" : ""), S(p0 + 1.8, p0 + 2.2, u));
    label("two owners of one fact: stale ✗", V(5.6, 0.6, 0.6), "tag red", S(p0 + 3.2, p0 + 3.6, u));
    tint(kid, colLerp(C.teal, C.red, ren), 0.4);
    keyTag("Compute it, don't store it", S(lt(2) + 2.4, lt(2) + 3.2, u), "teal");
  } };
})();

// 4 · Where state lives: server data in a query cache (dedupe, stale, invalidate), UI state local, shareable state in the URL
const B4 = (() => {
  const g = new THREE.Group();
  const api = server(C.glass, 1.1, 1.8, 1.1); at(api, 9.8, 0, 0); g.add(api); g.add(at(pad(1.8, 1.8), 9.8, 0, 0));
  const cache = dbCyl(C.blue, 0.7, 1.2); at(cache, 6.6, 0, 0); g.add(cache);
  const comps = [0, 1].map((i) => { const c = cell(C.teal, 1.6, 0.8, 0.6, 0.4); at(c, 2.6, 2.6 - i * 1.6, 0); g.add(c); return c; });
  const parent = cell(C.violet, 2.2, 0.6, 0.6, 0.4); at(parent, 2.6, 4.0, 0); g.add(parent);
  const req = [0, 1].map(() => { const p = packet(C.amber, 0.28); g.add(p); return p; });
  const net = packet(C.amber, 0.3), back = packet(C.teal, 0.3), save = packet(C.violet, 0.3), refetch = packet(C.amber, 0.3); g.add(net, back, save, refetch);
  const modal = box(1.2, 0.8, 0.1, glow(C.amber, 0.6, 0.6), 0.04); g.add(modal);
  return { group: g, update(u, lt) {
    CAM(u, 6.0, 1.9);
    const A = 1 - S(lt(2) - 0.3, lt(2) + 0.2, u);
    [api, cache].forEach((o) => setOpacity(o, S(0.6, 1.2, u) * (0.3 + 0.7 * A)));
    comps.forEach((c, i) => pop(c, S(0.8 + i * 0.2, 1.2 + i * 0.2, u)));
    label("components", V(2.6, -0.4, 0.8), "small teal", S(0.8, 1.4, u));
    // two components ask at once; the cache sends one request (dedupe)
    const q0 = lt(0) + 3.0;
    req.forEach((p, i) => fly(p, [V(3.4, 2.6 - i * 1.6, 0.3), V(6.2, 0.9, 0.4)], (u - q0 - i * 0.15) / 0.8));
    fly(net, [V(7.1, 0.9, 0.4), V(9.3, 1.0, 0.4)], (u - q0 - 1.0) / 0.6); fly(back, [V(9.3, 1.0, 0.4), V(7.1, 0.9, 0.4)], (u - q0 - 1.7) / 0.6);
    label("useQuery([\"projects\"]) × 2 → 1 request", V(6.0, 3.6, 0), "code blue", S(q0 + 0.6, q0 + 1.1, u) * A);
    label("query cache", V(6.6, -0.5, 1.2), "small blue", S(0.8, 1.4, u) * A);
    label("API", V(9.8, -0.5, 1.2), "small", S(0.8, 1.4, u) * A);
    // line 1: stale after a while; a save invalidates and refetches
    const s0 = lt(1) + 0.3;
    label(u < s0 + 2.2 ? "fresh" : "stale → refetch in background", V(6.6, 2.0, 0.4), "tag " + (u < s0 + 2.2 ? "teal" : "amber"), S(s0, s0 + 0.4, u) * A);
    fly(save, [V(3.4, 1.0, 0.3), V(9.3, 1.0, 0.4)], (u - s0 - 3.0) / 1.0);
    fly(refetch, [V(9.3, 1.2, 0.4), V(7.1, 1.1, 0.4)], (u - s0 - 4.4) / 0.6);
    label("save → invalidate [\"projects\"]", V(6.0, 4.3, 0), "small violet", S(s0 + 3.0, s0 + 3.5, u) * A);
    fx("ring", V(6.6, 1.2, 0.4), u, s0 + 4.1, { pal: "elec", size: 0.9 });
    // line 2: an open modal is local UI state; lifted only to the nearest parent that needs it
    const m0 = lt(2) + 0.2, mA = S(m0, m0 + 0.5, u) * (1 - S(lt(3) - 0.3, lt(3), u));
    at(modal, 4.4, 2.6, 0.5); pop(modal, mA);
    label("isOpen = true  (local)", V(4.8, 3.4, 0.5), "code amber", mA);
    label("nearest common parent", V(2.6, 4.6, 0), "small violet", S(m0 + 2.0, m0 + 2.5, u) * mA);
    pop(parent, S(m0 + 1.8, m0 + 2.3, u) * (1 - S(lt(3) - 0.3, lt(3), u)));
    // line 3: shareable state in the URL
    const r0 = lt(3) + 0.2, rA = S(r0, r0 + 0.5, u);
    panel("app.io/projects?filter=open&page=2", rA, "teal");
    label("reload ↻ → same view", V(6.4, 3.4, 0.5), "tag teal", S(r0 + 1.6, r0 + 2.0, u));
    label("back ← · shared link ✓", V(6.4, 2.6, 0.5), "small teal", S(r0 + 2.4, r0 + 2.8, u));
    fx("sparkle", V(6.4, 3.4, 0.5), u, r0 + 1.6, { pal: "teal", size: 0.9 });
    keyTag("Server · UI · URL: three homes", S(lt(3) + 3.4, lt(3) + 4.2, u), "teal");
  } };
})();

lessonRun({
  course: "Production", n: 6, title: "State management on the front end", color: C.violet,
  takeaway: "One owner per fact, derive the rest, a pure reducer, and the right home for each kind of state.",
  beats: [
    { t: "One source of truth", scene: FILM[6] },
    { t: "A pure reducer", scene: B2 },
    { t: "Derived, not stored", scene: B3 },
    { t: "Where state lives", scene: B4 },
  ],
});
