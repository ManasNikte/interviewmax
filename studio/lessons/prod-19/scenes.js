// Lesson video prod-19 · CI/CD pipeline. Beat 1 reuses the film's CI/CD scene; beats 2-5 cover stage order and
// stop-at-first-failure, build once + promote (delivery vs deployment), one pipeline run with rollback and skipped stages
// (the code problem), and expand/contract migrations + progressive delivery. Every frame is a pure function of (u, lt).
import { THREE, C, S, V, win, lerp, mat, box, cell, glow, tint, colLerp, setOpacity, label, screenLabel, keyTag, camKeys, fx, pop, dbCyl, packet } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, service, paint, crate, paintCrate, fly, arc, gate, gateTint, conveyor, polyAt } from "../../kits/prod/kit.js";

const panel = (txt, a, cls = "") => screenLabel(txt, 110, 290, "panel " + cls, a);
const at3 = (o, x, y, z) => { o.position.set(x, y, z); return o; };

// 2 · Order by cost: lint + unit in parallel (cached deps), then build, integration, e2e, staging, prod; stop at first failure
const B2 = (() => {
  const g = new THREE.Group();
  const ST = [["lint", 3.6, -1.0], ["unit", 3.6, 1.0], ["build", 6.0, 0], ["integration", 8.4, 0], ["e2e", 10.8, 0], ["staging", 13.2, 0], ["prod", 15.6, 0]];
  const cubes = ST.map(([, x, z]) => { const c = cell(C.dim, 1.2, 0.8, 1.2, 0.4); at3(c, x, 0.4, z); g.add(c); return c; });
  const cache = dbCyl(C.blue, 0.45, 0.7); at3(cache, 1.6, 0, -2.4); g.add(cache);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(9.4, 8.0, 13.5), V(9.4, 0.4, 0)]], 0.3);
    // run A (lines 0-1): every stage passes in order. run B (line 2): unit fails → stop.
    const a0 = lt(0) + 2.0, b0 = lt(2) + 0.4, runB = u > b0 - 0.3;
    const tA = [a0, a0, a0 + 1.2, lt(1) + 0.4, lt(1) + 2.2, lt(1) + 3.6, lt(1) + 4.6];
    cubes.forEach((c, i) => {
      let col = C.dim;
      if (!runB) col = colLerp(C.dim, C.teal, S(tA[i], tA[i] + 0.5, u));
      else if (i === 0) col = colLerp(C.dim, C.teal, S(b0, b0 + 0.4, u));
      else if (i === 1) col = colLerp(C.dim, C.red, S(b0 + 0.6, b0 + 0.9, u));
      else col = new THREE.Color(C.dim).lerp(new THREE.Color(0x1a2128), S(b0 + 1.0, b0 + 1.6, u));
      tint(c, col, 0.4); c.position.y = 0.4 + 0.15 * (!runB ? win(tA[i], tA[i] + 0.8, u, 0.2) : 0);
    });
    pop(cache, S(lt(0) + 4.0, lt(0) + 4.4, u));
    ST.forEach(([n, x, z], i) => label(n, i < 2 ? V(x - 1.3, 0.4, z) : V(x, 1.4, z), "small " + (runB && i === 1 ? "red" : ""), S(0.6 + i * 0.1, 1.0 + i * 0.1, u)));
    label("in parallel · seconds", V(3.6, -0.5, 2.6), "small teal", S(a0 + 0.4, a0 + 1.0, u) * (1 - S(b0 - 0.3, b0, u)));
    label("deps cache", V(3.6, 1.2, -3.0), "small blue", S(lt(0) + 4.4, lt(0) + 4.8, u));
    label("slow e2e only after fast checks pass", V(10.8, -0.6, 2.0), "small amber", S(lt(1) + 2.6, lt(1) + 3.2, u) * (1 - S(b0 - 0.3, b0, u)));
    label("unit ✗ → stop · later stages never run", V(9.4, 2.6, 0), "tag red", S(b0 + 1.0, b0 + 1.6, u));
    fx("boom", V(3.6, 0.9, 1.0), u, b0 + 0.7, { size: 0.9 });
    keyTag("Cheap checks first", S(lt(1) + 4.6, lt(1) + 5.4, u), "teal");
  } };
})();

// 3 · Build once, promote by SHA; a rebuild ships untested bytes; delivery (human) vs deployment (automatic)
const B3 = (() => {
  const g = new THREE.Group();
  const stg = service(C.amber, { w: 1.3, h: 1.6, db: false }); at3(stg, 9.6, 0, -1.6); g.add(stg);
  const prd = service(C.green, { w: 1.5, h: 1.9, db: false }); at3(prd, 14.2, 0, -1.6); g.add(prd);
  const art = crate(C.teal, 1.1, 0.5, 0.8); g.add(art);
  const reb = crate(C.red, 1.1, 0.5, 0.8); g.add(reb);
  const ag = gate(C.dim, 1.8, 2.0, 0.3); ag.rotation.y = Math.PI / 2; at3(ag, 11.9, 0, -1.6); g.add(ag);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(10.6, 7.5, 13), V(10.6, 0.8, -0.4)]], 0.3);
    const t0 = lt(0) + 1.0;
    const path = [V(6.0, 0.3, -1.6), V(9.6, 1.7, -1.6), V(11.9, 1.6, -1.6), V(14.2, 2.0, -1.6)];
    art.position.copy(polyAt(path, S(t0 + 1.4, t0 + 2.6, u) * 0.4 + S(t0 + 3.4, t0 + 4.8, u) * 0.6)); pop(art, S(t0, t0 + 0.4, u));
    const r0 = lt(1) + 0.6; reb.position.copy(V(16.6, 0.3, 0.6)); pop(reb, S(r0, r0 + 0.4, u) * (1 - S(lt(2) - 0.4, lt(2), u)));
    // delivery: the gate waits for a person; deployment: it opens by itself
    const dl = lt(2) + 0.6, dp = lt(2) + 5.4;
    gateTint(ag, u < dl ? C.dim : u < dp ? colLerp(C.amber, C.teal, S(dl + 2.6, dl + 3.0, u)) : C.teal);
    label("web@sha256:9f3a… · commit 7c1e2d", V(art.position.x, art.position.y + 0.8, art.position.z), "code teal", S(t0 + 0.2, t0 + 0.6, u) * (1 - S(lt(1) - 0.2, lt(1) + 0.2, u)));
    label("staging", V(9.6, -0.5, -0.2), "tag amber", S(0.6, 1.2, u)); label("production", V(14.2, -0.5, -0.2), "tag teal", S(0.6, 1.2, u));
    label("same bytes in both", V(11.9, 3.4, -1.6), "small teal", S(t0 + 4.8, t0 + 5.4, u) * (1 - S(lt(1), lt(1) + 0.4, u)));
    label("rebuilt for prod: newer packages · never tested", V(14.0, 1.2, 2.4), "tag red", S(r0 + 0.4, r0 + 1.0, u) * (1 - S(lt(2) - 0.4, lt(2), u)));
    label("delivery: a person approves", V(11.9, 3.4, -1.6), "tag amber", win(dl, dp, u, 0.3));
    label("deployment: automatic", V(11.9, 3.4, -1.6), "tag teal", S(dp, dp + 0.5, u));
    fx("boom", V(16.6, 0.8, 0.6), u, r0 + 0.5, { size: 0.9, pal: "smoke" });
    fx("spark", V(14.2, 2.0, -1.6), u, t0 + 4.8, { size: 0.9 });
    keyTag("Build once · promote the digest", S(t0 + 5.0, t0 + 5.8, u), "teal");
  } };
})();

// 4 · One pipeline run (the code problem): v42 on main; smoke-prod fails → roll back staging + prod to v41; skipped stages
const B4 = (() => {
  const g = new THREE.Group();
  const ST = ["build", "unit", "deploy-staging", "smoke-staging", "deploy-prod", "smoke-prod"];
  const SX = (i) => 8.4 + i * 1.6;
  const chips = ST.map((_, i) => { const c = cell(C.dim, 1.2, 0.4, 0.9, 0.4); at3(c, SX(i), 0.2, 1.6); g.add(c); return c; });
  const stg = service(C.amber, { w: 1.2, h: 1.5, db: false }); at3(stg, 10.8, 0, -2.4); g.add(stg);
  const prd = service(C.green, { w: 1.3, h: 1.7, db: false }); at3(prd, 15.2, 0, -2.4); g.add(prd);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(12.4, 8.0, 13), V(12.4, 0.6, -0.4)]], 0.3);
    const r0 = lt(1) + 0.2, dt = 1.1, T = ST.map((_, i) => r0 + i * dt), fail = T[5] + 0.6, rb = lt(2) + 0.8, br = lt(3) + 0.4;
    const fb = u > br - 0.3;   // feature-branch run
    chips.forEach((c, i) => {
      let col;
      if (!fb) col = i === 5 ? colLerp(C.dim, C.red, S(fail, fail + 0.3, u)) : colLerp(C.dim, C.teal, S(T[i], T[i] + 0.3, u));
      else col = i >= 4 ? new THREE.Color(C.grey).lerp(new THREE.Color(0x1a2128), S(br + 2.4, br + 3.0, u)) : colLerp(C.dim, C.teal, S(br + 0.3 + i * 0.4, br + 0.6 + i * 0.4, u));
      tint(c, col, 0.4);
    });
    const vS = fb ? "v42" : u < T[2] + 0.4 ? "v41" : u < rb ? "v42" : "v41", vP = fb ? "v41" : u < T[4] + 0.4 ? "v41" : u < rb ? "v42" : "v41";
    paint(stg, new THREE.Color(vS === "v42" ? C.teal : C.amber)); paint(prd, new THREE.Color(vP === "v42" ? C.teal : C.green));
    label(fb ? "v42 on feature/x" : "v42 on main", V(9.0, 2.8, 1.6), "tag violet", S(lt(0) + 0.4, lt(0) + 1.0, u));
    ST.forEach((n, i) => label(n, V(SX(i), -0.4 - (i % 2) * 0.5, 2.6), "small " + (!fb && i === 5 && u > fail ? "red" : fb && i >= 4 && u > br + 2.4 ? "dim" : ""), S(lt(0) + 1.0 + i * 0.1, lt(0) + 1.4 + i * 0.1, u)));
    label(`staging: ${vS}`, V(10.8, 2.4, -2.4), "code " + (vS === "v42" ? "teal" : "amber"), S(lt(0) + 2.0, lt(0) + 2.6, u));
    label(`prod: ${vP}`, V(15.2, 2.6, -2.4), "code " + (vP === "v42" ? "teal" : ""), S(lt(0) + 2.0, lt(0) + 2.6, u));
    panel("failed: smoke-prod\nrolledBack: [prod, staging]\nlive: { staging: v41, prod: v41 }", S(rb + 0.4, rb + 1.0, u) * (1 - S(br - 0.3, br, u)), "red");
    label("skipped: not main · can't fail", V(14.0, 1.6, 1.6), "tag", S(br + 2.6, br + 3.2, u));
    fx("boom", V(SX(5), 0.6, 1.6), u, fail, { size: 0.9 });
    fx("ring", V(13.0, 0.4, -2.4), u, rb, { flat: 0.4, pal: "ice", size: 1.6 });
    keyTag("Roll back what this run touched", S(rb + 1.0, rb + 1.8, u), "amber");
  } };
})();

// 5 · Migrations: rename breaks rollback; expand → backfill → switch → contract later; progressive delivery
const B5 = (() => {
  const g = new THREE.Group();
  const db = dbCyl(C.blue, 1.0, 1.6); at3(db, 6.4, 0, 0); g.add(db);
  const colOld = box(1.6, 0.5, 0.8, mat(C.blue, { e: C.blue, ei: 0.4 }), 0.05), colNew = box(1.6, 0.5, 0.8, mat(C.teal, { e: C.teal, ei: 0.4 }), 0.05); g.add(colOld, colNew);
  const app = crate(C.violet, 1.4, 0.8, 1.0); at3(app, 12.4, 0, 0); g.add(app);
  const q = packet(C.amber, 0.3); g.add(q);
  const fill = Array.from({ length: 4 }, () => { const p = packet(C.teal, 0.2); g.add(p); return p; });
  const can = crate(C.amber, 0.9, 0.6, 0.8); at3(can, 14.6, 0, 2.2); g.add(can);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(9.8, 7.0, 13), V(9.8, 0.8, 0)]], 0.3);
    // phase 1 (line 1): rename in place; rolled-back v1 queries `name` → error
    const ren = lt(1) + 0.4, q1 = lt(1) + 2.6, ex = lt(2) - 0.2;
    const p2 = u > ex;
    at3(colOld, 8.8, 0.3, -1.0); at3(colNew, 8.8, 0.3, 1.0);
    pop(colOld, p2 ? 1 - S(lt(2) + 6.4, lt(2) + 6.9, u) : 1 - S(ren, ren + 0.4, u));
    pop(colNew, p2 ? S(lt(2) + 0.6, lt(2) + 1.0, u) : S(ren + 0.3, ren + 0.7, u));
    fly(q, arc(V(11.8, 0.6, 0), V(9.4, 0.5, -1.0), 0.8), (u - q1) / 1.0, true); if (p2) q.visible = false;
    fill.forEach((p, i) => fly(p, [V(8.8, 0.6, -0.6), V(8.8, 0.6, 0.6)], p2 ? (u - lt(2) - 2.4 - i * 0.3) / 0.6 : -1));
    paintCrate(app, new THREE.Color(!p2 ? C.blue : u > lt(2) + 4.2 ? C.teal : C.violet), 0.3);
    pop(can, S(lt(3) + 0.4, lt(3) + 0.8, u));
    label("users table", V(6.4, 2.2, 0), "tag blue", S(0.6, 1.2, u));
    label("name", V(8.8, 1.0, -1.0), "code", p2 ? S(ex, ex + 0.4, u) * (1 - S(lt(2) + 6.4, lt(2) + 6.9, u)) : 1 - S(ren, ren + 0.4, u));
    label("full_name", V(8.8, 1.0, 1.0), "code teal", p2 ? S(lt(2) + 0.8, lt(2) + 1.2, u) : S(ren + 0.5, ren + 0.9, u));
    label(!p2 ? "code rolled back to v1" : u > lt(2) + 4.2 ? "code v2 reads full_name" : "code v1 reads name", V(12.4, 1.6, 0), "small", S(lt(1) + 1.6, lt(1) + 2.2, u));
    label("v1: SELECT name → column does not exist", V(10.6, 2.6, -1.0), "tag red", win(q1 + 1.0, ex, u, 0.3));
    label("rollback restores code, not schema", V(9.8, 3.4, 0), "small", S(lt(0) + 1.2, lt(0) + 1.8, u) * (1 - S(lt(1), lt(1) + 0.4, u)));
    const steps = ["1 add full_name", "2 backfill", "3 switch code", "4 drop name (later release)"];
    steps.forEach((s, i) => label(s, V(9.6, 3.4 - i * 0.45, 0), "small " + (i === 3 ? "amber" : "teal"), S(lt(2) + 0.6 + i * 1.9, lt(2) + 1.1 + i * 1.9, u) * (1 - S(lt(3) - 0.3, lt(3), u))));
    label("canary · blue/green · feature flags", V(14.0, 2.0, 2.2), "tag amber", S(lt(3) + 0.6, lt(3) + 1.2, u));
    fx("boom", V(9.4, 0.6, -1.0), u, q1 + 1.0, { size: 0.9 });
    fx("poof", V(8.8, 0.5, -1.0), u, lt(2) + 6.4, { size: 0.8 });
    keyTag("Expand, then contract", S(lt(2) + 2.0, lt(2) + 2.8, u), "teal");
  } };
})();

lessonRun({
  course: "Production", n: 19, title: "CI/CD pipeline", color: C.teal,
  takeaway: "Cheap checks first, one artifact promoted by SHA, automatic rollback, expand-then-contract.",
  beats: [
    { t: "Build, test, promote", scene: FILM[19] },
    { t: "Fast feedback first", scene: B2 },
    { t: "Build once", scene: B3 },
    { t: "A run with a rollback", scene: B4 },
    { t: "Safe migrations", scene: B5 },
  ],
});
