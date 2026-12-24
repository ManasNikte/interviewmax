// Lesson video micro-12 · Event sourcing. Beat 1 reuses the film's event-sourcing scene; beats 2-4 cover state as a
// fold (with time travel and corrections), replaying a messy at-least-once log (the code problem), and snapshots,
// optimistic concurrency and upcasters. Every frame is a pure function of (u, lt).
import { THREE, C, S, V, lerp, clamp, win, glow, mat, box, sph, at, setOpacity, pop, tint, colLerp, cell, rod,
  label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, fly, arc, orb, gate } from "../../kits/micro/kit.js";

const panel = (text, a, cls = "", y = 290, x = 110) => screenLabel(text, x, y, "panel " + cls, a);
const slip = (color, w = 2.8) => box(w, 0.16, 1.2, mat(color, { e: color, ei: 0.35, r: 0.5 }), 0.05);

// 2 · State is a fold: Opened, Deposited 100, Withdrawn 30 → 70 (v3); cutoff at 2 → 100; a correction is a new event
const B2 = (() => {
  const g = new THREE.Group();
  const EV = ["1 Opened", "2 Deposited 100", "3 Withdrawn 30", "4 DepositCorrected −10"], D = [0, 100, -30, -10], EC = [C.blue, C.teal, C.red, C.amber];
  const LX = 3.4, sy = (i) => 0.3 + i * 0.9;
  const slips = EV.map((_, i) => { const s = slip(EC[i]); at(s, LX, sy(i), 0); g.add(s); return s; });
  const ghosts = EV.map((_, i) => { const s = box(1.0, 0.12, 0.6, glow(EC[i], 1, 0.9), 0.04); g.add(s); return s; });
  const SP = V(8.6, 0, 0); const state = cell(C.violet, 1.6, 1, 1.6, 0.5); g.add(state);
  const cut = box(3.6, 0.05, 1.8, glow(C.amber, 0.9, 0.55), 0.02); g.add(cut);
  const row = cell(C.grey, 2.6, 0.5, 1.0, 0.3); at(row, 8.6, 0.25, 3.0); g.add(row);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(5.4, 6.8, 14.5), V(5.4, 1.9, 0.4)], [lt(3), V(5.8, 7.2, 15), V(5.6, 1.7, 1.0), 2.5]], 0.6);
    const R = [lt(1) + 0.6, lt(1) + 2.6, lt(1) + 5.0, lt(4) + 6.2];      // when each event is folded into the state
    const appear = [0.6, 0.9, 1.2, lt(4) + 5.0];
    slips.forEach((s, i) => { pop(s, S(appear[i], appear[i] + 0.4, u)); s.position.y = sy(i) + (1 - S(appear[i], appear[i] + 0.6, u)) * 2; });
    let bal = 0, n = 0;
    ghosts.forEach((gh, i) => { fly(gh, arc(V(LX + 1.4, sy(i), 0), SP.clone().add(V(0, 2.4, 0)), 1.2), (u - R[i]) / 0.8, true); if (u >= R[i] + 0.8) { bal += D[i]; n++; } });
    // time travel: a cutoff after event 2 shows the balance then
    const tc = win(lt(2) + 0.6, lt(3) - 0.2, u, 0.4);
    at(cut, LX, (sy(1) + sy(2)) / 2, 0); pop(cut, tc);
    slips.forEach((s, i) => tint(s, colLerp(EC[i], 0x26323c, i === 2 ? tc : 0), 0.35));
    const shown = lerp(bal, 100, tc), h = Math.max(0.2, 0.25 + shown * 0.02);
    const sk = Math.max(0.001, S(lt(1), lt(1) + 0.4, u)); state.scale.set(sk, h * sk, sk); state.position.set(SP.x, h * sk / 2, SP.z); state.visible = sk > 0.002;
    // a CRUD row keeps only the latest value
    const cr = win(lt(3) + 0.2, lt(4) + 0.2, u, 0.4); pop(row, cr);
    label("UPDATE row: balance = 70", V(8.6, 0.95, 3.0), "code", cr);
    label("history gone", V(8.6, -0.35, 3.8), "tag red", S(lt(3) + 1.6, lt(3) + 2.2, u) * cr);
    fx("poof", V(8.6, 0.5, 3.0), u, lt(3) + 1.3, { size: 1.0, pal: "smoke" });
    EV.forEach((e, i) => label(e, V(LX, sy(i) + 0.35, 0.75), "code " + (i === 3 ? "amber" : ""), S(appear[i] + 0.2, appear[i] + 0.6, u)));
    label("event log", V(LX, 4.4, 0), "tag blue", S(0.8, 1.4, u));
    label(tc > 0.5 ? "balance = 100 (as of event 2)" : `balance = ${bal} · version ${n}`, V(SP.x, h + 0.75, 0), "code " + (tc > 0.5 ? "amber" : "violet"), S(lt(1) + 0.2, lt(1) + 0.7, u) * (1 - cr));
    label("cutoff: up to event 2", V(LX + 2.9, (sy(1) + sy(2)) / 2, 0.5), "small amber", tc);
    label("edit ✗  delete ✗", V(LX + 2.6, sy(1) + 0.4, 0.6), "tag red", win(lt(4) + 2.2, lt(4) + 5.0, u, 0.3));
    panel("state = apply(state, event)\n\nfunction apply(s, e) {\n  if (e.type == \"Deposited\")\n    s.balance += e.amount\n  if (e.type == \"Withdrawn\")\n    s.balance -= e.amount\n  s.version += 1\n}", S(lt(0) + 1.4, lt(0) + 2.0, u) * (1 - S(lt(3) - 0.3, lt(3) + 0.2, u)));
    keyTag("state = fold(apply, events)", S(lt(1) + 7.0, lt(1) + 7.8, u), "violet");
  } };
})();

// 3 · Replaying a messy log: sort by seq, apply each seq once, skip events that break a rule
const B3 = (() => {
  const g = new THREE.Group();
  const IN = [[3, "Withdrawn 30", C.red], [1, "Opened", C.blue], [2, "Deposited 100", C.teal], [2, "Deposited 100", C.teal]];
  const X0 = 2.6, DX = 2.5, xs = (k) => X0 + k * DX;
  const sl = IN.map(([, , c]) => { const s = slip(c, 2.2); g.add(s); return s; });
  const bad = [["4 Withdrawn 500", "70 < 500: skip"], ["5 B: Deposited 50", "B never opened: skip"]];
  const bs = bad.map(() => { const s = slip(C.grey, 2.2); g.add(s); return s; });
  const state = cell(C.violet, 1.4, 1.6, 1.4, 0.5); at(state, 8.6, 0.8, -2.6); g.add(state);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(5.6, 7.4, 14.5), V(5.6, 1.0, 0)], [lt(2), V(5.8, 7.8, 15.5), V(5.8, 1.0, -0.4), 2.5]], 0.6);
    const ts = lt(1) + 0.6, srt = S(ts, ts + 1.4, u), dup = lt(1) + 4.2;
    const target = [2, 0, 1, 1];
    sl.forEach((s, j) => {
      const a = S(lt(0) + 1.2 + j * 0.5, lt(0) + 1.7 + j * 0.5, u);
      const p = V(xs(j), 0.3, 1.6).lerp(V(xs(target[j]), j === 3 ? 0.65 : 0.3, 0), srt);
      p.y += (1 - a) * 2.5 + Math.sin(Math.PI * srt) * 0.8 * (j % 2 ? 1 : -0.3);
      s.position.copy(p); pop(s, a * (j === 3 ? 1 - S(dup + 0.2, dup + 0.5, u) : 1));
      label(`${IN[j][0]} ${IN[j][1]}`, p.clone().add(V(0, 0.35, 0.7)), "code", a * (j === 3 ? 1 - S(dup, dup + 0.3, u) : 1));
    });
    fx("poof", V(xs(1), 0.8, 0), u, dup, { size: 1.0 });
    label("seq 2 again: skip", V(xs(1), 1.55, 0), "tag amber", win(dup, lt(2) - 0.2, u, 0.3));
    // two events that break a rule arrive, turn red, and are skipped
    bs.forEach((s, i) => {
      const t0 = lt(2) + 1.2 + i * 3.0, k = S(t0, t0 + 0.6, u), rej = S(t0 + 0.9, t0 + 1.3, u);
      const p = V(xs(3 + i * 0.0), 0.3 + i * 0.9, 0); p.y += (1 - k) * 2; p.z -= rej * 0.6;
      s.position.copy(p); pop(s, k * (1 - S(lt(3) + 0.5, lt(3) + 1.0, u)));
      tint(s, colLerp(C.grey, C.red, rej), 0.35);
      label(bad[i][0], p.clone().add(V(0, 0.35, 0.7)), "code " + (rej > 0.5 ? "red" : ""), k * (1 - S(lt(3) + 0.5, lt(3) + 1.0, u)));
      label(bad[i][1], p.clone().add(V(3.3, 0.35, 0.4)), "tag red", S(t0 + 1.0, t0 + 1.5, u) * (1 - S(lt(3) + 0.5, lt(3) + 1.0, u)));
    });
    pop(state, S(lt(3) - 0.4, lt(3) + 0.2, u));
    label("A: balance 70 · open · version 3", V(8.6, 2.2, -2.6), "code violet", S(lt(3) + 0.6, lt(3) + 1.2, u));
    label("3 applied → version 3", V(xs(1), -0.45, 1.3), "tag teal", S(lt(3) + 2.4, lt(3) + 3.0, u));
    label("arrival order", V(xs(1.5), -0.4, 2.6), "small", S(lt(0) + 1.2, lt(0) + 1.8, u) * (1 - srt));
    label("sorted by seq", V(xs(1), 2.2, 0), "small teal", S(ts + 1.2, ts + 1.8, u) * (1 - S(lt(2) + 0.6, lt(2) + 1.0, u)));
    keyTag("Sort by seq · apply each once", S(lt(1) + 4.4, lt(1) + 5.2, u), "teal");
  } };
})();

// 4 · Snapshots, expected versions, upcasters
const B4 = (() => {
  const g = new THREE.Group(); const N = 24, X0 = -7.2, DX = 0.42, xs = (i) => X0 + i * DX;
  const log = Array.from({ length: N }, (_, i) => { const s = box(0.3, 1.1, 1.3, mat(C.teal, { e: C.teal, ei: 0.3, op: 0.8 }), 0.03); at(s, xs(i), 0.55, 0); g.add(s); return s; });
  const SNAP = 17; const snap = cell(C.violet, 0.9, 0.9, 0.9, 0.5); g.add(snap);
  const ext = [0, 1].map(() => { const s = box(0.3, 1.1, 1.3, mat(C.amber, { e: C.amber, ei: 0.4 }), 0.03); g.add(s); return s; });
  const wA = orb(C.teal, 0.3), wB = orb(C.amber, 0.3); g.add(wA, wB);
  const gt = gate(C.pink, 1.8, 1.8); at(gt, 6.6, 0, 2.6); g.add(gt);
  const old = slip(C.grey, 1.6); g.add(old);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(-2.0, 7.0, 13.5), V(-2.0, 1.2, 0)], [lt(2), V(1.8, 6.8, 13.0), V(1.8, 1.2, 0.4), 2.5], [lt(4), V(3.8, 6.4, 13.0), V(4.0, 1.2, 1.4), 2.5]], 0.6);
    // the long log; a replay sweep from the start is slow, from the snapshot it is short
    log.forEach((s, i) => { pop(s, S(0.5 + i * 0.03, 0.8 + i * 0.03, u)); });
    const sw1 = clamp((u - lt(0) - 3.0) / 3.5), sw2 = clamp((u - lt(1) - 3.2) / 1.0);
    log.forEach((s, i) => {
      const hit1 = sw1 > 0 && sw1 < 1 && Math.abs(sw1 * N - i) < 1.5, hit2 = sw2 > 0 && sw2 < 1 && i > SNAP && Math.abs(SNAP + sw2 * (N - SNAP) - i) < 1.5;
      tint(s, hit1 ? C.amber : hit2 ? C.violet : C.teal, hit1 || hit2 ? 0.9 : 0.3);
    });
    at(snap, xs(SNAP), 2.0 + Math.sin(u * 2) * 0.05, 0); pop(snap, S(lt(1) + 0.4, lt(1) + 1.0, u));
    fx("spawn", V(xs(SNAP), 2.0, 0), u, lt(1) + 0.3, { pal: "arcane", size: 0.9 });
    label("2,000,000 events: replay all = slow", V(xs(8), 2.2, 0), "tag red", win(lt(0) + 3.0, lt(1) + 0.2, u, 0.4));
    label("snapshot @ version N", V(xs(SNAP), 3.0, 0), "tag violet", S(lt(1) + 0.8, lt(1) + 1.4, u));
    label("replay only these", V(xs(21), -0.35, 1.2), "small violet", S(lt(1) + 3.2, lt(1) + 3.8, u) * (1 - S(lt(2), lt(2) + 0.4, u)));
    // two writers, both expecting version 7: the first appends v8, the second is rejected, reloads, appends v9
    const EX = xs(N) + 0.1, t1 = lt(3) + 0.6, t2 = lt(3) + 3.0, t3 = lt(3) + 5.0;
    const come = S(lt(2) + 0.6, lt(2) + 1.6, u);
    wA.position.set(lerp(EX + 3.4, EX + 1.2, come) - S(t1, t1 + 0.5, u) * 0.6, 1.9, -0.8); pop(wA, come * (1 - S(t1 + 0.6, t1 + 0.9, u)));
    const bounce = Math.sin(Math.PI * S(t2, t2 + 0.8, u)) * 0.6;
    wB.position.set(lerp(EX + 3.4, EX + 1.2, come) - bounce - S(t3, t3 + 0.5, u) * 0.4, 1.9, 0.8); pop(wB, come * (1 - S(t3 + 0.6, t3 + 0.9, u)));
    tint(wB, colLerp(C.amber, C.red, win(t2 + 0.2, t3 - 0.6, u, 0.2)), 1.1);
    ext.forEach((s, i) => { const t = i ? t3 + 0.4 : t1 + 0.4; at(s, EX + i * DX, 0.55 + (1 - S(t, t + 0.4, u)) * 1.2, 0); pop(s, S(t, t + 0.3, u)); });
    fx("spark", V(EX, 1.1, 0), u, t1 + 0.6, { size: 0.8 });
    label("stream at v7", V(xs(N - 1), -0.35, 1.2), "small", win(lt(2) + 0.4, t1 + 0.6, u, 0.3));
    label("expect v7", wA.position.clone().add(V(0, 0.6, 0)), "code teal", come * (1 - S(t1 + 0.4, t1 + 0.7, u)));
    label(u < t2 + 0.3 ? "expect v7" : u < t3 - 0.6 ? "rejected: now v8" : "reload · expect v8", wB.position.clone().add(V(0.4, -0.75, 0.4)), "code " + (u > t2 + 0.3 && u < t3 - 0.6 ? "red" : "amber"), come * (1 - S(t3 + 0.4, t3 + 0.7, u)));
    label("v8", V(EX, 1.55, 0.3), "small amber", S(t1 + 0.6, t1 + 1.0, u) * (1 - S(lt(4), lt(4) + 0.4, u)));
    label("v9 · no lost update", V(EX + 0.8, 2.3, 0.3), "tag teal", S(t3 + 0.7, t3 + 1.2, u) * (1 - S(lt(4), lt(4) + 0.4, u)));
    // an upcaster: an old v1 event passes through and comes out in the v2 shape
    const up = S(lt(4) + 1.0, lt(4) + 3.4, u); pop(gt, S(lt(4) - 0.2, lt(4) + 0.4, u));
    at(old, lerp(4.2, 8.8, up), 0.3, 2.6); pop(old, S(lt(4) + 0.6, lt(4) + 1.0, u)); tint(old, up > 0.5 ? C.teal : C.grey, 0.4);
    label(up < 0.5 ? "Deposited v1 {amount}" : "Deposited v2 {amount, currency: \"USD\"}", V(up < 0.5 ? lerp(4.2, 8.8, up) - 0.4 : 7.4, 1.0, 2.6), "code " + (up < 0.5 ? "" : "teal"), S(lt(4) + 0.8, lt(4) + 1.2, u));
    label("upcaster (on read)", V(6.6, 2.6, 2.6), "tag", S(lt(4) + 0.2, lt(4) + 0.8, u));
    keyTag("Append with expected version", S(lt(3) + 6.2, lt(3) + 7.0, u), "amber");
  } };
})();

lessonRun({
  course: "Microservices", n: 12, title: "Event sourcing", color: C.violet,
  takeaway: "The log is the truth: fold it, never edit it, snapshot it, and append with a version.",
  beats: [
    { t: "Store events, not state", scene: FILM[12] },
    { t: "State is a fold", scene: B2 },
    { t: "Replaying a messy log", scene: B3 },
    { t: "Snapshots and versions", scene: B4 },
  ],
});
