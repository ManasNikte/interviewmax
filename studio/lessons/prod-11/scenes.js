// Lesson video prod-11 · WebSockets. Beat 1 reuses the film's WebSockets scene; beats 2-5 cover the handshake headers,
// rooms across servers, heartbeats + reaping, and when SSE or polling is the better tool. Every frame is a pure function of (u, lt).
import { THREE, C, S, V, win, glow, setOpacity, tint, colLerp, label, screenLabel, keyTag, camKeys, fx, tube, server, packet, pad, dbCyl, pop } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, laptop, gate, gateTint, fly, stream, pool, orb } from "../../kits/prod/kit.js";

const panel = (txt, a, cls = "") => screenLabel(txt, 110, 290, "panel " + cls, a);
const bend = (a, b, h = 0.5) => [a, a.clone().lerp(b, 0.5).add(V(0, h, 0)), b];
const pipe = (g, a, b, col = C.violet, r = 0.08, h = 0.5) => { const t = tube(bend(a, b, h), r, col, { ei: 0.7, op: 0.45 }); g.add(t); return t; };

// 2 · The handshake: GET + Upgrade + key → 101 + Accept; 426 for plain requests; frames both ways; proxies must allow it
const B2 = (() => {
  const g = new THREE.Group();
  const lap = laptop(C.blue); at3(lap, 2.6, 0, 0); g.add(lap);
  const sv = server(C.violet, 1.4, 2.3, 1.4); at3(sv, 9.0, 0, 0); g.add(sv); g.add(at3(pad(2.4, 2.4), 9.0, 0, 0));
  const gt = gate(C.glass, 1.6, 2.5, 0.3); gt.rotation.y = Math.PI / 2; at3(gt, 5.8, 0, 0); g.add(gt);
  const CP = V(3.1, 0.95, 0), SP = V(8.3, 1.2, 0);
  const tb = pipe(g, CP, SP, C.violet, 0.1, 0.5);
  const req = packet(C.amber, 0.38), res = packet(C.teal, 0.38), plain = packet(C.grey, 0.32); g.add(req, res, plain);
  const fr = pool(g, 8, C.pink, 0.2);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(4.2, 6.2, 13.5), V(3.8, 1.0, 0)], [lt(4) - 0.4, V(4.6, 7.2, 13.5), V(4.2, 1.2, 0), 3]], 0.6);
    const rq = lt(0) + 0.9, rs = lt(1) + 0.6, pl = lt(2) + 0.4, op = S(lt(3) - 0.2, lt(3) + 0.6, u);
    fly(req, bend(CP, SP), (u - rq) / 1.8);
    fly(res, bend(SP, CP), (u - rs) / 1.6);
    fly(plain, [CP, V(5.4, 1.1, 0), CP], (u - pl) / 2.2);
    setOpacity(tb, 0.15 + 0.85 * op);
    stream(fr, u, lt(3) + 0.8, lt(4) + 6, 0.45, 1.2, (m) => ({ pts: m % 2 ? bend(SP, CP) : bend(CP, SP), color: m % 2 ? C.teal : C.pink, smooth: true }));
    const px = S(lt(4) + 0.2, lt(4) + 0.8, u); gateTint(gt, colLerp(C.glass, C.amber, px));
    panel("GET /chat HTTP/1.1\nHost: example.com\nUpgrade: websocket\nConnection: Upgrade\nSec-WebSocket-Key: dGhl…==", S(lt(0) - 0.3, lt(0) + 0.4, u) * (1 - S(lt(1) - 0.3, lt(1) + 0.2, u)), "amber");
    panel("HTTP/1.1 101 Switching Protocols\nUpgrade: websocket\nConnection: Upgrade\nSec-WebSocket-Accept: s3pP…=", S(lt(1) - 0.2, lt(1) + 0.4, u) * (1 - S(lt(2) - 0.3, lt(2) + 0.2, u)), "teal");
    panel("GET /chat HTTP/1.1      (no Upgrade)\n→ 426 Upgrade Required", S(lt(2) - 0.2, lt(2) + 0.4, u) * (1 - S(lt(3) - 0.3, lt(3) + 0.2, u)), "red");
    label("client", V(2.6, 2.0, 0.4), "tag blue", S(0.6, 1.2, u));
    label("server", V(9.0, 3.1, 0), "tag violet", S(0.6, 1.2, u));
    label("Upgrade + Key", req.position.clone().add(V(0, 0.6, 0)), "code amber", req.visible ? 1 : 0);
    label("101 + Accept", res.position.clone().add(V(0, 0.6, 0)), "code teal", res.visible ? 1 : 0);
    label("426", V(5.0, 2.0, 0), "code red", win(pl + 0.9, pl + 2.6, u, 0.2));
    label("same TCP connection · frames both ways", V(5.8, 3.4, 0), "tag violet", S(lt(3) + 0.4, lt(3) + 1.0, u) * (1 - S(lt(4) - 0.2, lt(4) + 0.2, u)));
    label("frame header: 2–14 bytes, no HTTP headers", V(5.8, -0.5, 1.2), "small", S(lt(3) + 2.4, lt(3) + 3.0, u) * (1 - px));
    label("proxy / LB: allow Upgrade · long idle timeout", V(5.8, 3.4, 0), "tag amber", S(lt(4) + 0.3, lt(4) + 0.8, u));
    label("deploy: drain connections", V(5.8, -0.5, 1.2), "small amber", S(lt(4) + 3.6, lt(4) + 4.2, u));
    fx("spark", SP, u, rq + 1.8, { size: 1.0 });
    fx("boom", V(5.4, 1.1, 0), u, pl + 1.0, { size: 0.8, pal: "smoke" });
    keyTag("101 Switching Protocols", S(lt(1) + 2.4, lt(1) + 3.2, u), "teal");
  } };
})();
function at3(o, x, y, z) { o.position.set(x, y, z); return o; }

// 3 · Rooms across servers: each server knows only its own sockets; a broker fans out, each server delivers locally
const B3 = (() => {
  const g = new THREE.Group();
  const SA = V(-3.6, 0, -1.6), SB = V(4.6, 0, -1.6), BR = V(0.5, 0, -4.4);
  const A = server(C.violet, 1.3, 2.1, 1.3); A.position.copy(SA); g.add(A);
  const B = server(C.violet, 1.3, 2.1, 1.3); B.position.copy(SB); g.add(B);
  const br = dbCyl(C.red, 0.85, 1.4); br.position.copy(BR); g.add(br);
  const CL = [V(-6.0, 0, 2.6), V(-1.6, 0, 2.6), V(4.6, 0, 2.6)], SRV = [0, 0, 1];
  const NM = ["Ana", "Raj", "Li"];
  const laps = CL.map((p) => { const l = laptop(C.blue); l.position.copy(p); l.scale.setScalar(0.8); g.add(l); return l; });
  const cp = (i) => CL[i].clone().add(V(0, 0.9, -0.3)), sp = (i) => (SRV[i] ? SB : SA).clone().add(V(0, 1.1, 0.6));
  CL.forEach((_, i) => pipe(g, cp(i), sp(i), C.violet, 0.06, 0.4));
  const top = (p) => p.clone().add(V(0, 1.6, 0));
  pipe(g, SA.clone().add(V(0.5, 1.4, -0.4)), BR.clone().add(V(-0.6, 1.0, 0)), C.red, 0.05, 0.4);
  pipe(g, SB.clone().add(V(-0.5, 1.4, -0.4)), BR.clone().add(V(0.6, 1.0, 0)), C.red, 0.05, 0.4);
  const m1 = packet(C.pink, 0.32), m2 = packet(C.pink, 0.32), m3 = packet(C.pink, 0.32), m4 = packet(C.pink, 0.32), m5 = packet(C.pink, 0.32); g.add(m1, m2, m3, m4, m5);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0.4, 9.5, 15.5), V(0.4, 0.6, -0.4)]], 0.5);
    const room = S(lt(1) + 0.4, lt(1) + 1.0, u);
    const s0 = lt(2) + 0.6, f0 = lt(3) + 1.2;
    fly(m1, bend(cp(0), sp(0)), (u - s0) / 1.0);
    fly(m2, bend(sp(1), cp(1)), (u - s0 - 1.2) / 1.0);
    const aUp = SA.clone().add(V(0.5, 1.4, -0.4)), bUp = SB.clone().add(V(-0.5, 1.4, -0.4));
    fly(m3, bend(aUp, BR.clone().add(V(-0.6, 1.0, 0)), 0.4), (u - f0) / 1.0);
    fly(m4, bend(BR.clone().add(V(0.6, 1.0, 0)), bUp, 0.4), (u - f0 - 1.6) / 1.0);
    fly(m5, bend(sp(2), cp(2)), (u - f0 - 2.8) / 1.0);
    laps.forEach((l, i) => { const hit = (i === 1 && win(s0 + 2.2, s0 + 3.4, u, 0.2)) || (i === 2 && win(f0 + 3.8, f0 + 5.4, u, 0.2)); l.userData.scr.material.emissiveIntensity = 0.3 + (hit ? 0.7 : 0); });
    label("server A", top(SA).add(V(0, 0.9, 0)), "tag violet", S(0.6, 1.2, u));
    label("server B", top(SB).add(V(0, 0.9, 0)), "tag violet", S(0.6, 1.2, u));
    label("Redis pub/sub", BR.clone().add(V(0, 2.1, 0)), "tag red", S(lt(3) + 0.3, lt(3) + 0.9, u));
    NM.forEach((n, i) => label(n, CL[i].clone().add(V(0, -0.2, 1.1)), "small", S(lt(1) - 0.2, lt(1) + 0.4, u)));
    [0, 1, 2].forEach((i) => label("general", CL[i].clone().add(V(0, 1.9, 0)), "tag teal", room * (1 - S(s0 + 2.4, s0 + 2.8, u) * (i === 2 ? 1 : 0) + S(f0 + 3.6, f0 + 4.0, u) * (i === 2 ? 1 : 0))));
    label("\"hi\"", m1.position.clone().add(V(0, 0.5, 0)), "code", m1.visible ? 1 : 0);
    label("A knows only Ana, Raj", top(SA).add(V(0, 1.6, 0)), "small", win(s0 + 1.2, lt(3) + 0.4, u, 0.3));
    label("Li: nothing ✗", CL[2].clone().add(V(0, 1.9, 0.8)), "tag red", win(s0 + 2.8, f0 + 3.6, u, 0.3));
    label("publish", aUp.clone().lerp(BR, 0.5).add(V(-0.6, 1.0, 0)), "small red", win(f0, f0 + 1.6, u, 0.2));
    label("B delivers to its local members", top(SB).add(V(0, 1.6, 0)), "small teal", S(f0 + 2.6, f0 + 3.2, u));
    label("send → 2 received (not Ana)", CL[0].clone().add(V(0.4, 1.9, 0.8)), "tag amber", S(f0 + 5.4, f0 + 6.0, u));
    fx("ring", BR.clone().add(V(0, 1.2, 0)), u, f0 + 1.0, { flat: 0.4, pal: "arcane", size: 1.3 });
    fx("sparkle", cp(2).add(V(0, 0.4, 0)), u, f0 + 3.8, { pal: "teal", size: 1.1 });
    keyTag("Publish to a broker, deliver locally", S(lt(3) + 5.0, lt(3) + 5.8, u), "teal");
  } };
})();

// 4 · Heartbeats: a silent death, pings + timeout, reap first then act, reconnect with backoff
const B4 = (() => {
  const g = new THREE.Group();
  const SV = V(8.2, 0, 0); const sv = server(C.violet, 1.4, 2.3, 1.4); sv.position.copy(SV); g.add(sv); g.add(at3(pad(2.4, 2.4), 8.2, 0, 0));
  const CZ = [-2.8, 0, 2.8]; const NM = ["Ana", "Raj", "Li"];
  const laps = CZ.map((z) => { const l = laptop(C.blue); at3(l, 2.4, 0, z); l.scale.setScalar(0.85); g.add(l); return l; });
  const cp = (i) => V(2.9, 0.85, CZ[i]), sp = (i) => V(7.5, 1.2, CZ[i] * 0.25);
  const pipes = CZ.map((_, i) => pipe(g, cp(i), sp(i), C.violet, 0.08, 0.4));
  const pings = CZ.map(() => { const o = orb(C.teal, 0.13); g.add(o); return o; });
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(4.6, 8.0, 14.5), V(4.6, 0.8, 0.2)]], 0.5);
    const lid = S(lt(0) + 2.0, lt(0) + 3.0, u), back = S(lt(3) + 3.0, lt(3) + 4.2, u);
    const scr = laps[2].userData.scr; scr.rotation.x = -0.22 - 1.3 * lid * (1 - back); scr.position.y = 0.68 - 0.5 * lid * (1 - back); scr.position.z = -0.62 + 0.45 * lid * (1 - back);
    // simulated clock: t = 0 → 30 s across line 2 (last heard at 0)
    const c0 = lt(1) + 2.0, c1 = c0 + 5.0, sim = Math.max(0, Math.min(30, (u - c0) / (c1 - c0) * 30));
    const dead = S(c1, c1 + 0.4, u);
    pipes.forEach((p, i) => setOpacity(p, i === 2 ? (1 - dead) * 0.9 + back * 0.9 * S(lt(3) + 4.2, lt(3) + 4.8, u) : 0.9));
    tint(pipes[2], colLerp(C.violet, C.red, S((lt(0) + 3.5), (lt(0) + 3.5) + 0.8, u) * (1 - back)), 0.7);
    pings.forEach((o, i) => { const k = ((u - lt(1) - 0.2 - i * 0.3) % 1.7) / 1.7; const on = u > lt(1) + 0.2 && u < lt(3) + 6; const ret = i !== 2 || back > 0.9; fly(o, ret ? [sp(i), cp(i), sp(i)] : [sp(i), cp(i)], on && (i !== 2 || u < c1 || back > 0.9) ? (ret ? k : k * 2) : -1); });
    label("server", V(8.2, 3.1, 0), "tag violet", S(0.6, 1.2, u));
    NM.forEach((n, i) => label(n, V(1.2, 0.4, CZ[i] + 0.4), "small", S(0.6, 1.2, u)));
    label("lid closed · no FIN", V(2.4, 2.1, 2.8), "tag red", win(lt(0) + 3.0, lt(1) + 1.6, u, 0.3));
    label("socket still \"open\" · holds memory", V(5.2, 2.6, 2.2), "small red", win((lt(0) + 3.5) + 0.6, lt(1) + 1.6, u, 0.3));
    label("ping every 10 s", V(5.2, 3.2, -1.6), "code teal", S(lt(1) + 0.6, lt(1) + 1.2, u) * (1 - S(lt(2) - 0.3, lt(2), u)));
    label(`Li · last pong 0 s · now ${Math.round(sim)} s`, V(2.4, 2.1, 2.8), sim >= 30 ? "tag red" : "tag amber", S(c0 - 0.4, c0, u) * (1 - S(lt(2) + 0.2, lt(2) + 0.6, u)));
    label("30 − 0 ≥ 30 → dead", V(5.2, 1.9, 3.4), "code red", S(c1, c1 + 0.5, u) * (1 - S(lt(3) - 0.3, lt(3), u)));
    panel("on every event at time t:\n  for c in conns:\n    if t - lastSeen[c] >= 30:\n      remove c from every room\n  then act on the event", S(lt(2) - 0.3, lt(2) + 0.4, u) * (1 - S(lt(3) - 0.3, lt(3) + 0.2, u)), "teal");
    label("Li removed from room \"general\"", V(5.2, 1.9, 3.4), "small teal", S(lt(2) + 2.0, lt(2) + 2.6, u) * (1 - S(lt(3) - 0.3, lt(3), u)));
    label("pings keep idle proxies open", V(5.2, 3.2, -1.6), "small teal", S(lt(3) + 0.4, lt(3) + 1.0, u));
    label("reconnect: 1 s, 2 s, 4 s + jitter → rejoin", V(2.4, 2.1, 2.8), "tag teal", S(lt(3) + 2.4, lt(3) + 3.0, u));
    fx("poof", cp(2).lerp(sp(2), 0.5).add(V(0, 0.4, 0)), u, c1, { size: 1.2 });
    fx("spawn", cp(2).lerp(sp(2), 0.5).add(V(0, 0.4, 0)), u, lt(3) + 4.2, { size: 1.1, pal: "teal" });
    keyTag("No pong within timeout → close", S(c1 + 0.6, c1 + 1.4, u), "amber");
  } };
})();

// 5 · Do you need a WebSocket? Three lanes: SSE (server → client), polling / long polling, WebSocket (both ways)
const B5 = (() => {
  const g = new THREE.Group();
  const LZ = [-3.2, 0, 3.2], CX = -3.6, SX = 5.0;
  LZ.forEach((z) => { const l = laptop(C.blue); at3(l, CX, 0, z); l.scale.setScalar(0.75); g.add(l); const s = server(C.violet, 1.0, 1.6, 1.0); at3(s, SX, 0, z); g.add(s); });
  const cp = (i) => V(CX + 0.6, 0.8, LZ[i]), sp = (i) => V(SX - 0.6, 0.9, LZ[i]);
  const tubes = LZ.map((_, i) => pipe(g, cp(i), sp(i), [C.teal, C.grey, C.violet][i], 0.06, 0.3));
  const sse = pool(g, 5, C.teal, 0.24), pol = pool(g, 4, C.grey, 0.22), ws = pool(g, 6, C.pink, 0.22);
  const held = packet(C.amber, 0.26); g.add(held);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0.8, 10.5, 13.5), V(0.8, 0.4, 0)]], 0.5);
    const a = S(lt(0) - 0.2, lt(0) + 0.5, u), b = S(lt(1) - 0.2, lt(1) + 0.5, u), c = S(lt(2) - 0.2, lt(2) + 0.5, u);
    tubes.forEach((t, i) => setOpacity(t, [a, b, c][i] * 0.8));
    stream(sse, u, lt(0) + 0.6, 999, 0.6, 1.4, () => ({ pts: bend(sp(0), cp(0), 0.3), smooth: true }));
    // plain polling: ask, mostly empty answer
    stream(pol, u, lt(1) + 0.2, lt(1) + 1.4, 0.6, 1.4, () => ({ pts: [cp(1), sp(1), cp(1)] }));
    // long polling: one request held at the server until news, then answered
    const lp = lt(1) + 2.4; const k1 = (u - lp) / 0.7, k2 = (u - lp - 2.0) / 0.8;
    if (k1 > 0 && k1 < 1) fly(held, [cp(1), sp(1)], k1); else if (u >= lp + 0.7 && u < lp + 2.0) { held.visible = true; held.position.copy(sp(1)); tint(held, C.grey, 1); } else fly(held, [sp(1), cp(1)], k2);
    if (u > lp + 1.6) tint(held, C.amber, 1.1);
    stream(ws, u, lt(2) + 0.4, 999, 0.35, 1.2, (m) => ({ pts: m % 2 ? bend(sp(2), cp(2), 0.3) : bend(cp(2), sp(2), 0.3), color: m % 2 ? C.teal : C.pink, smooth: true }));
    label("browser", V(CX - 1.9, 0.4, 0), "small", S(0.6, 1.2, u)); label("server", V(SX + 1.5, 0.4, 0), "small", S(0.6, 1.2, u));
    label("SSE · one way · plain HTTP · auto-reconnect", V(0.7, 1.9, LZ[0]), "tag teal", a);
    label("ticker: $187.20", V(CX - 0.3, 1.6, LZ[0] - 0.8), "code teal", S(lt(0) + 1.4, lt(0) + 2.0, u));
    label("polling: rare updates → fine", V(0.7, 1.9, LZ[1]), "tag dim", b * (1 - S(lp - 0.4, lp, u)));
    label("long polling: held until news", V(0.7, 1.9, LZ[1]), "tag amber", S(lp - 0.2, lp + 0.4, u));
    label("WebSocket · both sides, often", V(0.7, 1.9, LZ[2]), "tag violet", c);
    label("chat · games · live editing", V(0.7, -0.4, LZ[2] + 1.4), "small violet", S(lt(2) + 1.6, lt(2) + 2.2, u));
    fx("zap", sp(1), u, lp + 2.0, { to: cp(1), pal: "elec", size: 0.9 });
    keyTag("Server push only → SSE", S(lt(0) + 4.0, lt(0) + 4.8, u), "teal");
  } };
})();

lessonRun({
  course: "Production", n: 11, title: "WebSockets", color: C.violet,
  takeaway: "Upgrade once, fan out through a broker, ping to find the dead, and use SSE for one-way push.",
  beats: [
    { t: "One open connection", scene: FILM[11] },
    { t: "The handshake", scene: B2 },
    { t: "Rooms across servers", scene: B3 },
    { t: "Heartbeats", scene: B4 },
    { t: "SSE or polling?", scene: B5 },
  ],
});
