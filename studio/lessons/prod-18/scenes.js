// Lesson video prod-18 · Kubernetes in production. Beat 1 reuses the film's scene; beats 2-5 cover requests vs limits
// (throttle vs OOMKill), probes (and the liveness-on-database trap, SIGTERM), the HPA formula with tolerance and the
// scale-down window (the code problem), and rolling updates that stall on unready pods. Pure function of (u, lt).
import { THREE, C, S, V, win, lerp, mat, box, cyl, glow, tint, colLerp, setOpacity, label, screenLabel, keyTag, camKeys, fx, pop, dbCyl } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, pod, paintPod, gauge, fly, stream, pool, orb } from "../../kits/prod/kit.js";

const panel = (txt, a, cls = "") => screenLabel(txt, 110, 290, "panel " + cls, a);
const at3 = (o, x, y, z) => { o.position.set(x, y, z); return o; };
const ringAt = (g, color, x, y, z) => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.035, 8, 32), glow(color, 1)); r.rotation.x = Math.PI / 2; at3(r, x, y, z); g.add(r); return r; };
const svcHub = (g, x, z) => { const h = new THREE.Group(); h.add(at3(cyl(0.9, 0.4, mat(C.teal, { e: C.teal, ei: 0.5 })), 0, 1.0, 0)); h.add(at3(cyl(0.45, 0.8, mat(0x1c2a35)), 0, 0.4, 0)); at3(h, x, 0, z); g.add(h); return h; };

// 2 · Requests and limits: CPU throttles at its limit, memory over its limit is OOMKilled (scale: 0-800 on a 3-unit gauge)
const B2 = (() => {
  const g = new THREE.Group();
  const p = pod(C.blue, 1); at3(p, 4.4, 0, 0); g.add(p);
  const GX = [7.8, 10.6], H = 3, sc = (v) => v / 800 * H;
  const gs = GX.map((x) => { const q = gauge(H, 0.32, C.teal); at3(q, x, 0, 0); g.add(q); return q; });
  const rq = GX.map((x, i) => ringAt(g, C.teal, x, sc(i ? 256 : 250), 0)), lm = GX.map((x, i) => ringAt(g, C.red, x, sc(i ? 512 : 500), 0));
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(7.6, 5.5, 11.5), V(7.6, 1.4, 0)]], 0.4);
    rq.forEach((r) => pop(r, S(lt(0) + 0.6, lt(0) + 1.0, u))); lm.forEach((r) => pop(r, S(lt(1) - 0.4, lt(1), u)));
    // CPU demand climbs to 800m but usage caps at the 500m limit (throttled)
    const dem = lerp(200, 800, S(lt(1) + 0.6, lt(1) + 2.6, u)), cpuU = Math.min(dem, 500);
    gs[0].userData.set(sc(u < lt(1) ? 200 : cpuU) / H, cpuU >= 499 ? C.amber : C.teal);
    // memory climbs to 700Mi → OOMKilled at 512 → restarts at a low baseline
    const m0 = lt(2) + 2.0, kill = m0 + 1.8 * (512 - 200) / 500, back = kill + 1.6;
    const mem = u < m0 ? 200 : u < kill ? lerp(200, 700, (u - m0) / 1.8) : u < back ? 0 : 180;
    gs[1].userData.set(Math.max(0.001, sc(Math.min(mem, 512)) / H), mem > 450 ? C.red : C.teal);
    const dead = win(kill, back, u, 0.15); pop(p, 1 - 0.6 * dead); paintPod(p, colLerp(colLerp(C.blue, C.amber, S(lt(1) + 2.4, lt(1) + 2.8, u) * (1 - S(lt(2), lt(2) + 0.4, u))), C.red, dead));
    label("CPU", V(GX[0], -0.5, 0.8), "small", S(0.6, 1.2, u)); label("memory", V(GX[1], -0.5, 0.8), "small", S(0.6, 1.2, u));
    label("request 250m", V(GX[0] - 1.4, sc(250), 0), "small teal", S(lt(0) + 0.8, lt(0) + 1.3, u));
    label("request 256Mi", V(GX[1] + 1.5, sc(256), 0), "small teal", S(lt(0) + 0.8, lt(0) + 1.3, u));
    label("scheduler reserves requests · HPA % = usage / request", V(7.6, 4.2, 0), "tag teal", S(lt(0) + 2.0, lt(0) + 2.6, u) * (1 - S(lt(1) - 0.3, lt(1), u)));
    label("limit 500m", V(GX[0] - 1.4, sc(500), 0), "small red", S(lt(1) - 0.2, lt(1) + 0.3, u));
    label("limit 512Mi", V(GX[1] + 1.5, sc(512), 0), "small red", S(lt(1) - 0.2, lt(1) + 0.3, u));
    label(`wants ${Math.round(dem)}m · gets 500m: throttled`, V(GX[0], 3.6, 0), "code amber", S(lt(1) + 2.2, lt(1) + 2.8, u) * (1 - S(lt(2), lt(2) + 0.4, u)));
    label(`memory ${Math.round(Math.max(mem, 0))}Mi`, V(GX[1], 3.6, 0), "code " + (mem > 512 ? "red" : ""), win(m0, kill + 0.2, u, 0.2));
    label("OOMKilled → restart", V(4.4, 2.2, 0), "tag red", win(kill, back + 1.6, u, 0.3));
    fx("boom", V(4.4, 0.8, 0), u, kill, { size: 1.1 });
    fx("spawn", V(4.4, 0.8, 0), u, back - 0.2, { pal: "teal", size: 0.9 });
    keyTag("CPU throttles · memory kills", S(kill + 0.4, kill + 1.2, u), "red");
  } };
})();

// 3 · Probes: readiness removes from endpoints, liveness restarts; liveness on the DB = outage; SIGTERM drain
const B3 = (() => {
  const g = new THREE.Group();
  const hub = svcHub(g, 3.6, 0);
  const PZ = [-2.6, 0, 2.6]; const pods = PZ.map((z) => { const q = pod(C.blue, 1); at3(q, 8.6, 0, z); g.add(q); return q; });
  const db = dbCyl(C.blue, 0.8, 1.4); at3(db, 12.6, 0, 0); g.add(db);
  const pk = pool(g, 8, C.teal, 0.24);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(8.0, 8.0, 13.5), V(8.0, 0.6, 0)]], 0.4);
    const rd = [lt(0) + 1.0, lt(0) + 3.0], lv = lt(0) + 3.6, hic = lt(1) + 2.6, out = hic + 1.6, back = lt(2) - 0.4, term = lt(2) + 1.2;
    const notReady = (i, t) => (i === 0 && t > rd[0] && t < rd[1]) || (t > out && t < back) || (i === 2 && t > term);
    pods.forEach((q, i) => {
      const restart = (i === 1 ? win(lv, lv + 1.0, u, 0.2) : 0) + win(out, out + 1.2, u, 0.2);
      const gone = i === 2 ? S(term + 3.0, term + 3.4, u) : 0;
      pop(q, (1 - 0.5 * Math.min(1, restart)) * (1 - gone)); q.rotation.y = Math.min(1, restart) * Math.PI;
      paintPod(q, notReady(i, u) ? new THREE.Color(i === 2 && u > term ? C.amber : C.grey) : restart > 0.1 ? new THREE.Color(C.red) : new THREE.Color(C.blue));
    });
    tint(db, colLerp(C.blue, C.red, win(hic, hic + 2.4, u, 0.3)), 0.4);
    stream(pk, u, lt(0) + 0.4, 999, 0.4, 1.1, (m, ts) => { const live = [0, 1, 2].filter((i) => !notReady(i, ts) && !(i === 1 && ts > lv - 0.6 && ts < lv + 1.0)); if (!live.length) return null; const i = live[m % live.length]; return { pts: [V(4.2, 1.2, 0), V(8.0, 0.9, PZ[i])] }; });
    label("Service", V(3.6, 2.2, 0), "tag teal", S(0.6, 1.2, u));
    label("readiness ✗ → out of endpoints", V(8.6, 1.9, -2.6), "code", win(rd[0] + 0.2, rd[1] + 0.4, u, 0.3));
    label("liveness ✗ → restart", V(8.6, 1.9, 0), "code amber", win(lv, lv + 2.0, u, 0.3));
    label("startup probe: time to boot", V(8.6, -0.6, 3.6), "small", win(lt(0) + 5.4, lt(1), u, 0.3));
    label("liveness checks the DB", V(12.6, 2.2, 0), "code red", win(lt(1) + 0.4, back, u, 0.3));
    label("DB hiccup · 30 s", V(12.6, -0.5, 1.2), "small red", win(hic, hic + 2.4, u, 0.3));
    label("every pod restarts → full outage", V(8.6, 3.2, 0), "tag red", win(out, back, u, 0.3));
    label("liveness: is the process stuck? nothing else", V(8.6, 3.2, 0), "small teal", S(back - 0.2, back + 0.4, u) * (1 - S(term - 0.4, term, u)));
    label("SIGTERM → no new work → finish in-flight → exit", V(8.6, 3.2, 0), "code amber", S(term, term + 0.6, u));
    label("grace: 30 s", V(10.4, -0.5, 3.4), "small", S(term + 1.0, term + 1.6, u));
    fx("boom", V(8.6, 1.0, 0), u, out, { size: 1.6 });
    fx("poof", V(8.6, 0.8, 2.6), u, term + 3.0, { size: 0.9 });
    keyTag("Liveness: never check dependencies", S(out + 1.0, out + 1.8, u), "red");
  } };
})();

// 4 · HPA: desired = ceil(current × util / target); 10% tolerance; scale down to the max of the last 5 minutes
const B4 = (() => {
  const g = new THREE.Group();
  const SL = Array.from({ length: 8 }, (_, i) => V(12.6 + (i % 4) * 1.5, 0, i < 4 ? -1.2 : 1.2));
  const pods = SL.map((p) => { const q = pod(C.blue, 1); q.position.copy(p); q.scale.setScalar(0.8); g.add(q); return q; });
  const cpu = gauge(2.6, 0.3, C.amber); at3(cpu, 18.8, 0, 0); g.add(cpu);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(13.2, 7.5, 13), V(13.2, 0.8, 0)]], 0.3);
    const up = lt(1) + 4.0, dn = lt(3) + 0.4, later = lt(3) + 7.0;
    const n = u < up ? 4 : 6;
    const util = u < lt(1) ? 60 : u < up + 1.0 ? 90 : u < lt(2) ? 60 : u < dn ? 63 : 30;
    pods.forEach((q, i) => pop(q, 0.8 * (i < 4 ? S(0.4 + i * 0.1, 0.8 + i * 0.1, u) : i < 6 ? S(up + (i - 4) * 0.3, up + 0.4 + (i - 4) * 0.3, u) : 0)));
    cpu.userData.set(util / 100, util > 66 ? C.red : util < 54 ? C.blue : C.teal);
    panel("desired = ceil(current × util / target)\n" + (u > lt(1) + 1.0 ? "\n4 × 90 / 60 = 6      → up now" : "") + (u > lt(2) + 0.6 ? "\n|63 − 60| × 10 ≤ 60  → keep 6" : "") + (u > dn + 0.6 ? "\n6 × 30 / 60 = 3      → max of 5 min: 6" : "") + (u > lt(4) + 0.4 ? "\nclamp to [min, max]" : ""), S(lt(0) + 0.4, lt(0) + 1.0, u), "teal");
    label(`${n} pods · avg CPU ${util}% · target 60%`, V(14.9, 2.6, 0), "code " + (util > 66 ? "red" : "teal"), S(lt(0) + 1.4, lt(0) + 2.0, u));
    label("recent answers: 6, 6, 3 → 6", V(14.9, -0.6, 2.8), "small amber", S(dn + 2.6, dn + 3.2, u) * (1 - S(lt(4), lt(4) + 0.4, u)));
    label("min 2 · max 20", V(18.8, 3.4, 0), "small", S(lt(4) + 0.6, lt(4) + 1.2, u));
    [4, 5].forEach((i) => fx("spawn", SL[i].clone().add(V(0, 0.8, 0)), u, up + (i - 4) * 0.3, { pal: "teal", size: 0.8 }));
    keyTag("Up at once · down after the window", S(dn + 3.4, dn + 4.2, u), "teal");
  } };
})();

// 5 · Rolling update: maxSurge / maxUnavailable; a bad image never gets ready → stall, old pods keep serving, roll back
const B5 = (() => {
  const g = new THREE.Group();
  const hub = svcHub(g, 3.8, 0);
  const SX = (i) => 8.0 + i * 1.8;
  const v1 = [0, 1, 2, 3].map((i) => { const q = pod(C.blue, 1); at3(q, SX(i), 0, -1.2); q.scale.setScalar(0.8); g.add(q); return q; });
  const nw = [0, 1, 2, 3].map((i) => { const q = pod(C.violet, 1); at3(q, SX(i), 0, 1.4); q.scale.setScalar(0.8); g.add(q); return q; });
  const bad = pod(C.red, 1); at3(bad, SX(0), 0, 1.4); bad.scale.setScalar(0.8); g.add(bad);
  const pk = pool(g, 8, C.teal, 0.22);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(10.0, 7.5, 13), V(10.0, 0.6, 0.2)]], 0.3);
    const r0 = lt(0) + 2.0, st = 1.6;   // each step: one v2 up (surge 1), ready, then one v1 down (unavailable 0..1)
    const b0 = lt(1) + 0.2;             // bad rollout v3 starts on the (restored) v1 set
    const first = u < b0 - 0.5;
    nw.forEach((q, i) => { const t = r0 + i * st; pop(q, first ? 0.8 * S(t, t + 0.4, u) : 0); paintPod(q, colLerp(C.grey, C.violet, S(t + 0.6, t + 0.9, u))); });
    v1.forEach((q, i) => { const t = r0 + i * st + 1.0; pop(q, 0.8 * (first ? 1 - S(t, t + 0.4, u) : S(b0 - 0.5, b0, u))); paintPod(q, new THREE.Color(first ? C.blue : C.violet)); });
    pop(bad, S(b0 + 0.4, b0 + 0.8, u) * 0.8); paintPod(bad, colLerp(C.grey, C.red, S(b0 + 2.0, b0 + 2.4, u)));
    stream(pk, u, lt(0) + 0.4, 999, 0.45, 1.1, (m, ts) => {
      let live = [];
      if (ts < b0 - 0.5) { [0, 1, 2, 3].forEach((i) => { if (ts < r0 + i * st + 1.0) live.push(V(SX(i), 0.8, -1.2)); if (ts > r0 + i * st + 0.9) live.push(V(SX(i), 0.8, 1.4)); }); }
      else live = [0, 1, 2, 3].map((i) => V(SX(i), 0.8, -1.2));
      return { pts: [V(4.4, 1.2, 0), live[m % live.length]] };
    });
    label("Service", V(3.8, 2.2, 0), "tag teal", S(0.6, 1.2, u));
    label("maxSurge 25% · maxUnavailable 25%", V(10.7, 2.8, 0), "code", S(lt(0) + 2.4, lt(0) + 3.0, u) * (1 - S(b0 - 0.6, b0 - 0.2, u)));
    label("v2 ready → then one v1 goes", V(10.7, -0.6, 3.0), "small violet", S(r0 + 1.0, r0 + 1.6, u) * (1 - S(b0 - 0.6, b0 - 0.2, u)));
    label("v3 never ready → rollout stalls", V(SX(0), 2.4, 1.4), "tag red", S(b0 + 2.4, b0 + 3.0, u));
    label("v2 pods keep serving", V(SX(2), 2.0, -1.2), "small teal", S(b0 + 3.6, b0 + 4.2, u));
    label("$ kubectl rollout undo deploy/web", V(10.7, -0.6, 3.0), "code amber", S(b0 + 5.0, b0 + 5.6, u));
    fx("spawn", V(SX(0), 0.8, 1.4), u, r0, { pal: "teal", size: 0.8 });
    fx("boom", V(SX(0), 1.0, 1.4), u, b0 + 2.2, { size: 0.9, pal: "smoke" });
    keyTag("Only ready pods replace old ones", S(r0 + 2.0, r0 + 2.8, u), "violet");
  } };
})();

lessonRun({
  course: "Production", n: 18, title: "Kubernetes in production", color: C.violet,
  takeaway: "Requests and limits, honest probes, scale up fast and down slowly, roll out only to ready pods.",
  beats: [
    { t: "Four controls", scene: FILM[18] },
    { t: "Requests and limits", scene: B2 },
    { t: "Probes", scene: B3 },
    { t: "The autoscaler's math", scene: B4 },
    { t: "Rolling updates", scene: B5 },
  ],
});
