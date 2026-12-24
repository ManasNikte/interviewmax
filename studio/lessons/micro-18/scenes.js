// Lesson video micro-18 · Distributed tracing. Beat 1 reuses the film's tracing scene; beats 2-4 cover spans as a tree
// (the code problem's example, depth, orphans), the critical path on a waterfall, and propagation through queues plus
// head vs tail sampling. Every frame is a pure function of (u, lt).
import { THREE, C, S, V, lerp, clamp, win, glow, mat, box, sph, at, setOpacity, pop, tint, colLerp, cell, rod,
  label, screenLabel, keyTag, camKeys, fx, setSeed, rnd } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, service, topOf, mid, fly, pool, conveyor, gate, stream } from "../../kits/micro/kit.js";

const panel = (text, a, cls = "", y = 290, x = 110) => screenLabel(text, x, y, "panel " + cls, a);

// 2 · Spans form a tree
const B2 = (() => {
  const g = new THREE.Group();
  const N = { a: V(7.6, 4.2, 0), b: V(5.0, 2.6, 0), c: V(7.6, 2.6, 0), e: V(10.2, 2.6, 0), d: V(5.0, 1.0, 0), x: V(11.6, 0.9, 0) };
  const COL = { a: C.violet, b: C.teal, c: C.blue, e: C.amber, d: C.green, x: C.red };
  const NM = { a: "a gateway 0-120", b: "b orders 5-60", c: "c users 5-30", e: "e payments 62-118", d: "d db 10-55", x: "x email (parent q?)" };
  const nodes = Object.fromEntries(Object.keys(N).map((k) => { const s = cell(COL[k], 0.7, 0.5, 0.7, 0.5); s.position.copy(N[k]); g.add(s); return [k, s]; }));
  const E = [["a", "b"], ["a", "c"], ["a", "e"], ["b", "d"]];
  const rods = E.map(() => { const r = rod(C.glass, 0.04, 0.5); g.add(r); return r; });
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(5.6, 4.8, 13.8), V(5.6, 2.4, 0)]], 0.5);
    const T = { a: lt(1) + 0.4, b: lt(2) + 0.9, c: lt(2) + 3.0, e: lt(2) + 5.2, d: lt(2) + 7.8, x: lt(4) + 0.6 };
    Object.keys(N).forEach((k) => pop(nodes[k], S(T[k], T[k] + 0.4, u)));
    E.forEach(([p, c], i) => { rods[i].userData.set(N[p].clone().add(V(0, -0.25, 0)), N[c].clone().add(V(0, 0.25, 0))); setOpacity(rods[i], S(T[c], T[c] + 0.4, u)); });
    const chain = S(lt(3) + 0.2, lt(3) + 0.8, u) * (1 - S(lt(4) - 0.3, lt(4), u));
    ["a", "b", "d"].forEach((k) => tint(nodes[k], colLerp(COL[k], C.amber, chain), 0.5 + chain * 0.5));
    Object.keys(N).forEach((k) => label(NM[k], N[k].clone().add(V(0, 0.6, 0)), "code " + (k === "x" ? "red" : ""), S(T[k] + 0.2, T[k] + 0.6, u)));
    label("depth 3", V(5.0, 0.2, 0.8), "tag amber", chain);
    label("orphan: parent not in tree → left out", V(11.0, -0.2, 0.8), "tag red", S(lt(4) + 1.4, lt(4) + 2.0, u));
    fx("poof", N.x, u, lt(4) + 4.4, { size: 0.9 });
    nodes.x.visible = nodes.x.visible && u < lt(4) + 4.5;
    const SP = '["a", null, "gateway",   0, 120]\n["b", "a",  "orders",    5,  60]\n["c", "a",  "users",     5,  30]\n["d", "b",  "db",       10,  55]\n["e", "a",  "payments", 62, 118]' +
      (u > lt(4) + 0.4 ? '\n["x", "q",  "email",    70,  90]' : "");
    panel("[spanId, parentId, service, start, end]\n\n" + SP, S(lt(0) + 1.6, lt(0) + 2.2, u));
    keyTag("Trace = tree of spans", S(lt(2) + 8.6, lt(2) + 9.4, u), "violet");
  } };
})();

// 3 · The critical path on a waterfall (x = time)
const B3 = (() => {
  const g = new THREE.Group(); const TX = (t) => -4.6 + t * 0.085;
  const SP = [["a gateway", 0, 120, 4.2, C.violet], ["b orders", 5, 60, 3.5, C.teal], ["d db", 10, 55, 2.8, C.green], ["c users", 5, 30, 2.1, C.blue], ["e payments", 62, 118, 1.4, C.amber]];
  const bars = SP.map(([, , , , c]) => { const b = box(1, 0.42, 0.4, mat(c, { e: c, ei: 0.5 }), 0.04); g.add(b); return b; });
  const axis = rod(C.grey, 0.02, 0.4); axis.userData.set(V(TX(0), 0.8, 0), V(TX(124), 0.8, 0)); g.add(axis);
  const mark = box(0.05, 4.0, 0.05, glow(C.amber, 1.0), 0); g.add(mark);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(-0.4, 3.4, 13.4), V(-0.4, 2.6, 0)]], 0.4);
    const cs = S(lt(2) + 4.6, lt(2) + 5.4, u), bs = S(lt(3) + 5.6, lt(3) + 6.6, u);
    // c shrinks by 20 ms (nothing moves); b shrinks by 20 ms → e starts 20 ms earlier → a ends at 100
    const span = (i) => { let [, a, b] = SP[i]; if (i === 3) b -= 20 * cs; if (i === 1) b -= 20 * bs; if (i === 2) b -= 20 * bs; if (i === 4) { a -= 20 * bs; b -= 20 * bs; } if (i === 0) b -= 20 * bs; return [a, b]; };
    const path = S(lt(1) + 0.4, lt(1) + 1.0, u), bOn = S(lt(3) + 0.4, lt(3) + 1.0, u);
    bars.forEach((m, i) => {
      const [a, b] = span(i), k = S(lt(0) + 1.0 + i * 0.3, lt(0) + 1.5 + i * 0.3, u);
      m.scale.set(Math.max(0.01, (b - a) * 0.085 * k), 1, 1); at(m, TX(a) + (b - a) * 0.085 * k / 2, SP[i][3], 0); m.visible = k > 0.01;
      const hot = (i === 0 || i === 4) ? path : (i === 1 ? bOn : 0);
      tint(m, colLerp(SP[i][4], C.amber, hot), 0.5 + hot * 0.5);
      label(`${SP[i][0]}  ${Math.round(a)}-${Math.round(b)}`, V(TX(0) - 1.5, SP[i][3], 0.3), "small" + (hot > 0.5 ? " amber" : ""), k);
    });
    const endE = span(4)[1]; at(mark, TX(endE), 2.6, 0.25); pop(mark, win(lt(1) + 0.8, lt(2) + 0.2, u, 0.3));
    label("ends last → path [a, e]", V(TX(endE) + 0.2, 4.95, 0), "tag amber", win(lt(1) + 1.0, lt(2) + 0.4, u, 0.3));
    label("c 20 ms faster → root still 120 ms", V(TX(60), 0.15, 0.6), "tag red", win(lt(2) + 5.4, lt(3) + 0.2, u, 0.3));
    label("b ends before e starts: it blocks too", V(TX(60), 0.15, 0.6), "tag teal", win(lt(3) + 1.0, lt(3) + 5.6, u, 0.3));
    label("b 20 ms faster → root 100 ms ✓", V(TX(60), 0.15, 0.6), "tag teal", S(lt(3) + 6.6, lt(3) + 7.2, u));
    fx("sparkle", V(TX(100), 4.2, 0.3), u, lt(3) + 6.8, { pal: "teal", size: 1.0 });
    keyTag("Only the critical path matters", S(lt(2) + 6.0, lt(2) + 6.8, u), "amber");
  } };
})();

// 4 · Propagation (through a queue too) and head vs tail sampling
const B4 = (() => {
  const g = new THREE.Group();
  const SX = [-6.6, -3.2], sv = [C.violet, C.teal].map((c, i) => { const s = service(c, { w: 1.1, h: 1.5, db: false }); at(s, SX[i], 0, -2.0); g.add(s); return s; });
  const belt = conveyor(-2.2, 1.8, -2.0); g.add(belt.g);
  const em = service(C.pink, { w: 1.1, h: 1.5, db: false }); at(em, 3.0, 0, -2.0); g.add(em);
  const hdr = pool(g, 3, C.amber, 0.3);
  const hg = gate(C.blue, 1.4, 1.6), tg = gate(C.teal, 1.4, 1.6); at(hg, -3.6, 0, 2.6); at(tg, 3.6, 0, 2.6); g.add(hg, tg);
  const dots = pool(g, 16, C.teal, 0.24);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(-1.4, 6.0, 12.5), V(-1.4, 0.9, -1.4)], [lt(2), V(0, 6.6, 14.5), V(0, 0.8, 1.6), 2.5]], 0.5);
    belt.set(u);
    const P0 = mid(sv[0], 0.1), P1 = mid(sv[1], 0.1), Q0 = V(-1.8, 0.6, -2.0), Q1 = V(1.6, 0.6, -2.0), PE = mid(em, 0.1);
    // first: header dropped at the queue → email starts a new trace; then: injected into message headers → same trace
    const t1 = lt(1) + 3.4, t2 = lt(1) + 0.4;
    fly(hdr[0], [P0, P1], (u - lt(0) - 8.0) / 1.0);
    fly(hdr[1], [P1, Q0, Q1, PE], (u - t1 - 1.0) / 2.2); tint(hdr[1], u < t1 + 2.0 ? C.amber : C.grey, 1.1);
    fly(hdr[2], [P1, Q0, Q1, PE], (u - t2) / 2.2);
    const broken = win(t1 + 2.2, lt(2), u, 0.3), fixed = win(t2 + 2.2, t1 + 2.0, u, 0.3);
    label("traceparent: 00-7f3a…-b7ad…-01", V(-4.9, 2.3, -2.0), "code amber", S(lt(0) + 7.6, lt(0) + 8.2, u) * (1 - S(lt(2) - 0.4, lt(2), u)));
    label("new trace 91bc ✗", topOf(em, 0.4), "tag red", broken * (1 - S(lt(2) - 0.4, lt(2), u)));
    label("same trace 7f3a ✓", topOf(em, 0.4), "tag teal", fixed);
    label("header in message metadata", V(0, -0.5, -1.0), "tag amber", win(lt(1) + 0.6, t1 + 0.4, u, 0.3));
    label("queue", V(-0.2, 1.1, -2.0), "small violet", S(lt(1), lt(1) + 0.5, u));
    fx("boom", V(1.6, 0.8, -2.0), u, t1 + 2.0, { size: 0.7, pal: "smoke" });
    // sampling: 1 in 8 traces is slow or failed (red). head keeps a fixed share at the start; tail keeps every red one
    [hg, tg].forEach((x, i) => pop(x, S(lt(2) + 0.4 + i * (lt(3) - lt(2)), lt(2) + 0.9 + i * (lt(3) - lt(2)), u)));
    const head = u < lt(3);
    stream(dots, u, lt(2) + 1.0, 999, 0.28, 2.4, (m) => {
      setSeed(m * 13 + 7); rnd(); const bad = m % 8 === 5, keepH = rnd() < 0.2;
      const gx = head ? -3.6 : 3.6, keep = head ? keepH : bad || keepH;
      const end = keep ? V(gx + 3.4, 0.5, 2.6) : V(gx + 0.6, 0.2, 4.4);
      return { pts: [V(gx - 3.6, 0.5, 2.6), V(gx, 0.5, 2.6), end], color: bad ? C.red : C.teal };
    });
    label("head sampling: decides at the start", V(-3.6, 2.4, 2.6), "tag blue", S(lt(2) + 0.6, lt(2) + 1.2, u));
    label("most failures dropped ✗", V(-3.6, -0.5, 4.0), "small red", S(lt(2) + 4.4, lt(2) + 5.0, u));
    label("tail sampling: decides at the end", V(3.6, 2.4, 2.6), "tag teal", S(lt(3) + 0.6, lt(3) + 1.2, u));
    label("keeps slow + failed ✓", V(3.6, -0.5, 4.2), "small teal", S(lt(3) + 2.6, lt(3) + 3.2, u));
    keyTag("Propagate on every hop", S(lt(1) + 6.0, lt(1) + 6.8, u), "amber");
  } };
})();

lessonRun({
  course: "Microservices", n: 18, title: "Distributed tracing", color: C.amber,
  takeaway: "One trace ID, a tree of spans; speed up the critical path and keep the failed traces.",
  beats: [
    { t: "One trace, many spans", scene: FILM[18] },
    { t: "Spans form a tree", scene: B2 },
    { t: "The critical path", scene: B3 },
    { t: "Propagation, sampling", scene: B4 },
  ],
});
