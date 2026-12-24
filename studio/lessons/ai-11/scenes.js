// Lesson video ai-11 · Tool use and function calling. Beat 1 reuses the film's tool-use scene; beats 2-4 cover the
// five validation checks (the code problem), errors as tool results, and tool design (descriptions, narrow,
// idempotent, confirmation). Every frame is a pure function of (u, lt).
import { THREE, C, S, win, V, lerp, clamp, ease, at, setOpacity, pop, tint, colLerp, arrow, server, packet, label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, model, pulse, mid, ring, slab, docCard, user, trip } from "../../kits/ai/kit.js";

const panel = (text, a, cls = "") => screenLabel(text, 110, 290, "panel " + cls, a);
const CAM = (u) => camKeys(u, [[0, V(3.6, 5.4, 15.5), V(3.6, 1.8, 0)]], 0.35);
const F = (lt, s) => (i, f = 0) => lt(i) + f * (s.le(i) - lt(i));      // time at fraction f through line i

// 2 · Check every call: a call passes five gates in order and is stopped at the first failure
const B2 = (() => {
  const g = new THREE.Group();
  const GX = [3, 5, 7, 9, 11], GY = 1.4;
  const gates = GX.map((x) => { const r = ring(0.7, C.grey, 0.05); r.rotation.y = 1.15; at(r, x, GY, 0); g.add(r); return r; });
  const p = packet(C.amber, 0.5); g.add(p);
  const NAMES = ["tool exists", "JSON object", "no extra args", "required there", "types · enum"];
  return { group: g, update(u, lt, s) {
    CAM(u); const f = F(lt, s);
    const show = [f(1, 0.02), f(1, 0.2), f(1, 0.72), f(2, 0.02), f(2, 0.32)];
    gates.forEach((r, i) => pop(r, S(f(0, 0.45) + i * 0.2, f(0, 0.45) + i * 0.2 + 0.5, u)));
    const t0 = f(3, 0.05), t1 = f(3, 0.62);
    const px = lerp(1.7, GX[4] - 0.75, clamp((u - t0) / (t1 - t0)));
    p.position.set(px, GY, 0); pop(p, S(0.6, 1.1, u));
    gates.forEach((r, i) => {
      const lit = i < 4 ? S(0, 0.25, px - GX[i]) : 0, bad = i === 4 ? S(t1, t1 + 0.3, u) : 0, named = win(show[i], show[i] + 1.6, u, 0.3) * (1 - S(t0, t0 + 0.5, u));
      tint(r, colLerp(colLerp(colLerp(C.grey, C.amber, named), C.teal, lit), C.red, bad), 0.6 + 0.4 * Math.max(lit, bad, named));
      label(String(i + 1), V(GX[i], GY + 1.25, 0), "num s " + (bad > 0.5 ? "red" : lit > 0.5 ? "teal" : ""), S(show[i], show[i] + 0.4, u));
      label(NAMES[i], V(GX[i], -0.05, 0.4), "small " + (bad > 0.5 ? "red" : lit > 0.5 ? "teal" : ""), S(show[i], show[i] + 0.5, u));
    });
    tint(p, colLerp(C.amber, C.red, S(t1, t1 + 0.3, u)), 1.1);
    panel('tool: search\n  "Search the help center."\nparameters:\n  query  string   (required)\n  limit  integer  default 3\n  sort   "relevance" | "date"\n         default "relevance"', S(lt(0) + 0.8, lt(0) + 1.5, u));
    label('search  {"query": "refund policy", "limit": "5"}', V(7, 3.55, 0), "code amber", S(1.0, 1.6, u));
    label("arguments arrive as a string: parse first", V(7, 2.95, 0), "small", win(f(1, 0.2), f(2, 0), u, 0.4));
    label("invalid type for limit: expected integer", V(7, -0.75, 0.4), "code red", S(t1 + 0.3, t1 + 0.9, u));
    label("stop at the first failure", V(3.6, 4.55, 0), "tag amber", win(f(0, 0.6), f(1, 0.05), u, 0.4));
    const t5 = lt(4);
    label("5.5  → not an integer ✗", V(4.2, 4.5, 0), "code red", S(f(4, 0.35), f(4, 0.35) + 0.5, u));
    label("true → not a number ✗", V(9.2, 4.5, 0), "code red", S(f(4, 0.7), f(4, 0.7) + 0.5, u));
    fx("boom", V(GX[4], GY, 0), u, t1, { size: 1.0, pal: "fire" });                                    // the call is rejected at check 5
    keyTag("5 checks · first failure wins", S(t5 + 2.6, t5 + 3.4, u), "amber");
  } };
})();

// 3 · Errors go back: the error becomes the tool result, the model corrects itself; defaults only after passing
const B3 = (() => {
  const g = new THREE.Group();
  const M = model(C.violet, 1); at(M, 3.6, 0, 0); g.add(M);
  const gate = ring(0.75, C.grey, 0.05); gate.rotation.y = 1.15; at(gate, 7.0, 1.3, 0); g.add(gate);
  const T = server(C.amber, 1.1, 1.8, 1.1); at(T, 10.4, 0, 0); g.add(T);
  const c1 = packet(C.amber, 0.45), e1 = packet(C.red, 0.45), c2 = packet(C.amber, 0.45), r2 = packet(C.teal, 0.45), c3 = packet(C.amber, 0.4), e3 = packet(C.red, 0.4), c4 = packet(C.amber, 0.4);
  [c1, e1, c2, r2, c3, e3, c4].forEach((p) => g.add(p));
  const GP = V(7.0, 1.3, 0), TP = V(10.4, 1.3, 0.7);
  return { group: g, update(u, lt, s) {
    CAM(u); const f = F(lt, s);
    pop(M, S(0.4, 1.0, u)); pulse(M, u); pop(gate, S(0.6, 1.1, u)); pop(T, S(0.8, 1.3, u));
    // the bad call waits at the gate, then the error travels back to the model
    const tE = f(1, 0.15);
    c1.visible = u > 0.6 && u < tE; c1.position.copy(GP).add(V(-0.7, 0, 0)); c1.scale.setScalar(1);
    trip(e1, u, tE, 1.6, [GP.clone().add(V(-0.7, 0, 0)), V(5.3, 3.0, 0), mid(M)]);
    const tC = f(2, 0.3); trip(c2, u, tC, 1.6, [mid(M), V(5.3, 1.6, 0), GP]);
    const tPass = tC + 1.6, tRun = f(3, 0.15);
    const pass = S(tPass, tPass + 0.3, u);
    trip(r2, u, tRun, 2.6, [GP, TP, V(8.7, 3.0, 0), mid(M)]);
    tint(r2, u < tRun + 1.0 ? C.amber : C.teal, 1.1);
    // typo: get_wether bounces back as "unknown tool", then the real tool passes
    const tT = f(4, 0.05); trip(c3, u, tT, 1.2, [mid(M), GP]); trip(e3, u, tT + 1.3, 1.2, [GP, V(5.3, 3.0, 0), mid(M)]);
    const tT2 = f(4, 0.6); trip(c4, u, tT2, 1.6, [mid(M), GP, TP]);
    const red = Math.max(win(0.6, tE + 0.4, u, 0.3), win(tT + 1.1, tT + 2.0, u, 0.2)), ok = Math.max(win(tPass, f(4, 0), u, 0.3), S(tT2 + 0.8, tT2 + 1.0, u));
    tint(gate, colLerp(colLerp(C.grey, C.red, red), C.teal, ok), 0.6 + 0.4 * Math.max(red, ok));
    label("your checks", V(7.0, -0.35, 0.4), "small", S(0.8, 1.4, u));
    label("search tool", V(10.4, -0.35, 0.6), "small amber", S(1.0, 1.6, u));
    label("crash ✗", V(5.3, 3.9, 0), "tag red", win(f(0, 0.5), f(1, 0.1), u, 0.3));
    label("tool result: error", V(5.3, 3.65, 0), "small red", win(tE + 0.2, tE + 2.4, u, 0.3));
    label('limit: 5', V(5.3, 2.3, 0), "code amber", win(tC, tC + 2.0, u, 0.3));
    label('+ sort: "relevance" (default)', V(8.7, 3.6, 0), "code teal", S(f(3, 0.45), f(3, 0.45) + 0.6, u) * (1 - S(lt(4) - 0.4, lt(4), u)));
    label("get_wether ✗", V(5.3, 3.65, 0), "code red", win(tT, tT + 2.6, u, 0.3));
    label("get_weather ✓", V(5.3, 2.3, 0), "code teal", win(tT2, tT2 + 2.4, u, 0.3));
    const P1 = ['→ search {query: "refund policy",', '          limit: "5"}', "← error: invalid type for limit:", "         expected integer",
      '→ search {query: "refund policy",', "          limit: 5}", '  ✓ checks pass · sort: "relevance"', "← 3 results"];
    const T1 = [0.6, 0.6, tE, tE, tC, tC, f(3, 0.45), tRun + 2.0];
    const P2 = ['→ get_wether {city: "Pune"}', "← error: unknown tool: get_wether", '→ get_weather {city: "Pune"}', "← 18 °C"];
    const T2 = [tT, tT + 1.3, tT2, tT2 + 1.6];
    const swap = lt(4) - 0.2;
    panel(P1.filter((_, i) => u >= T1[i]).join("\n") || " ", S(0.6, 1.2, u) * (1 - S(swap - 0.3, swap, u)), "");
    panel(P2.filter((_, i) => u >= T2[i]).join("\n") || " ", S(swap, swap + 0.3, u));
    fx("spark", mid(M), u, tE + 1.5, { size: 0.8, pal: "fire" });                                       // the error lands as an observation
    fx("sparkle", GP, u, tPass, { size: 1.0, pal: "teal" });                                             // the corrected call passes
    keyTag("Errors go back as tool results", S(f(2, 0.8), f(2, 0.8) + 0.8, u), "teal");
  } };
})();

// 4 · Design safe tools: descriptions pick the tool; narrow; idempotent; confirm side effects
const B4 = (() => {
  const g = new THREE.Group();
  const M = model(C.violet, 0.9); at(M, 3.6, 0, 0); g.add(M);
  const tO = slab(C.blue, 3.6, 0.7, 1.0), tC_ = slab(C.blue, 3.6, 0.7, 1.0); at(tO, 9.0, 3.0, 0); at(tC_, 9.0, 1.3, 0); g.add(tO, tC_);
  const pick = arrow(C.red, 0.05); g.add(pick);
  const shell = slab(C.red, 5.0, 1.0, 1.2); at(shell, 7.4, 1.8, 0); g.add(shell);
  const narrow = [0, 1, 2].map((i) => { const b = slab(C.teal, 3.4, 0.6, 0.9); at(b, 7.4, 0.6 + i * 0.95, 0); g.add(b); return b; });
  const ev = slab(C.blue, 2.6, 0.9, 1.0); at(ev, 9.6, 1.4, 0); g.add(ev);
  const k1 = packet(C.amber, 0.42), k2 = packet(C.amber, 0.42); g.add(k1, k2);
  const draft = docCard(0xdfe7ec, 1.2, 1.5); at(draft, 4.6, 0, 0.6); g.add(draft);
  const P = user(C.green); at(P, 7.6, 0, 1.2); g.add(P);
  const gate = ring(0.75, C.grey, 0.05); gate.rotation.y = 1.15; at(gate, 7.6, 1.3, -0.6); g.add(gate);
  const out = server(C.teal, 1.0, 1.6, 1.0); at(out, 10.6, 0, -0.6); g.add(out);
  const sendp = packet(C.teal, 0.42); g.add(sendp);
  return { group: g, update(u, lt, s) {
    CAM(u); const f = F(lt, s);
    // A · which tool? (lines 0-1)
    const A = S(0.3, 0.9, u) * (1 - S(lt(2) - 0.6, lt(2) - 0.1, u));
    pop(M, A); if (A > 0.01) pulse(M, u);
    pop(tO, A); pop(tC_, A);
    const fixd = S(f(1, 0.45), f(1, 0.45) + 0.8, u);
    pick.visible = A > 0.3 && u > f(0, 0.5);
    pick.userData.set(mid(M).add(V(1.1, 0.2, 0)), V(7.1, lerp(1.3, 3.0, fixd), 0)); pick.visible = pick.visible && A > 0.3;
    tint(pick, colLerp(C.red, C.teal, fixd), 0.9);
    tint(tO, colLerp(C.blue, C.teal, fixd), 0.35 + 0.3 * fixd); tint(tC_, colLerp(C.blue, C.red, S(f(0, 0.5), f(0, 0.5) + 0.4, u) * (1 - fixd)), 0.35);
    label("search_orders", V(9.0, 3.0, 0.6), "code", A); label("search_customers", V(9.0, 1.3, 0.6), "code", A);
    label("“Where is order 1042?”", V(3.6, 3.4, 0), "code amber", A * S(f(0, 0.4), f(0, 0.4) + 0.5, u));
    label(fixd > 0.5 ? "right tool ✓" : "wrong tool ✗", V(6.8, 3.9, 0), "tag " + (fixd > 0.5 ? "teal" : "red"), A * S(f(0, 0.6), f(0, 0.6) + 0.4, u));
    panel('search_orders:\n  "Searches."\nsearch_customers:\n  "Searches."', A * S(f(0, 0.3), f(0, 0.3) + 0.5, u) * (1 - S(f(1, 0.4), f(1, 0.45), u)), "red");
    panel('search_orders:\n  "Find an order by id or date.\n   Not for people: use\n   search_customers."\nsearch_customers:\n  "Find a customer by name\n   or email. Not for orders."',
      A * S(f(1, 0.45), f(1, 0.5), u), "teal");
    // B · narrow tools (line 2)
    const B = S(lt(2) - 0.2, lt(2) + 0.4, u) * (1 - S(lt(3) - 0.5, lt(3) - 0.1, u));
    const gone = S(f(2, 0.62), f(2, 0.75), u);
    pop(shell, B * (1 - gone));
    label("shell(command): runs anything", V(7.4, 1.8, 0.7), "code red", B * (1 - gone));
    narrow.forEach((b, i) => { const k = S(f(2, 0.75) + i * 0.2, f(2, 0.75) + i * 0.2 + 0.4, u) * B; pop(b, k);
      label(["list_events(day)", "create_event(...)", "cancel_event(id)"][i], V(7.4, 0.6 + i * 0.95, 0.6), "code teal", k); });
    fx("poof", V(7.4, 1.8, 0.3), u, f(2, 0.6), { size: 1.4 });                                          // the do-anything tool is removed
    // C · idempotent (line 3)
    const Cc = S(lt(3) - 0.2, lt(3) + 0.4, u) * (1 - S(lt(4) - 0.5, lt(4) - 0.1, u));
    pop(ev, Cc);
    const h1 = f(3, 0.2), h2 = f(3, 0.55);
    trip(k1, u, h1, 0.9, [V(4.2, 1.4, 0), V(8.2, 1.4, 0)]); trip(k2, u, h2, 0.9, [V(4.2, 1.4, 0), V(8.2, 1.4, 0)]);
    const done = S(h1 + 0.9, h1 + 1.2, u);
    tint(ev, colLerp(C.blue, C.dim, done), 0.35);
    label("event 42", V(9.6, 1.4, 0.6), "", Cc);
    label("cancel_event(42)", V(4.4, 2.4, 0), "code amber", Cc * S(h1 - 0.3, h1, u));
    label("call 1 → cancelled", V(9.6, 2.6, 0), "small", Cc * S(h1 + 0.9, h1 + 1.3, u));
    label("call 2 → still cancelled · same result", V(8.6, 3.3, 0), "tag teal", Cc * S(h2 + 0.9, h2 + 1.3, u));
    fx("spark", V(8.4, 1.4, 0.3), u, h1 + 0.9, { size: 0.8 }); fx("spark", V(8.4, 1.4, 0.3), u, h2 + 0.9, { size: 0.8 });
    // D · confirm side effects (line 4)
    const D = S(lt(4) - 0.2, lt(4) + 0.4, u);
    pop(draft, D * S(f(4, 0.15), f(4, 0.15) + 0.5, u)); pop(P, D); pop(gate, D); pop(out, D);
    const ok = S(f(4, 0.68), f(4, 0.68) + 0.4, u); tint(gate, colLerp(C.grey, C.teal, ok), 0.6 + 0.4 * ok);
    trip(sendp, u, f(4, 0.78), 1.4, [V(4.6, 1.3, 0.6), V(7.6, 1.3, -0.6), V(10.6, 1.3, -0.6)], true);
    if (u < f(4, 0.78)) sendp.visible = false;
    label("draft_email → a draft · nothing sent", V(4.6, 2.3, 0.6), "code", D * S(f(4, 0.2), f(4, 0.2) + 0.5, u));
    label("user confirms ✓", V(7.6, 3.2, 0), "tag teal", D * ok);
    label("send", V(10.6, -0.35, 0.4), "small teal", D);
    fx("sparkle", V(10.6, 1.6, -0.6), u, f(4, 0.78) + 1.4, { size: 0.9, pal: "teal" });
    keyTag("Confirm irreversible actions", S(f(4, 0.85), f(4, 0.85) + 0.8, u), "amber");
  } };
})();

lessonRun({
  course: "AI engineering", n: 11, title: "Tool use and function calling", color: C.violet,
  takeaway: "The model proposes; your code checks, runs, and reports errors back.",
  beats: [
    { t: "How a tool call works", scene: FILM[11] },
    { t: "Check every call", scene: B2 },
    { t: "Errors go back", scene: B3 },
    { t: "Design safe tools", scene: B4 },
  ],
});
