// Lesson video prod-12 · Load balancing in practice. Beat 1 reuses the film's load-balancing scene; beats 2-5 cover
// L4 vs L7, least connections, health-check thresholds + draining, sticky sessions and a redundant balancer.
// Every frame is a pure function of (u, lt).
import { THREE, C, S, V, win, mat, cyl, cell, glow, setOpacity, tint, colLerp, label, screenLabel, keyTag, camKeys, fx, pop, dbCyl } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, service, paint, fly, stream, pool, orb, laptop } from "../../kits/prod/kit.js";

const panel = (txt, a, cls = "") => screenLabel(txt, 110, 290, "panel " + cls, a);
const at3 = (o, x, y, z) => { o.position.set(x, y, z); return o; };
function balancer(color = C.violet) {
  const lb = new THREE.Group();
  lb.add(at3(cyl(1.0, 0.4, mat(color, { e: color, ei: 0.5 })), 0, 1.0, 0)); lb.add(at3(cyl(0.5, 0.8, mat(0x1c2a35)), 0, 0.4, 0));
  return lb;
}

// 2 · L4 vs L7: connections vs requests; path routing, TLS termination, retries, headers
const B2 = (() => {
  const g = new THREE.Group();
  const LBP = V(4.6, 0, 0); const lb = balancer(); lb.position.copy(LBP); g.add(lb);
  const SZ = [-3.0, -1.0, 1.0, 3.0], COL = [C.amber, C.amber, C.blue, C.blue];
  const sv = SZ.map((z, i) => { const s = service(COL[i], { w: 1.0, h: 1.4, db: false }); at3(s, 9.6, 0, z); g.add(s); return s; });
  const pk = pool(g, 8, C.grey, 0.26); const rt = pool(g, 2, C.amber, 0.28);
  const CPt = V(3.0, 1.0, 0), HP = V(4.6, 1.2, 0), IP = (i) => V(9.0, 0.8, SZ[i]);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(6.8, 13.0, 10.6), V(6.8, 0.0, -0.4)]], 0.5);
    const L7 = lt(1) + 0.2, R = lt(2) + 0.3;
    stream(pk, u, lt(0) + 0.4, R - 0.5, 0.45, 1.3, (m, ts) => {
      if (ts < L7) return { pts: [CPt, HP, IP(m % 4)], color: C.grey };
      const api = m % 2 === 0; return { pts: [CPt, HP, IP(api ? m % 4 === 0 ? 0 : 1 : m % 4 === 1 ? 2 : 3)], color: api ? C.amber : C.blue };
    });
    // retry: a GET to api-1 fails, the L7 balancer retries it on api-2
    fly(rt[0], [CPt, HP, IP(0)], (u - R) / 1.2); fly(rt[1], [IP(0), HP, IP(1)], (u - R - 1.6) / 1.2);
    paint(sv[0], colLerp(C.amber, C.red, win(R + 1.1, R + 4.0, u, 0.3)));
    tint(lb.children[0], colLerp(C.violet, C.teal, S(L7, L7 + 0.6, u)), 0.5);
    label(u < L7 ? "L4 · sees IP + port only" : "L7 · TLS ends here · reads the request", V(4.6, -0.6, 2.0), "tag " + (u < L7 ? "violet" : "teal"), S(lt(0) + 0.6, lt(0) + 1.2, u));
    label("api pool", V(11.6, 0.4, -2.0), "small amber", S(0.6, 1.2, u)); label("static pool", V(11.6, 0.4, 2.0), "small blue", S(0.6, 1.2, u));
    label("any server: no URL to read", V(6.8, -0.6, 3.6), "small", win(lt(0) + 2.0, L7, u, 0.3));
    panel("GET /api/orders     → api pool\nGET /static/app.js  → static pool", S(L7 + 0.6, L7 + 1.2, u) * (1 - S(R - 0.3, R + 0.2, u)), "teal");
    label("GET failed → retry on api-2", V(6.8, -0.6, -2.4), "code amber", S(R + 1.4, R + 2.0, u));
    label("+ X-Forwarded-For header", V(6.8, -0.6, 3.6), "small", S(R + 3.0, R + 3.6, u));
    label("more CPU per request", V(4.6, -0.6, 3.0), "small amber", S(R + 4.0, R + 4.6, u));
    fx("boom", IP(0).clone().add(V(0, 0.8, 0)), u, R + 1.2, { size: 0.8, pal: "smoke" });
    fx("spark", IP(1).clone().add(V(0, 0.6, 0)), u, R + 2.8, { size: 0.9 });
    keyTag("Path routing needs layer 7", S(L7 + 3.0, L7 + 3.8, u), "teal");
  } };
})();

// shared 3-server stage for beats 3-5: clients → balancer → s1, s2, s3 (each with a stack of open requests)
function stage() {
  const g = new THREE.Group();
  const lb = balancer(); at3(lb, -1.5, 0, 0); g.add(lb);
  const SZ = [-3.2, 0, 3.2];
  const sv = SZ.map((z) => { const s = service(C.amber, { w: 1.05, h: 1.5, db: false }); at3(s, 5, 0, z); g.add(s); return s; });
  const stacks = SZ.map(() => Array.from({ length: 6 }, () => { const c = cell(C.amber, 0.42, 0.2, 0.42, 0.6); g.add(c); return c; }));
  const CPt = V(-7, 1.0, 0), HP = V(-1.5, 1.2, 0), IP = (i) => V(4.4, 0.8, SZ[i]);
  const setStack = (i, n, col = C.amber) => stacks[i].forEach((c, j) => { at3(c, 5, 1.75 + j * 0.24, SZ[i]); pop(c, j < n ? 1 : 0); tint(c, col, 0.6); });
  return { g, lb, sv, SZ, stacks, CPt, HP, IP, setStack };
}
const cam3 = (u) => camKeys(u, [[0, V(2.4, 13.5, 12.4), V(2.4, 0.4, -0.4)]], 0.5);

// 3 · Least connections vs round robin with uneven requests
const B3 = (() => {
  const st = stage(); const { g } = st;
  const pk = pool(g, 8, C.amber, 0.28);
  return { group: g, update(u, lt) {
    cam3(u);
    const a = lt(1) + 0.3, rel = lt(3) + 0.8, nx = lt(2) + 4.2;
    // [start, server, end-of-request]: slow requests stay open
    const EV = [[a, 0, rel + 1.0, 1], [a + 0.6, 1, a + 2.6, 0], [a + 1.2, 2, 1e9, 1], [a + 1.8, 0, 1e9, 1], [a + 2.4, 1, a + 4.4, 0], [a + 3.0, 2, a + 5.0, 0], [nx, 1, 1e9, 0]];
    const cnt = [0, 1, 2].map((i) => EV.filter(([t, s, e]) => s === i && t + 1.0 <= u && u < e).length);
    cnt.forEach((n, i) => st.setStack(i, n));
    EV.forEach(([t, s, e, slow], j) => { if (j < pk.length) { fly(pk[j], [st.CPt, st.HP, st.IP(s)], (u - t) / 1.0); tint(pk[j], slow ? C.red : C.amber, 1.1); } });
    const lc = u > lt(2);
    label(lc ? "least connections" : "round robin", V(-1.5, 2.4, 0), "tag " + (lc ? "teal" : "amber"), S(a - 0.4, a + 0.2, u));
    ["s1", "s2", "s3"].forEach((n, i) => label(`${n} · ${cnt[i]} open`, V(7.4, 0.6, st.SZ[i]), "num s", S(0.6, 1.2, u)));
    label("slow requests pile up on s1", V(10.8, 0.6, -3.2), "small red", win(a + 3.2, lt(2) + 0.4, u, 0.3));
    label("next → fewest open: s2", V(-1.5, 3.2, 0), "code teal", win(lt(2) + 2.6, rel, u, 0.3));
    label("ties → first in list", V(-1.5, -0.4, 1.8), "small", S(lt(2) + 6.0, lt(2) + 6.6, u));
    label("finished → s1 count − 1", V(10.8, 0.6, -3.2), "small teal", S(rel + 1.0, rel + 1.6, u));
    fx("spark", st.IP(1).clone().add(V(0, 1.0, 0)), u, nx + 1.0, { size: 1.0 });
    fx("poof", V(5, 2.1, -3.2), u, rel + 1.0, { size: 0.9 });
    keyTag("Uneven requests → least connections", S(lt(2) + 4.0, lt(2) + 4.8, u), "teal");
  } };
})();

// 4 · Health checks: one blip flaps without thresholds; fall 3 / rise 2; draining
const B4 = (() => {
  const st = stage(); const { g } = st;
  const probes = [0, 1, 2].map(() => { const o = orb(C.teal, 0.13); g.add(o); return o; });
  const pk = pool(g, 8, C.amber, 0.24);
  const chips = Array.from({ length: 8 }, () => { const c = cell(C.teal, 0.42, 0.3, 0.3, 0.7); g.add(c); return c; });
  return { group: g, update(u, lt) {
    cam3(u);
    // phase A (line 1): a GC pause fails one check and, with no threshold, the server flaps
    const blip = lt(1) + 1.2, flap = win(blip + 0.3, blip + 2.0, u, 0.2) * (u < lt(2) ? 1 : 0);
    // phase B (line 2): results one per 0.9 s; fall 3 / rise 2, each result resets the other count
    const b0 = lt(2) + 0.6, RES = [0, 0, 1, 0, 0, 0, 1, 1];
    const nB = u < b0 ? 0 : Math.min(RES.length, Math.floor((u - b0) / 0.9) + 1);
    let up = true, f = 0, r = 0; for (let i = 0; i < nB; i++) { if (RES[i]) { r++; f = 0; if (!up && r >= 2) up = true; } else { f++; r = 0; if (up && f >= 3) up = false; } }
    const out = Math.max(flap, up ? 0 : 1);
    const drainT = lt(3) + 0.6, gone = S(drainT + 3.2, drainT + 3.8, u);
    const sick = (i, t) => (i === 1 && (t > blip + 0.3 && t < blip + 2.0 && t < lt(2))) || (i === 2 && t > drainT);
    st.sv.forEach((s, i) => { paint(s, i === 1 ? colLerp(C.amber, C.red, out) : i === 2 ? colLerp(C.amber, C.grey, S(drainT, drainT + 0.6, u)) : new THREE.Color(C.amber)); });
    setOpacity(st.sv[2], 1 - 0.85 * gone);
    // open requests: steady 2 each; s3 drains 3 → 0 after drainT
    st.setStack(0, 2); st.setStack(1, out > 0.5 ? 0 : 2);
    st.setStack(2, u < drainT ? 3 : Math.max(0, 3 - Math.floor((u - drainT) / 0.9)));
    stream(pk, u, lt(0) + 0.6, 999, 0.5, 1.0, (m, ts) => { const ok = [0, 1, 2].filter((i) => !(i === 1 && (ts > blip + 0.3 && ts < blip + 2.0 && ts < lt(2) || ts > b0 + 4.5 && ts < b0 + 6.3)) && !(i === 2 && ts > drainT)); return { pts: [st.CPt, st.HP, st.IP(ok[m % ok.length])] }; });
    probes.forEach((o, i) => { const k = ((u - lt(0) - 0.8 - i * 0.2) % 1.5) / 1.5; fly(o, [st.HP, st.IP(i), st.HP], u > lt(0) + 0.8 && !(i === 2 && u > drainT) ? k : -1); });
    chips.forEach((c, i) => { at3(c, 2.0 + i * 0.5, 2.6, -0.6); pop(c, i < nB && u < lt(3) ? 1 : 0); tint(c, RES[i] ? C.teal : C.red, 0.7); });
    label("GET /health", V(1.8, 1.9, -1.6), "code teal", S(lt(0) + 1.4, lt(0) + 2.0, u) * (1 - S(lt(1), lt(1) + 0.4, u)));
    label("passive: real 5xx errors", V(1.8, -0.4, 2.0), "small", S(lt(0) + 3.4, lt(0) + 4.0, u) * (1 - S(lt(1), lt(1) + 0.4, u)));
    label("GC pause: 1 failed check → out → in → flapping", V(2.0, -0.6, 2.4), "tag red", win(blip, lt(2) - 0.2, u, 0.3));
    label(`fall 3 · rise 2  ·  fails in a row: ${f} · oks in a row: ${r}`, V(2.0, -0.6, 2.4), "code " + (up ? "teal" : "red"), S(b0 - 0.4, b0, u) * (1 - S(lt(3) - 0.3, lt(3), u)));
    label(up ? "s2 in rotation" : "s2 out", V(7.4, 0.6, 0), "tag " + (up ? "teal" : "red"), S(b0, b0 + 0.4, u) * (1 - S(lt(3) - 0.3, lt(3), u)));
    label("draining: no new requests", V(9.2, 0.6, 3.2), "tag amber", S(drainT, drainT + 0.6, u) * (1 - gone));
    label("in-flight finished → removed", V(9.2, 0.6, 3.2), "tag teal", gone);
    fx("poof", V(5, 1.0, 3.2), u, drainT + 3.4, { size: 1.2 });
    keyTag("3 fails out · 2 successes in", S(b0 + 5.4, b0 + 6.2, u), "teal");
  } };
})();

// 5 · Sticky sessions: a pinned client, uneven load, a crash loses the session, re-pin; shared store; redundant balancer
const B5 = (() => {
  const st = stage(); const { g } = st;
  const ana = pool(g, 3, C.pink, 0.3), others = pool(g, 6, C.amber, 0.24);
  const sess = cell(C.pink, 0.5, 0.5, 0.5, 0.6); g.add(sess);
  const rds = dbCyl(C.red, 0.7, 1.2); at3(rds, 8.6, 0, 1.6); g.add(rds);
  const lb2 = balancer(); at3(lb2, -1.5, 0, -3.2); g.add(lb2);
  return { group: g, update(u, lt) {
    cam3(u);
    const crash = lt(1) + 3.0, repin = crash + 1.6, fix = lt(2) + 0.4, pair = lt(2) + 3.0;
    const tgt = u < repin ? 0 : 1;
    stream(ana, u, lt(0) + 0.4, 999, 1.0, 1.1, (m, ts) => (ts > crash - 1.1 && ts < repin ? null : { pts: [st.CPt.clone().add(V(0, 0, -0.6)), st.HP, st.IP(ts < repin ? 0 : 1)] }));
    stream(others, u, lt(0) + 0.6, 999, 0.5, 1.0, (m, ts) => ({ pts: [st.CPt.clone().add(V(0, 0, 0.6)), st.HP, st.IP(ts > crash ? 1 + (m % 2) : 1 + (m % 2))] }));
    const dead = S(crash, crash + 0.3, u);
    st.sv.forEach((s, i) => paint(s, i === 0 ? colLerp(C.amber, C.red, dead) : new THREE.Color(C.amber)));
    st.setStack(0, dead > 0.5 ? 0 : 4, C.amber); st.setStack(1, 1 + (u > repin ? 1 : 0)); st.setStack(2, 1);
    sess.visible = u < crash || u > repin; at3(sess, 5, 3.0, st.SZ[tgt]);
    pop(rds, S(fix, fix + 0.6, u)); pop(lb2, S(pair, pair + 0.6, u));
    label("cookie: srv=s1", V(-4.6, 1.9, -0.6), "code violet", S(lt(0) + 1.4, lt(0) + 2.0, u) * (1 - S(crash, crash + 0.3, u)));
    label("cookie: srv=s2", V(-4.6, 1.9, -0.6), "code violet", S(repin, repin + 0.4, u) * (1 - S(fix, fix + 0.4, u)));
    label("session", V(6.0, 3.0, st.SZ[tgt]), "small", sess.visible ? S(lt(0) + 1.0, lt(0) + 1.6, u) * (1 - S(fix, fix + 0.4, u)) : 0);
    label("uneven: 4 vs 1 vs 1", V(10.8, 0.6, -1.6), "small amber", win(lt(1) + 0.2, crash, u, 0.3));
    label("s1 down → session lost", V(10.8, 0.6, -3.2), "tag red", win(crash, fix + 0.6, u, 0.3));
    label("shared session store: any server", V(8.6, -0.6, 3.2), "small teal", S(fix + 0.4, fix + 1.0, u));
    label("balancer pair · floating IP", V(-1.5, 2.6, -3.2), "tag teal", S(pair + 0.4, pair + 1.0, u));
    fx("boom", V(5, 1.4, -3.2), u, crash, { size: 1.2 });
    fx("spawn", V(-1.5, 1.2, -3.2), u, pair, { size: 1.0, pal: "teal" });
    keyTag("Stickiness: uneven load, lost sessions", S(crash + 0.6, crash + 1.4, u), "amber");
  } };
})();

lessonRun({
  course: "Production", n: 12, title: "Load balancing in practice", color: C.violet,
  takeaway: "Layer 7 for routing, least connections for uneven work, thresholds, draining, shared sessions.",
  beats: [
    { t: "The balancer's job", scene: FILM[12] },
    { t: "Layer 4 or layer 7", scene: B2 },
    { t: "Least connections", scene: B3 },
    { t: "Health checks", scene: B4 },
    { t: "Sticky sessions", scene: B5 },
  ],
});
