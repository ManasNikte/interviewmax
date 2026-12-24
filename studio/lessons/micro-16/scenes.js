// Lesson video micro-16 · Orchestration (Kubernetes). Beat 1 reuses the film's Kubernetes scene; beats 2-4 cover the
// scheduler (the code problem: filter by requests, first-fit / best-fit / spread, Pending), limits and probes, and
// Deployments, rolling updates, the HPA and the runbook. Every frame is a pure function of (u, lt).
import { THREE, C, S, V, lerp, clamp, win, glow, mat, box, at, setOpacity, pop, tint, colLerp, cell, glassBox, arrow,
  label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, crate, paintCrate, gate, fly, pool, stream } from "../../kits/micro/kit.js";

const panel = (text, a, cls = "", y = 290, x = 110) => screenLabel(text, x, y, "panel " + cls, a);

// 2 · Filter, then score: CPU capacity columns (1 unit = 1000m); pods drop in by first-fit
const B2 = (() => {
  const g = new THREE.Group(); const NX = [5.0, 8.6], CAP = [2.0, 4.0];
  const cols = NX.map((x, i) => { const c = glassBox(1.8, CAP[i], 1.6, C.glass, 0.1); at(c, x, CAP[i] / 2, 0); g.add(c); return c; });
  const bases = NX.map((x) => { const b = at(box(2.2, 0.12, 2.0, mat(0x1c2a35, { r: 0.7 }), 0.03), x, -0.06, 0); g.add(b); return b; });
  const P = [["api", 0.5, C.teal], ["db", 1.8, C.violet], ["web", 0.3, C.amber]];
  const pods = P.map(([, h, c]) => { const b = cell(c, 1.5, h - 0.04, 1.3, 0.45); g.add(b); return b; });
  const big = cell(C.red, 1.5, 0.4, 1.3, 0.45); g.add(big);
  const aBest = arrow(C.teal, 0.04), aSpread = arrow(C.violet, 0.04); g.add(aBest, aSpread);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(6.4, 5.8, 14.4), V(6.4, 2.2, 0)]], 0.5);
    cols.forEach((c, i) => setOpacity(c, S(lt(1) - 0.2 + i * 0.4, lt(1) + 0.4 + i * 0.4, u)));
    bases.forEach((b, i) => pop(b, S(0.5 + i * 0.2, 0.9 + i * 0.2, u)));
    const HOV = 3.9, ta = lt(2) + 1.0, td = lt(2) + 3.2, tw = lt(2) + 6.4;
    // api → n1 bottom; db tries n1 (too big), then n2 bottom; web → n1 on top of api
    const drop = (t, x, y) => { const k = S(t, t + 0.8, u); return V(x, lerp(HOV, y, k), 0); };
    const pa = u < ta ? V(NX[0], HOV, 0) : drop(ta, NX[0], 0.25);
    let pd = V(NX[0], HOV, 0); const dSlide = S(td + 1.6, td + 2.4, u);
    pd = V(lerp(NX[0], NX[1], dSlide), HOV, 0); if (u > td + 2.4) pd = drop(td + 2.4, NX[1], 0.9);
    const pw = u < tw ? V(NX[0], HOV, 0) : drop(tw, NX[0], 0.65);
    [pa, pd, pw].forEach((p, i) => { pods[i].position.copy(p); });
    pop(pods[0], S(lt(1) + 2.4, lt(1) + 2.8, u)); pop(pods[1], S(td - 0.6, td - 0.2, u)); pop(pods[2], S(tw - 0.8, tw - 0.4, u));
    tint(pods[1], colLerp(C.violet, C.red, win(td + 0.3, td + 1.8, u, 0.2)), 0.45);
    P.forEach(([n, h], i) => label(`${n} ${Math.round(h * 1000)}m`, pods[i].position.clone().add(V(-1.5, 0, 0.6)), "code", pods[i].visible ? 1 : 0));
    label("1800m > 1500m left ✗", V(NX[0] - 0.3, HOV + 0.8, 0), "tag red", win(td + 0.3, td + 2.0, u, 0.2));
    NX.forEach((x, i) => label(`n${i + 1} · ${CAP[i] * 1000}m`, V(x, -0.5, 1.3), "small", S(lt(1) + 0.2 + i * 0.4, lt(1) + 0.8 + i * 0.4, u)));
    // best-fit vs spread for one more 300m pod
    const bs = win(lt(3) + 0.2, lt(4) - 0.2, u, 0.3);
    aBest.userData.set(V(6.8, 3.6, 0.6), V(NX[0] + 0.5, 1.8, 0.6)); setOpacity(aBest, bs);
    aSpread.userData.set(V(6.8, 3.6, 0.6), V(NX[1] - 0.5, 3.2, 0.6)); setOpacity(aSpread, bs * S(lt(3) + 2.6, lt(3) + 3.2, u));
    label("best-fit: tightest (n1)", V(4.4, 3.3, 0.6), "tag teal", bs);
    label("spread: emptiest (n2)", V(10.4, 3.6, 0.6), "tag violet", bs * S(lt(3) + 2.6, lt(3) + 3.2, u));
    // a pod whose memory request fits nowhere stays Pending
    const tp = lt(4) + 0.4; pop(big, S(tp, tp + 0.4, u)); at(big, 6.8, HOV + 0.3 + Math.sin(u * 2) * 0.08, 0);
    label("cache 200m · 9000Mi → Pending", V(6.8, HOV + 1.05, 0), "tag amber", S(tp + 1.0, tp + 1.5, u));
    const txt = "nodes  n1  2000m  4096Mi\n       n2  4000m  8192Mi\n\npods   api   500m   512Mi\n       db   1800m  4096Mi\n       web   300m   256Mi" +
      (u > tw + 0.8 ? "\n\nfirst-fit → [n1, n2, n1]" : "");
    panel(txt, S(lt(1) + 0.4, lt(1) + 1.0, u));
    keyTag("Requests decide placement", S(lt(2) + 8.0, lt(2) + 8.8, u), "amber");
  } };
})();

// 3 · Limits and probes
const B3 = (() => {
  const g = new THREE.Group();
  const mp = crate(C.blue, 1.4, 0.9, 1.0); at(mp, -6.0, 0, 0); g.add(mp);
  const cp = crate(C.blue, 1.4, 0.9, 1.0); at(cp, -2.8, 0, 0); g.add(cp);
  const gauge = (x) => { const fr = glassBox(0.5, 2.4, 0.5, C.glass, 0.08); at(fr, x, 2.3, 0); g.add(fr); const f = box(0.42, 1, 0.42, glow(C.amber, 0.8), 0.02); g.add(f); const lim = box(0.8, 0.05, 0.6, glow(C.red, 1.0), 0); at(lim, x, 1.1 + 2.0, 0); g.add(lim); return { fr, f, lim }; };
  const gm = gauge(-6.0), gc = gauge(-2.8);
  const svc = gate(C.teal, 1.6, 2.0); at(svc, 1.6, 0, 0); g.add(svc);
  const PZ = [-1.8, 0, 1.8], pods = PZ.map((z) => { const c = crate(C.teal, 1.2, 0.8, 0.9); at(c, 5.6, 0, z); g.add(c); return c; });
  const tr = pool(g, 6, C.teal, 0.24);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(-2.6, 6.6, 13.5), V(-2.6, 1.6, 0)], [lt(2), V(2.6, 7.0, 13.5), V(3.0, 1.2, 0), 2.5]], 0.5);
    [mp, cp].forEach((c, i) => pop(c, S(0.5 + i * 0.3, 0.9 + i * 0.3, u)));
    [gm, gc].forEach((G, i) => { setOpacity(G.fr, S(lt(0) + 2.4, lt(0) + 3.0, u)); pop(G.lim, S(lt(0) + 2.8, lt(0) + 3.2, u)); });
    // memory climbs past the limit → OOMKilled → restarted
    const tm = lt(1) + 0.4, kill = tm + 2.0, re = kill + 1.2;
    const mh = u < kill ? lerp(0.3, 2.2, S(tm, kill, u)) : lerp(0.3, 0.6, S(re, re + 1.0, u));
    gm.f.scale.set(1, mh, 1); at(gm.f, -6.0, 1.1 + mh / 2, 0); gm.f.visible = u > lt(0) + 2.6;
    tint(gm.f, mh > 2.0 ? C.red : C.amber, 0.9);
    pop(mp, (u < kill ? 1 : 0) + S(re, re + 0.4, u) * (u >= kill ? 1 : 0));
    fx("boom", V(-6.0, 0.6, 0), u, kill, { size: 1.0 });
    // CPU rises to the limit and is held there: throttled, not killed
    const tc = lt(1) + 5.0, ch = Math.min(2.0, lerp(0.3, 2.6, S(tc, tc + 1.6, u))) - (u > tc + 1.6 ? 0.04 * Math.abs(Math.sin(u * 9)) : 0);
    gc.f.scale.set(1, ch, 1); at(gc.f, -2.8, 1.1 + ch / 2, 0); gc.f.visible = u > lt(0) + 2.6;
    label("memory", V(-6.0, 4.0, 0), "small", S(lt(0) + 2.4, lt(0) + 3.0, u));
    label("CPU", V(-2.8, 4.0, 0), "small", S(lt(0) + 2.4, lt(0) + 3.0, u));
    label("limit", V(-4.4, 3.1, 0), "small red", S(lt(0) + 2.8, lt(0) + 3.4, u));
    label("OOMKilled → restarted", V(-6.0, -0.5, 1.2), "tag red", S(kill + 0.2, kill + 0.6, u));
    label("throttled", V(-2.8, -0.5, 1.2), "tag amber", S(tc + 1.6, tc + 2.1, u));
    // a Service sends traffic only to ready pods; a stuck pod is restarted by its liveness probe
    pop(svc, S(lt(2) - 0.4, lt(2) + 0.2, u)); pods.forEach((p, i) => pop(p, S(lt(2) - 0.2 + i * 0.2, lt(2) + 0.2 + i * 0.2, u)));
    const stuck = lt(2) + 0.8, rs = stuck + 1.6, warm0 = lt(3) + 0.3, ready = lt(3) + 6.6;
    paintCrate(pods[0], colLerp(C.teal, C.grey, win(stuck, rs, u, 0.2)));
    paintCrate(pods[2], colLerp(C.teal, C.amber, win(warm0, ready, u, 0.3)));
    fx("poof", V(5.6, 0.6, PZ[0]), u, rs - 0.3, { size: 0.9 }); fx("spawn", V(5.6, 0.6, PZ[0]), u, rs + 0.1, { pal: "teal", size: 0.9 });
    stream(tr, u, lt(2) + 0.6, 999, 0.4, 1.0, (m) => {
      const i = m % 3; const ts = lt(2) + 0.6 + m * 0.4;
      if (i === 0 && ts > stuck - 0.6 && ts < rs + 0.3) return null;
      if (i === 2 && ts > warm0 - 0.8 && ts < ready) return null;
      return { pts: [V(1.6, 1.0, 0), V(5.0, 0.6, PZ[i])] };
    });
    label("Service", V(1.6, 2.6, 0), "tag teal", S(lt(2) - 0.2, lt(2) + 0.4, u));
    label("liveness ✗ stuck → restart", V(5.6, 1.4, PZ[0]), "tag red", win(stuck, rs + 0.6, u, 0.3));
    label("readiness ✗ warming cache 60 s: no traffic", V(4.6, 1.5, PZ[2]), "tag amber", win(warm0 + 0.3, ready, u, 0.3));
    label("ready ✓", V(5.6, 1.4, PZ[2]), "tag teal", S(ready, ready + 0.4, u));
    keyTag("Memory killed · CPU throttled", S(lt(1) + 6.6, lt(1) + 7.4, u), "amber");
  } };
})();

// 4 · Rollouts and autoscaling, and where to look first
const B4 = (() => {
  const g = new THREE.Group(); const X = (i) => 4.0 + i * 1.7;
  const v1 = [0, 1, 2].map((i) => { const c = crate(C.blue, 1.2, 0.8, 0.9); at(c, X(i), 0, -1.4); g.add(c); return c; });
  const v2 = [0, 1, 2, 3, 4].map((i) => { const c = crate(C.violet, 1.2, 0.8, 0.9); at(c, X(i), 0, 1.0); g.add(c); return c; });
  const gf = glassBox(0.5, 2.4, 0.5, C.glass, 0.08); at(gf, 12.6, 1.2, 0); g.add(gf);
  const gfill = box(0.42, 1, 0.42, glow(C.amber, 0.8), 0.02); g.add(gfill);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(7.6, 6.8, 14.5), V(7.6, 1.0, 0)], [lt(3), V(5.0, 6.8, 15.5), V(5.0, 1.0, 0), 1.2]], 0.5);
    const r0 = lt(1) + 0.6;
    v1.forEach((c, i) => pop(c, S(lt(0) + 2.0 + i * 0.2, lt(0) + 2.4 + i * 0.2, u) * (1 - S(r0 + 0.9 + i * 1.3, r0 + 1.2 + i * 1.3, u))));
    const hpa = lt(2) + 1.8;
    v2.forEach((c, i) => pop(c, i < 3 ? S(r0 + i * 1.3, r0 + 0.4 + i * 1.3, u) : S(hpa + (i - 3) * 0.8, hpa + 0.4 + (i - 3) * 0.8, u)));
    fx("spawn", V(X(3.5), 0.6, 1.0), u, hpa, { pal: "teal", size: 1.2 });
    setOpacity(gf, S(lt(2) - 0.2, lt(2) + 0.4, u));
    const lvl = lerp(0.3, 2.1, S(lt(2) + 0.2, hpa, u)) - 1.0 * S(hpa + 1.4, hpa + 2.6, u);
    gfill.scale.set(1, lvl, 1); at(gfill, 12.6, lvl / 2, 0); gfill.visible = u > lt(2);
    tint(gfill, lvl > 1.6 ? C.red : C.amber, 0.9);
    label("ReplicaSet v1", V(X(1), 1.6, -1.4), "tag blue", S(lt(0) + 2.4, lt(0) + 3.0, u) * (1 - S(r0 + 3.4, r0 + 3.8, u)));
    label("ReplicaSet v2", V(X(1), 1.6, 1.0), "tag violet", S(r0 + 0.2, r0 + 0.8, u));
    label("Deployment: orders-api", V(X(1), 3.0, -0.2), "code", S(lt(0) + 1.6, lt(0) + 2.2, u));
    label("rolling update", V(X(1), -0.5, 2.4), "small violet", win(r0, r0 + 4.4, u, 0.3));
    label("HPA: CPU high → 5 replicas", V(10.2, 3.2, 0), "tag amber", S(hpa - 0.6, hpa, u));
    const run = "$ kubectl describe pod orders-7f9c\n  Events:\n  0/5 nodes are available:\n  insufficient memory\n\n$ kubectl logs orders-7f9c --previous";
    panel(run, S(lt(3) + 0.6, lt(3) + 1.2, u));
    keyTag("Describe and events, then logs", S(lt(3) + 4.6, lt(3) + 5.4, u), "teal");
  } };
})();

lessonRun({
  course: "Microservices", n: 16, title: "Orchestration (Kubernetes)", color: C.amber,
  takeaway: "Declare the state; requests place pods, limits cap them, probes gate them.",
  beats: [
    { t: "Declare, then reconcile", scene: FILM[16] },
    { t: "Filter, then score", scene: B2 },
    { t: "Limits and probes", scene: B3 },
    { t: "Rollouts and autoscaling", scene: B4 },
  ],
});
