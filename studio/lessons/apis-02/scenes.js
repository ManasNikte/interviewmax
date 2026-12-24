// Lesson video apis-02 · Request lifecycle. Beat 1 reuses the film's lifecycle scene; beats 2-5 cover what the quiz,
// exercises, assignment and code problem test. Every frame is a pure function of (u, lt).
import { THREE, C, S, V, lerp, win, clamp, mat, glow, box, cell, at, glassBox, setOpacity, pop, tint, colLerp, server, dbCyl, packet,
  label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, laptop, envelope, fly, above, evenly, link } from "../../kits/apis/kit.js";

const DEF = (u) => camKeys(u, [[0, V(2.5, 5, 16), V(2.5, 2, 0)]], 0.4);
// a bar that grows from x0 to the right: k = 0..1 of its full width w
const bar = (b, x0, y, z, w, k) => { b.scale.x = Math.max(0.001, k); b.position.set(x0 + (w * k) / 2, y, z); b.visible = k > 0.002; };

// 2 · Cold and warm: the round trips before the first request byte
const B2 = (() => {
  const g = new THREE.Group(); const X0 = -3, PX = 0.06;   // 0.06 world units per ms
  const SEG = [["DNS ~20 ms", 20, C.violet], ["TCP · 1 RTT", 50, C.blue], ["TLS 1.3 · 1 RTT", 50, C.teal], ["request", 50, C.amber]];
  const cold = SEG.map(([, ms, c]) => { const b = cell(c, ms * PX, 0.6, 0.9, 0.45); g.add(b); return b; });
  const t12 = cell(C.red, 50 * PX, 0.6, 0.9, 0.3); g.add(t12);
  const warm = cell(C.amber, 50 * PX, 0.6, 0.9, 0.45); g.add(warm);
  const lap = laptop(C.blue, 0.6); at(lap, -5.6, 0.2, 0.6); g.add(lap);
  return { group: g, update(u, lt) {
    DEF(u);
    // cold: each segment grows in turn
    const T = [lt(1) - 0.6, lt(1) + 0.4, lt(1) + 2.0, lt(1) + 3.6];
    const YC = 2.6, q = S(lt(3) + 6.5, lt(3) + 7.5, u);   // HTTP/3 (QUIC): TCP + TLS merge into one round trip
    const ex = win(lt(1) + 5.2, lt(2) - 0.2, u);            // TLS 1.2 needs one more round trip
    const segs = [[cold[0], "DNS ~20 ms", 20, S(T[0], T[0] + 0.8, u), ""], [cold[1], q > 0.5 ? "QUIC · 1 RTT" : "TCP · 1 RTT", 50, S(T[1], T[1] + 0.8, u), q > 0.5 ? "teal" : ""],
      [cold[2], "TLS 1.3 · 1 RTT", 50, S(T[2], T[2] + 0.8, u) * (1 - q), ""], [t12, "+1 RTT (TLS 1.2)", 50, ex, "red"], [cold[3], "request", 50, S(T[3], T[3] + 0.8, u), ""]];
    let x = X0;
    segs.forEach(([b, s, ms, k, cls], i) => { bar(b, x, YC, 0, ms * PX, k); label(s, V(x + ms * PX * k / 2, YC + (i === 3 ? -0.75 : 0.75), 0.3), "small " + cls, k); x += ms * PX * k; });
    tint(cold[1], colLerp(C.blue, C.green, q));
    label("cold", V(X0 - 1.1, YC, 0), "tag blue", S(lt(0) + 1, lt(0) + 1.6, u));
    label("warm", V(X0 - 1.1, 0.8, 0), "tag amber", S(lt(2) + 0.3, lt(2) + 0.9, u));
    bar(warm, X0, 0.8, 0, 50 * PX, S(lt(2) + 3.4, lt(2) + 4.2, u));
    label("request", V(X0 + 1.5, 1.55, 0), "small", S(lt(2) + 3.6, lt(2) + 4.2, u));
    label("setup: 20 + 50 + 50 = 120 ms", V(5.0, 4.4, 0), "code blue", S(lt(2) + 1.2, lt(2) + 1.8, u) * (1 - S(lt(3) + 6.3, lt(3) + 6.8, u)));
    label("QUIC: 20 + 50 = 70 ms", V(5.0, 4.4, 0), "code teal", S(lt(3) + 7.0, lt(3) + 7.6, u));
    label("setup: 0 ms · same connection", V(3.6, 0.8, 0.3), "code amber", S(lt(2) + 4.0, lt(2) + 4.6, u));
    label("2 RTT before the first byte", V(2.3, YC + 1.5, 0), "tag teal", S(lt(1) + 4.0, lt(1) + 4.6, u) * (1 - S(lt(2) + 0.8, lt(2) + 1.2, u)));
    label("first call after opening the app", V(-1.0, 4.4, 0), "small", S(lt(3), lt(3) + 0.6, u));
    label("keep-alive · HTTP/2: reuse it", V(3.6, -0.2, 0.6), "tag teal", S(lt(3) + 3.6, lt(3) + 4.2, u));
    keyTag("Cold: DNS + TCP + TLS · warm: none", S(lt(2) + 4.8, lt(2) + 5.6, u), "teal");
  } };
})();

// 3 · The server side: a chain of hops, the gateway rejects bad traffic, one request id through every hop
const B3 = (() => {
  const g = new THREE.Group();
  const HX = [-6.5, -3.6, -0.8, 2.0, 4.8, 7.6];
  const NM = ["client", "load balancer", "gateway", "middleware", "handler", "database"];
  const LOG = ["", "lb  r-7f3a  1 ms", "gw  r-7f3a  auth ✓", "mw  r-7f3a  parsed", "h  r-7f3a  200", "db  r-7f3a  4 ms"];
  const lap = laptop(C.blue, 0.7); at(lap, HX[0], 0, 0); g.add(lap);
  const lb = cell(C.violet, 1.2, 1.2, 1.2, 0.5); at(lb, HX[1], 0.9, 0); g.add(lb);
  const gw = glassBox(0.35, 2.6, 2.2, C.amber, 0.2); at(gw, HX[2], 1.3, 0); g.add(gw);
  const mw = cell(C.blue, 1.3, 1.0, 1.2, 0.4); at(mw, HX[3], 0.8, 0); g.add(mw);
  const hd = server(); at(hd, HX[4], 0, 0); g.add(hd);
  const db = dbCyl(C.blue, 0.65, 1.2); at(db, HX[5], 0, 0); g.add(db);
  link(g, HX.slice(0, 5).map((x, i) => V(x + (i ? 0 : 0.6), 1.5, 0)).concat([V(HX[5], 1.5, 0)]));
  const req = packet(C.amber, 0.45), bad = packet(C.red, 0.45); g.add(req, bad);
  const hp = (i) => V(HX[i], 2.3, 0);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0.5, 5.5, 17), V(0.5, 1.6, 0)]], 0.4);
    // the good request hops along the chain, waiting at the gateway while it checks
    const T = [lt(1) + 0.2, lt(1) + 1.8, lt(1) + 8.6, lt(1) + 10.2, lt(1) + 11.6];   // departure from hop i
    NM.forEach((s, i) => label(s, V(HX[i], -0.55, 1.0), "small", i === 0 ? S(0.6, 1.2, u) : S(T[i - 1] + 0.3, T[i - 1] + 0.8, u)));
    let p = hp(0);
    for (let i = 1; i < 6; i++) if (u >= T[i - 1]) p = hp(i - 1).lerp(hp(i), S(T[i - 1], T[i - 1] + 0.7, u));
    req.position.copy(p); pop(req, S(T[0] - 0.3, T[0], u) * (1 - S(lt(2) - 0.3, lt(2), u)));
    const gwOn = win(T[1] + 0.6, T[2] + 0.2, u, 0.2);
    label("who are you? · rate limit", V(HX[2], 3.4, 0), "tag amber", gwOn);
    // bad traffic stops at the gateway
    const b0 = lt(1) + 5.4, bk = S(b0 + 1.4, b0 + 2.2, u);
    bad.position.copy(hp(0).clone().lerp(hp(2).add(V(-0.3, 0, 0)), S(b0, b0 + 1.4, u))).add(V(-bk * 2.5, 0, 0));
    pop(bad, S(b0 - 0.2, b0, u) * (1 - S(b0 + 2.2, b0 + 2.6, u)));
    label("no token · 401", above(bad, 0.5), "code red", bad.visible ? 1 : 0);
    fx("boom", V(HX[2] - 0.3, 2.3, 0), u, b0 + 1.4, { size: 0.8 });   // rejected at the edge
    tint(gw, colLerp(C.amber, C.red, win(b0 + 1.3, b0 + 2.4, u, 0.3)), 0.5);
    label("handler never sees it", V(HX[4], 3.4, 0), "tag teal", win(b0 + 1.8, T[2] - 0.2, u));
    // the request id, created at the edge, rides through every hop and lands in every log line
    const r0 = lt(2) + 0.4;
    label("X-Request-Id: r-7f3a", V(HX[1], 3.4, 0), "code violet", S(r0, r0 + 0.6, u));
    const R = evenly(r0 + 0.8, r0 + 3.6, 5);
    LOG.forEach((s, i) => { if (i) label(s, V(HX[i], -1.2 - (i % 2) * 0.55, 1.0), "code violet", S(R[i - 1], R[i - 1] + 0.4, u)); });
    label("search r-7f3a → the whole journey", V(0.5, 4.3, 0), "tag violet", S(r0 + 4.2, r0 + 4.9, u));
    keyTag("Auth and limits at the edge", S(b0 + 2.2, b0 + 3.0, u), "amber");
  } };
})();

// 4 · Timeouts at every hop: an outer caller gives up, the inner call keeps working; fix: shorter inner timeouts
const B4 = (() => {
  const g = new THREE.Group(); const SX = [-4, 2, 8];
  const svs = SX.map((x) => { const s = server(); at(s, x, 0, 0); g.add(s); return s; });
  link(g, [V(-3.4, 1.2, 0), V(1.4, 1.2, 0)]); link(g, [V(2.6, 1.2, 0), V(7.4, 1.2, 0)]);
  const bA = cell(C.amber, 1, 0.3, 0.4, 0.6), bB = cell(C.amber, 1, 0.3, 0.4, 0.6); g.add(bA, bB);
  const tA = box(0.05, 0.6, 0.05, glow(C.white, 0.8), 0), tB = box(0.05, 0.6, 0.05, glow(C.white, 0.8), 0); g.add(tA, tB);
  const pile = [0, 1, 2, 3, 4].map(() => { const p = packet(C.red, 0.36); g.add(p); return p; });
  const err = envelope(C.teal, 0.6); g.add(err);
  const U = 1.0;   // world units per simulated second
  return { group: g, update(u, lt) {
    DEF(u);
    ["A", "B", "C"].forEach((s, i) => label(s, V(SX[i], 2.4, 0), "num", S(0.5, 1.1, u)));
    const fix = S(lt(2) - 0.2, lt(2) + 0.3, u);
    // first run: simulated clock
    const sim = clamp((u - (lt(1) + 0.4)) * 0.75, 0, 5);
    const sim2 = clamp((u - (lt(2) + 1.6)) * 0.75, 0, 2.2);
    const s = fix > 0.5 ? sim2 : sim, lim = fix > 0.5 ? 1.5 : 5;
    const show = S(lt(0) + 2.0, lt(0) + 2.6, u);
    bar(bA, -3.4, 3.3, 0, 1, Math.max(0.001, Math.min(s, fix > 0.5 ? 1.875 : 2) * U) * show);
    bar(bB, 2.6, 3.3, 0, 1, Math.max(0.001, Math.min(s, lim) * U) * show);
    tA.position.set(-3.4 + 2 * U, 3.3, 0); tB.position.set(2.6 + lim * U, 3.3, 0); pop(tA, show); pop(tB, show);
    label("timeout 2 s", V(-3.4 + 2 * U, 3.95, 0), "small", show);
    label(fix > 0.5 ? "timeout 1.5 s" : "timeout 5 s", V(2.6 + lim * U, 3.95, 0), "small " + (fix > 0.5 ? "teal" : ""), show);
    const aGone = s >= 2 && fix < 0.5;
    tint(bA, aGone ? C.red : fix > 0.5 && s >= 1.875 ? C.teal : C.amber); tint(bB, fix > 0.5 ? (s >= 1.5 ? C.teal : C.amber) : s >= 2 ? C.red : C.amber);
    label(`t = ${s.toFixed(1)} s`, V(2.0, 4.6, 0), "code", S(lt(1) + 0.2, lt(1) + 0.6, u));
    label("C is slow…", V(8, -0.55, 1), "small red", S(lt(1), lt(1) + 0.6, u) * (1 - fix));
    label("A gave up", V(-4, -0.55, 1), "tag red", aGone ? 1 : 0);
    label("B still waiting · wasted work", V(4.8, 2.5, 0.4), "tag red", s > 2.1 && fix < 0.5 ? 1 : 0);
    // pile-up of abandoned requests at B
    pile.forEach((p, i) => { const k = S(lt(1) + 4.6 + i * 0.4, lt(1) + 4.9 + i * 0.4, u) * (1 - fix); at(p, 2.9 + (i % 3) * 0.42, 0.3 + Math.floor(i / 3) * 0.4, 1.0); pop(p, k); });
    fx("fire", V(2, 0.2, 0.8), u, lt(1) + 5.0, { until: lt(2), w: 22 });   // B overloads with requests nobody is waiting for
    // fixed: B gives up at 1.5 s and answers A before A's own deadline
    const ea = fly(err, u, [V(1.4, 1.6, 0), V(-1, 2.3, 0), V(-3.4, 1.6, 0)], lt(2) + 1.6 + 1.5 / 0.75, lt(2) + 1.6 + 1.5 / 0.75 + 0.5, 1.5);
    label("504 at 1.5 s · A can react", above(err, 0.55), "code teal", ea);
    fx("sparkle", V(-4, 2.0, 0), u, lt(2) + 1.6 + 1.5 / 0.75 + 0.5, { pal: "teal", size: 1.1 });
    keyTag("Inner timeout < outer timeout", S(lt(2) + 0.8, lt(2) + 1.6, u), "teal");
  } };
})();

// 5 · The raw message: start line, headers, blank line, body; parsing it
const B5 = (() => {
  const g = new THREE.Group();
  const env = envelope(C.amber, 1.6); at(env, 8.4, 0.9, 0); g.add(env);
  const RAW = [["POST /orders?src=app&debug HTTP/1.1", "amber"], ["Host: api.shop.com", "blue"], ["Accept: text/html", "blue"], ["Accept: text/plain", "blue"],
    ["Content-Type: application/json", "blue"], ["", "dim"], ['{"note": "a:b"}', "teal"]];
  const OUT = [['method   "POST"', 0, 1], ['path     "/orders"', 0, 3], ['query    { src: "app", debug: "" }', 0, 3], ['version  "HTTP/1.1"', 0, 1],
    ['host     "api.shop.com"', 1, 3], ['accept   "text/html, text/plain"', 2, 4], ['content-type  "application/json"', 4, 3], ['body     \'{"note": "a:b"}\'', 6, 2]];
  const Y = (i) => 290 + i * 54, OY = (j) => 300 + j * 52;
  return { group: g, update(u, lt) {
    DEF(u);
    env.rotation.y = Math.sin(u * 0.6) * 0.25; pop(env, S(0.3, 1.0, u) * (1 - S(lt(1) - 0.2, lt(1) + 0.4, u)));
    label("on the wire: plain text", V(8.4, 2.6, 0), "small", S(lt(0) + 1.2, lt(0) + 1.8, u) * (1 - S(lt(1) - 0.2, lt(1) + 0.4, u)));
    const R = [lt(1) + 0.6, lt(1) + 3.2, lt(1) + 3.6, lt(1) + 4.0, lt(1) + 4.4, lt(1) + 5.6, lt(1) + 6.6];
    const hi = (i) => i === 0 ? win(lt(1) + 0.6, lt(1) + 3.0, u, 0.3) : i === 5 ? win(lt(2) + 0.5, (lt(2) + 3.0) - 0.3, u, 0.3) : 0;
    RAW.forEach(([s, c], i) => screenLabel(s === "" ? "(empty line)  \\r\\n\\r\\n" : s + "  \\r\\n", 110, Y(i), "code " + (hi(i) > 0.5 ? "amber" : c), S(R[i], R[i] + 0.4, u)));
    ["start line", "headers", "", "", "", "blank line", "body"].forEach((s, i) => { if (s) screenLabel("← " + s, 760, Y(i) + 8, "small " + RAW[i][1], S(R[i] + 0.3, R[i] + 0.8, u) * (1 - S(lt(2) - 0.3, lt(2), u))); });
    screenLabel("✂ split head | body here", 760, Y(5) + 8, "tag red", S(lt(2) + 0.6, lt(2) + 1.2, u));
    // parsing: each field flies from its raw line to its slot on the right
    const P = [(lt(2) + 3.0) + 0.3, (lt(2) + 3.0) + 0.9, (lt(2) + 3.0) + 1.5, (lt(2) + 3.0) + 2.1, (lt(2) + 3.0) + 3.0, lt(3) + 2.6, (lt(2) + 3.0) + 3.6, lt(2) + 1.6];
    OUT.forEach(([s, src, c], j) => {
      const k = S(P[j], P[j] + 0.8, u), x = lerp(150, 1120, k), y = lerp(Y(src), OY(j), k);
      const cls = (j === 2 && win(lt(3) + 0.2, lt(3) + 2.4, u, 0.3) > 0.5) || (j === 5 && u > lt(3) + 2.6) ? "amber" : ["", "amber", "violet", "teal", "blue"][c];
      screenLabel(s, x, y, "code " + cls, S(P[j] - 0.1, P[j] + 0.2, u));
    });
    screenLabel("split at the first ? / : / =", 1120, OY(8) + 20, "tag teal", S((lt(2) + 3.0) + 4.0, (lt(2) + 3.0) + 4.6, u));
    keyTag("Split at the first blank line", S(lt(2) + 1.4, lt(2) + 2.2, u), "amber");
  } };
})();

lessonRun({
  course: "APIs", n: 2, title: "Request lifecycle", color: C.teal,
  takeaway: "Reuse warm connections, guard the edge, trace every hop, and keep inner timeouts shorter.",
  beats: [
    { t: "One call, end to end", scene: FILM[2] },
    { t: "Cold and warm", scene: B2 },
    { t: "The server side", scene: B3 },
    { t: "Timeouts at every hop", scene: B4 },
    { t: "The raw message", scene: B5 },
  ],
});
