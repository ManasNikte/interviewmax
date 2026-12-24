// Lesson video prod-17 · Kubernetes basics. Beat 1 reuses the film's Kubernetes scene; beats 2-4 cover the control
// plane (API server, etcd, controllers, scheduler, kubelet, Deployment → ReplicaSet → pods), one reconcile pass (the
// code problem), and Services, exposure and label selectors. Every frame is a pure function of (u, lt).
import { THREE, C, S, V, win, mat, box, sph, cyl, glow, tint, colLerp, setOpacity, label, screenLabel, keyTag, camKeys, fx, pop, packet, server, dbCyl } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, pod, paintPod, fly, arc, stream, pool } from "../../kits/prod/kit.js";

const panel = (txt, a, cls = "") => screenLabel(txt, 110, 290, "panel " + cls, a);
const at3 = (o, x, y, z) => { o.position.set(x, y, z); return o; };
const NY = 0.5;
function node(g, x, z) { const n = new THREE.Group(); n.add(at3(box(3.4, NY, 2.2, mat(0x1c2a35, { r: 0.6 }), 0.06), 0, NY / 2, 0)); for (let i = 0; i < 3; i++) n.add(at3(sph(0.07, glow(C.teal, 1.4)), -1.3 + i * 0.25, NY / 2, 1.11)); at3(n, x, 0, z); g.add(n); return n; }

// 2 · The control plane: YAML → API server → etcd; controllers loop; scheduler places; kubelet runs; Deployment → RS → pods
const B2 = (() => {
  const g = new THREE.Group();
  const api = server(C.violet, 1.3, 2.0, 1.3); at3(api, 5.2, 0, -3.0); g.add(api);
  const etcd = dbCyl(C.blue, 0.7, 1.3); at3(etcd, 8.0, 0, -3.0); g.add(etcd);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.08, 12, 64, Math.PI * 1.7), glow(C.violet, 1)); ring.rotation.x = Math.PI / 2; at3(ring, 11.0, 1.4, -3.0); g.add(ring);
  const NX = [5.4, 9.0, 12.6]; NX.forEach((x) => node(g, x, 1.6));
  const pods = NX.map((x) => { const p = pod(C.blue, 1); at3(p, x, NY, 1.6); p.scale.setScalar(0.85); g.add(p); return p; });
  const yaml = packet(C.amber, 0.4), put = packet(C.amber, 0.3); g.add(yaml, put);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(6.2, 8.0, 13.5), V(6.2, 0.8, -0.4)], [lt(1) - 0.2, V(8.8, 8.0, 13.5), V(8.8, 0.8, -0.4), 2.5]], 0.4);
    const y0 = lt(0) + 3.0; fly(yaml, arc(V(3.0, 1.0, 0), V(5.2, 1.4, -2.4), 1.2), (u - y0) / 1.2, true);
    fly(put, arc(V(5.8, 1.4, -3.0), V(7.4, 1.0, -3.0), 0.8), (u - lt(1) - 0.4) / 0.9, true);
    const rk = S(lt(1) + 2.0, lt(1) + 2.6, u) * (1 - S(lt(3) - 0.4, lt(3), u)); pop(ring, rk); ring.rotation.z = u * 1.4;
    const rs2 = lt(3) + 4.0;
    pods.forEach((p, i) => { const t = lt(2) + 0.6 + i * 0.7; pop(p, S(t, t + 0.5, u) * 0.85); const k = S(rs2 + i * 0.8, rs2 + 0.5 + i * 0.8, u); paintPod(p, colLerp(C.blue, C.teal, k)); });
    panel("kind: Deployment\nmetadata: { name: web }\nspec:\n  replicas: 3\n  template:\n    image: web:1.4", S(lt(0) + 1.0, lt(0) + 1.6, u) * (1 - S(lt(1) - 0.4, lt(1) + 0.1, u)), "amber");
    label("image: web:1.4 → web:1.5", V(9.0, 4.8, 1.0), "code amber", S(rs2 - 1.2, rs2 - 0.6, u));
    label("API server", V(5.2, 2.6, -3.0), "tag violet", S(lt(0) + 3.6, lt(0) + 4.2, u) * (1 - S(lt(3) - 0.4, lt(3), u)));
    label("etcd", V(8.0, 1.9, -3.0), "tag blue", S(lt(1) + 0.8, lt(1) + 1.4, u) * (1 - S(lt(3) - 0.4, lt(3), u)));
    label("controller: observe → compare → act", V(11.0, 2.5, -3.0), "tag violet", S(lt(1) + 2.4, lt(1) + 3.0, u) * (1 - S(lt(3) - 0.4, lt(3), u)));
    label("scheduler → node", V(9.0, -0.4, 4.0), "small amber", S(lt(2) + 0.4, lt(2) + 1.0, u) * (1 - S(lt(3), lt(3) + 0.4, u)));
    NX.forEach((x, i) => label("node " + (i + 1) + " · kubelet", V(x, -0.4, 3.0), "small", S(lt(2) + 2.4, lt(2) + 3.0, u)));
    label("Deployment web", V(9.0, 4.0, 1.0), "tag violet", S(lt(3) + 0.4, lt(3) + 1.0, u));
    label(u < rs2 ? "ReplicaSet web-7d9 · web:1.4" : "new ReplicaSet web-5c4 · web:1.5", V(9.0, 3.2, 1.0), "code " + (u < rs2 ? "blue" : "teal"), S(lt(3) + 1.0, lt(3) + 1.6, u));
    fx("spark", V(5.2, 1.6, -2.4), u, y0 + 1.2, { size: 0.9 });
    NX.forEach((x, i) => fx("spawn", V(x, 1.2, 1.6), u, lt(2) + 0.5 + i * 0.7, { pal: "teal", size: 0.8 }));
    keyTag("Declarative: what, not how", S(lt(0) + 5.0, lt(0) + 5.8, u), "violet");
  } };
})();

// 3 · One reconcile pass, phase by phase; actions listed in the panel
const B3 = (() => {
  const g = new THREE.Group();
  const SX = (i) => 8.8 + i * 1.85;
  const P = Array.from({ length: 5 }, (_, i) => { const p = pod(C.blue, 1); at3(p, SX(i), 0, 0); g.add(p); return p; });
  const COL = { Running: C.teal, Pending: C.amber, Failed: C.red };
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(9.6, 7.0, 13.4), V(9.6, 0.8, 0)]], 0.3);
    // phases: [state pods, indexes deleted, act time, actions text, creates (names)]
    const PH = [
      { from: 0, pods: [["web-a", "web:1.4", "Running"], ["web-b", "web:1.4", "Failed"]], del: [1], act: lt(1) + 0.4, create: ["web-c", "web-d"], text: "[\"delete\", \"web-b\"]\n[\"create\", \"web\", 2]" },
      { from: lt(2) - 0.2, pods: [["web-a", "web:1.4", "Running"], ["web-c", "web:1.4", "Running"], ["web-d", "web:1.4", "Pending"], ["old-cron", "cron:1", "Running"], ["web-x", "web:1.3", "Running"]], del: [3, 4], act: lt(2) + 3.0, create: [], text: "[\"delete\", \"old-cron\"]\n[\"delete\", \"web-x\"]\n# 3 good (1 Pending): create 0" },
      { from: lt(3) - 0.2, pods: [["web-a", "web:1.4", "Running"], ["web-c", "web:1.4", "Running"], ["web-d", "web:1.4", "Pending"], ["web-e", "web:1.4", "Running"]], del: [2], act: lt(3) + 2.4, create: [], text: "[\"delete\", \"web-d\"]   # keep Running first" },
      { from: lt(4) - 0.2, pods: [["web-a", "web:1.4", "Running"], ["web-c", "web:1.4", "Running"], ["web-e", "web:1.4", "Running"]], del: [], act: lt(4) + 1.6, create: [], text: "[]   # converged" },
    ];
    const k = u < PH[1].from ? 0 : u < PH[2].from ? 1 : u < PH[3].from ? 2 : 3, ph = PH[k];
    const shown = ph.pods.concat(ph.create.map((n) => [n, "web:1.4", "Pending"]));
    P.forEach((p, i) => {
      const s = shown[i]; if (!s) { pop(p, 0); return; }
      const isNew = i >= ph.pods.length, ci = i - ph.pods.length, tc = ph.act + 1.0 + ci * 0.5;
      const gone = ph.del.includes(i) ? S(ph.act + ph.del.indexOf(i) * 0.5, ph.act + 0.5 + ph.del.indexOf(i) * 0.5, u) : 0;
      pop(p, (isNew ? S(tc, tc + 0.4, u) : S(ph.from + 0.1 + i * 0.1, ph.from + 0.4 + i * 0.1, u)) * (1 - gone));
      const phase = isNew && u > tc + 2.4 ? "Running" : s[2];
      paintPod(p, new THREE.Color(s[1] === "web:1.4" ? COL[phase] : C.grey));
      const a = (isNew ? S(tc + 0.2, tc + 0.6, u) : S(ph.from + 0.2, ph.from + 0.6, u)) * (1 - gone);
      label(s[0], V(SX(i), 1.9, 0), "code", a);
      label(s[1] === "web:1.4" ? phase : s[1] + " ✗", V(SX(i), -0.5, 1.0), "small " + (s[1] === "web:1.4" ? { Running: "teal", Pending: "amber", Failed: "red" }[phase] : "red"), a);
      if (ph.del.includes(i)) fx("poof", V(SX(i), 0.8, 0), u, ph.act + ph.del.indexOf(i) * 0.5, { size: 0.9 });
      if (isNew) fx("spawn", V(SX(i), 0.8, 0), u, tc, { pal: "teal", size: 0.8 });
    });
    panel("desired: web · web:1.4 · 3\n\nactions:\n" + (u > ph.act - 0.3 ? ph.text : "…"), S(lt(0) + 0.6, lt(0) + 1.2, u), "");
    label("orphan app", V(SX(3), 2.6, 0), "small red", win(PH[1].from + 0.8, PH[1].act + 0.6, u, 0.3) * (k === 1 ? 1 : 0));
    label("old image", V(SX(4), 2.6, 0), "small red", win(PH[1].from + 0.8, PH[1].act + 0.6, u, 0.3) * (k === 1 ? 1 : 0));
    label("Pending counts as good", V(SX(2), 2.6, 0), "small amber", S(PH[1].act + 1.4, PH[1].act + 2.0, u) * (k === 1 ? 1 : 0));
    label("4 good > 3 → keep Running, then by name", V(9.4, 3.2, 0), "tag amber", S(PH[2].from + 0.6, PH[2].from + 1.2, u) * (k === 2 ? 1 : 0));
    label("run again → [] · idempotent", V(9.4, 3.2, 0), "tag teal", S(PH[3].act, PH[3].act + 0.6, u) * (k === 3 ? 1 : 0));
    fx("sparkle", V(SX(1), 1.6, 0), u, PH[3].act, { pal: "teal", size: 1.4 });
    keyTag("Create only the difference", S(lt(1) + 3.0, lt(1) + 3.8, u), "teal");
  } };
})();

// 4 · Services: stable name over changing pods; ClusterIP / NodePort / LoadBalancer / Ingress; a selector typo
const B4 = (() => {
  const g = new THREE.Group();
  const svc = new THREE.Group(); svc.add(at3(cyl(0.9, 0.4, mat(C.teal, { e: C.teal, ei: 0.5 })), 0, 1.0, 0)); svc.add(at3(cyl(0.45, 0.8, mat(0x1c2a35)), 0, 0.4, 0)); at3(svc, 5.0, 0, 0); g.add(svc);
  const PZ = [-2.6, 0, 2.6]; const pods = PZ.map((z) => { const p = pod(C.blue, 1); at3(p, 10.6, 0, z); p.scale.setScalar(0.85); g.add(p); return p; });
  const pk = pool(g, 8, C.teal, 0.26);
  const ing = new THREE.Group(); ing.add(at3(box(0.3, 2.0, 1.8, mat(C.amber, { e: C.amber, ei: 0.4, op: 0.5 }), 0.05), 0, 1.0, 0)); at3(ing, 2.2, 0, 0); g.add(ing);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(8.0, 7.5, 13), V(8.0, 0.8, 0)]], 0.4);
    const rep = lt(0) + 2.4, broke = lt(2) + 0.6;
    pods.forEach((p, i) => { const d = i === 1 ? S(rep, rep + 0.4, u) - S(rep + 1.0, rep + 1.4, u) : 0; pop(p, 0.85 * (1 - Math.max(0, d))); paintPod(p, u > broke ? colLerp(C.blue, C.grey, S(broke, broke + 0.5, u)) : new THREE.Color(C.blue)); });
    pop(ing, S(lt(1) + 4.0, lt(1) + 4.5, u) * (1 - S(lt(2) - 0.4, lt(2), u)));
    stream(pk, u, lt(0) + 0.6, broke, 0.4, 1.3, (m, ts) => { const i = ts > rep - 1.3 && ts < rep + 1.4 ? [0, 2][m % 2] : m % 3; return { pts: [V(5.0, 1.2, 0), V(7.5, 1.4, PZ[i] * 0.5), V(10.2, 0.8, PZ[i])], smooth: true }; });
    label("Service web · web.default.svc", V(5.0, 2.2, 0), "tag teal", S(lt(0) + 4.0, lt(0) + 4.6, u) * (1 - S(lt(2) + 2.0, lt(2) + 2.4, u)));
    label(u < rep + 0.7 ? "10.1.2.9" : "10.1.4.3 (new pod)", V(10.6, 1.9, 0), "code " + (u < rep + 0.7 ? "" : "amber"), S(lt(0) + 1.0, lt(0) + 1.6, u) * (1 - S(lt(1), lt(1) + 0.4, u)));
    label("ClusterIP · inside", V(5.0, -0.5, 1.4), "small teal", S(lt(1) + 0.4, lt(1) + 1.0, u) * (1 - S(lt(2), lt(2) + 0.4, u)));
    label("NodePort / LoadBalancer · outside", V(5.0, -0.5, 2.6), "small", S(lt(1) + 1.8, lt(1) + 2.4, u) * (1 - S(lt(2), lt(2) + 0.4, u)));
    label("Ingress · /shop → web", V(2.2, 2.6, 0), "tag amber", S(lt(1) + 4.2, lt(1) + 4.8, u) * (1 - S(lt(2), lt(2) + 0.4, u)));
    label("selector: app: web", V(7.6, 2.6, 0), "code", S(lt(2) + 0.2, lt(2) + 0.6, u));
    PZ.forEach((z, i) => label(u < broke ? "app: web" : "app: website", V(12.4, 0.6, z), "small " + (u < broke ? "teal" : "red"), S(lt(2) + 0.2, lt(2) + 0.6, u)));
    panel("$ kubectl get endpoints web\nNAME   ENDPOINTS\nweb    <none>", S(broke + 2.0, broke + 2.6, u), "red");
    fx("poof", V(10.6, 0.8, 0), u, rep, { size: 0.9 });
    fx("spawn", V(10.6, 0.8, 0), u, rep + 1.0, { pal: "teal", size: 0.8 });
    fx("boom", V(7.5, 1.4, 0), u, broke + 0.8, { size: 0.9, pal: "smoke" });
    keyTag("Selectors match labels exactly", S(broke + 3.0, broke + 3.8, u), "red");
  } };
})();

lessonRun({
  course: "Production", n: 17, title: "Kubernetes basics", color: C.violet,
  takeaway: "Declare what you want; controllers reconcile it; Services find pods by label.",
  beats: [
    { t: "Pods, deployments", scene: FILM[17] },
    { t: "The control plane", scene: B2 },
    { t: "One reconcile pass", scene: B3 },
    { t: "Services and labels", scene: B4 },
  ],
});
