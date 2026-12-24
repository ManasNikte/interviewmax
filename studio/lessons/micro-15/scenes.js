// Lesson video micro-15 · Containers (Docker). Beat 1 reuses the film's containers scene; beats 2-4 cover layers and
// the build cache (the code problem: first matching layer and everything after it rebuild), multi-stage builds,
// .dockerignore and image hygiene, and containers as processes (namespaces, cgroups) vs VMs.
// Every frame is a pure function of (u, lt).
import { THREE, C, S, V, lerp, clamp, win, glow, mat, box, at, setOpacity, pop, tint, colLerp, cell, glassBox,
  label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, crate, paintCrate, fly, arc, pool, orb } from "../../kits/micro/kit.js";

const panel = (text, a, cls = "", y = 290, x = 110) => screenLabel(text, x, y, "panel " + cls, a);

// 2 · Layers and the cache
const B2 = (() => {
  const g = new THREE.Group();
  const K = ["F", "P", "N", "A", "B"], NM = { F: "FROM node:20", P: "COPY package*.json", N: "RUN npm ci", A: "COPY . .", B: "RUN npm run build" };
  const slabs = Object.fromEntries(K.map((k) => { const s = cell(C.blue, 3.0, 0.5, 1.6, 0.35); g.add(s); return [k, s]; }));
  const chip = box(0.9, 0.25, 0.5, glow(C.amber, 1.0), 0.04); g.add(chip);
  const LX = 6.4, ly = (i) => 0.3 + i * 0.66;
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(5.4, 5.6, 13.5), V(5.4, 1.7, 0)]], 0.5);
    const bad = S(lt(3) + 0.2, lt(3) + 1.2, u) * (1 - S(lt(4) + 0.2, lt(4) + 1.0, u));
    const GOOD = ["F", "P", "N", "A", "B"], BAD = ["F", "A", "N", "B"];
    const hit1 = lt(1) + 3.2, hit2 = lt(3) + 3.6;
    const inBad = u > lt(3) + 0.2 && u < lt(4) + 0.6;
    K.forEach((k) => {
      const gi = GOOD.indexOf(k), bi = BAD.indexOf(k), s = slabs[k];
      const y = bi < 0 ? ly(gi) : lerp(ly(gi), ly(bi), bad);
      at(s, LX + (bi < 0 ? bad * 4 : 0), y, 0); pop(s, S(0.5 + gi * 0.2, 0.9 + gi * 0.2, u) * (bi < 0 ? 1 - bad : 1));
      // colour: cached teal, rebuilt amber (red for the reinstall in the bad order)
      let c = C.blue;
      if (!inBad && u > hit1) c = gi >= 3 ? C.amber : C.teal;
      if (inBad && u > hit2) c = bi >= 1 ? (k === "N" ? C.red : C.amber) : C.teal;
      if (u > lt(4) + 0.6) c = gi >= 3 ? C.amber : C.teal;
      tint(s, c, 0.45);
      const idx = inBad && bi >= 0 ? bi : gi;
      label(`${idx}  ${NM[k]}`, s.position.clone().add(V(1.7, 0, 0.9)), "code " + (c === C.teal ? "teal" : c === C.amber ? "amber" : c === C.red ? "red" : ""), (bi < 0 ? 1 - bad : 1) * S(0.7 + gi * 0.2, 1.1 + gi * 0.2, u));
    });
    // the changed file drops down the stack and lands on the first layer that copies it
    const drop = (t0, y) => { const k = clamp((u - t0) / 1.4); return V(lerp(LX - 1.9, LX - 1.6, k), lerp(4.4, y, k), 0.9); };
    const d1 = u < lt(3) ? drop(hit1 - 1.4, ly(3)) : drop(hit2 - 1.4, ly(1));
    chip.position.copy(d1); pop(chip, win(lt(1) + 1.0, lt(2) - 0.2, u, 0.3) + win(lt(3) + 1.0, lt(4) - 0.2, u, 0.3));
    label("src/app.js", d1.clone().add(V(0, 0.45, 0)), "code amber", win(lt(1) + 1.0, lt(2) - 0.2, u, 0.3) + win(lt(3) + 1.0, lt(4) - 0.2, u, 0.3));
    fx("spark", V(LX - 1.4, ly(3), 0.8), u, hit1, { size: 0.8 });
    fx("fire", V(LX, ly(2), 0.6), u, hit2 + 0.3, { until: lt(4) + 0.4, w: 1.2, size: 0.8 });
    label("rebuild: [3, 4]", V(LX, ly(4) + 0.75, 0), "tag amber", win(hit1 + 0.4, lt(3), u, 0.3));
    label("cached ✓ npm ci skipped", V(LX + 1.2, -0.45, 1.3), "tag teal", win(lt(2) + 0.3, lt(3), u, 0.3));
    label("every code change reinstalls all deps", V(LX + 0.6, ly(3) + 0.8, 0), "tag red", win(hit2 + 0.6, lt(4) + 0.4, u, 0.3));
    label("least changing first, source last", V(LX + 0.6, ly(4) + 0.75, 0), "tag teal", S(lt(4) + 1.4, lt(4) + 2.0, u));
    const goodF = "0  FROM node:20\n1  COPY package.json package-lock.json ./\n2  RUN npm ci\n3  COPY . .\n4  RUN npm run build";
    const badF = "0  FROM node:20\n1  COPY . .\n2  RUN npm ci\n3  RUN npm run build";
    panel(goodF, S(lt(0) + 1.4, lt(0) + 2.0, u) * (1 - S(lt(3), lt(3) + 0.3, u)));
    panel(badF, win(lt(3) + 0.1, lt(4) + 0.2, u, 0.3), "red");
    panel(goodF, S(lt(4) + 0.1, lt(4) + 0.5, u), "teal");
    keyTag("Change rebuilds it + all after", S(lt(1) + 6.0, lt(1) + 6.8, u), "amber");
  } };
})();

// 3 · Small and safe images: multi-stage, .dockerignore, pinned base, non-root, scanning
const B3 = (() => {
  const g = new THREE.Group();
  const big = crate(C.grey, 3.0, 1.8, 1.6); at(big, -4.6, 0, 0); g.add(big);
  const slim = crate(C.teal, 1.6, 0.9, 1.0); at(slim, 0.6, 0, 0); g.add(slim);
  const art = cell(C.amber, 0.45, 0.45, 0.45, 0.6); g.add(art);
  const tray = at(box(3.6, 0.12, 2.6, mat(0x1c2a35, { r: 0.8 }), 0.04), 5.6, 0.06, 0.6); g.add(tray);
  const F = [".git/", "node_modules/", ".env", "src/"];
  const files = F.map((f, i) => { const c = cell(i === 3 ? C.teal : C.red, 0.7, 0.25, 0.5, 0.5); g.add(c); return c; });
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(-1.6, 6.4, 13.5), V(-1.6, 1.0, 0)], [lt(2), V(2.4, 6.6, 13.5), V(2.6, 0.9, 0.4), 2.5], [lt(3), V(0.6, 6.8, 14.5), V(0.8, 1.0, 0.2), 2.5]], 0.5);
    pop(big, S(0.5, 1.0, u) * (1 - 0.7 * S(lt(1), lt(1) + 0.8, u)));
    pop(slim, S(lt(0) + 2.4, lt(0) + 2.9, u));
    const ak = (u - lt(0) - 3.4) / 1.6; fly(art, arc(V(-4.6, 2.0, 0), V(0.6, 1.0, 0), 1.8), ak, true);
    if (ak >= 1) { art.visible = true; art.position.set(0.6, 1.15, 0); }
    label("build stage: compilers, dev deps", V(-4.6, 2.5, 0), "tag", S(lt(0) + 1.4, lt(0) + 2.0, u) * (1 - S(lt(1), lt(1) + 0.6, u)));
    label("COPY --from=build /app/dist", V(-2.0, 3.1, 0), "code amber", win(lt(0) + 3.2, lt(1) + 2.0, u, 0.3));
    label("runtime: slim", V(0.6, 1.9, 0), "tag teal", S(lt(0) + 2.8, lt(0) + 3.3, u) * (1 - S(lt(3) - 0.2, lt(3) + 0.2, u)));
    label("not shipped", V(-4.6, 2.2, 0), "tag dim", S(lt(1) + 0.6, lt(1) + 1.2, u));
    // the build context: three paths are ignored and never sent; only src/ goes in
    pop(tray, S(lt(2) - 0.4, lt(2) + 0.2, u));
    files.forEach((c, i) => {
      const base = V(4.5 + (i % 2) * 2.0, 0.3, i < 2 ? 0 : 1.3);
      const out = i < 3 ? S(lt(2) + 2.6 + i * 0.4, lt(2) + 3.2 + i * 0.4, u) : 0;
      const go = i === 3 ? S(lt(2) + 4.4, lt(2) + 5.6, u) : 0;
      const p = base.clone(); p.y += out * 1.2; p.z += out * 1.4;
      if (go > 0) p.copy(base.clone().lerp(V(0.6, 1.4, 0), go)).add(V(0, Math.sin(go * Math.PI) * 1.5, 0));
      c.position.copy(p); pop(c, S(lt(2) + 0.2 + i * 0.2, lt(2) + 0.6 + i * 0.2, u) * (1 - S(lt(2) + 3.4 + i * 0.4, lt(2) + 3.8 + i * 0.4, u) * (i < 3 ? 1 : 0)) * (1 - (i === 3 ? S(lt(2) + 5.4, lt(2) + 5.7, u) : 0)));
      label(F[i], p.clone().add(V(0, 0.42, 0.3)), "code " + (i < 3 ? "red" : "teal"), c.visible ? S(lt(2) + 0.4 + i * 0.2, lt(2) + 0.8 + i * 0.2, u) : 0);
    });
    label(".dockerignore", V(5.6, 2.2, 0.6), "tag red", S(lt(2) + 2.2, lt(2) + 2.8, u) * (1 - S(lt(3) - 0.2, lt(3) + 0.2, u)));
    label("build context", V(5.6, -0.4, 2.2), "small", S(lt(2) + 0.2, lt(2) + 0.8, u) * (1 - S(lt(3) - 0.2, lt(3) + 0.2, u)));
    // hygiene tags on the runtime image
    const H = [["FROM node:20.11-alpine ✓   node:latest ✗", "teal"], ["USER app  (non-root)", "teal"], ["scan for CVEs ✓", "teal"]];
    H.forEach(([t, c], i) => label(t, V(0.6, 2.0 + i * 0.6, 0), "code " + c, S(lt(3) + 0.6 + i * 2.6, lt(3) + 1.2 + i * 2.6, u)));
    fx("sparkle", V(0.6, 1.0, 0), u, lt(3) + 6.8, { pal: "teal", size: 1.1 });
    keyTag("Ship only what runs", S(lt(1) + 2.6, lt(1) + 3.4, u), "teal");
  } };
})();

// 4 · Processes, not VMs: own kernels on a hypervisor vs processes sharing one kernel, fenced by namespaces and cgroups
const B4 = (() => {
  const g = new THREE.Group();
  const hwL = at(box(5.6, 0.3, 2.6, mat(C.grey, { r: 0.7 }), 0.04), -4.4, 0.15, 0); g.add(hwL);
  const hyp = at(box(5.2, 0.3, 2.3, mat(C.amber, { e: C.amber, ei: 0.25 }), 0.04), -4.4, 0.5, 0); g.add(hyp);
  const vms = [-5.7, -3.1].map((x) => { const v = new THREE.Group(); v.add(at(box(2.2, 0.3, 1.9, mat(C.violet, { e: C.violet, ei: 0.3 }), 0.04), 0, 0, 0)); const a = cell(C.blue, 1.0, 0.8, 1.0, 0.4); at(a, 0, 0.6, 0); v.add(a); at(v, x, 0.85, 0); g.add(v); return v; });
  const hwR = at(box(6.4, 0.3, 2.6, mat(C.grey, { r: 0.7 }), 0.04), 3.8, 0.15, 0); g.add(hwR);
  const ker = at(box(6.0, 0.3, 2.3, mat(C.violet, { e: C.violet, ei: 0.3 }), 0.04), 3.8, 0.5, 0); g.add(ker);
  const CX = [1.7, 3.8, 5.9];
  const cs = CX.map((x) => { const c = crate(C.teal, 1.4, 0.8, 0.9); at(c, x, 0.65, 0); g.add(c); return c; });
  const fences = CX.map((x) => { const f = glassBox(1.8, 1.4, 1.4, C.teal, 0.1); at(f, x, 1.35, 0); g.add(f); return f; });
  const bars = CX.map((x) => { const b = box(1.4, 0.12, 0.12, glow(C.amber, 0.9), 0.02); g.add(b); return b; });
  const vbar = box(1, 0.12, 0.12, glow(C.violet, 0.9), 0.02); g.add(vbar);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(0.1, 6.0, 14.0), V(0.1, 1.0, 0)]], 0.5);
    [hwL, hyp].forEach((o, i) => pop(o, S(0.5 + i * 0.3, 0.9 + i * 0.3, u)));
    vms.forEach((v, i) => pop(v, S(lt(0) + 1.6 + i * 0.4, lt(0) + 2.1 + i * 0.4, u)));
    [hwR, ker].forEach((o, i) => pop(o, S(lt(1) - 0.2 + i * 0.3, lt(1) + 0.2 + i * 0.3, u)));
    cs.forEach((c, i) => pop(c, S(lt(1) + 0.4 + i * 0.25, lt(1) + 0.8 + i * 0.25, u)));
    fences.forEach((f, i) => setOpacity(f, S(lt(1) + 2.6 + i * 0.3, lt(1) + 3.2 + i * 0.3, u)));
    bars.forEach((b, i) => { const k = S(lt(2) + 1.0 + i * 0.3, lt(2) + 1.8 + i * 0.3, u) * 0.5; b.scale.set(Math.max(0.01, k), 1, 1); at(b, CX[i] - 0.7 + 0.7 * k, 2.25, 0.7); b.visible = k > 0.01; });
    // start race: a new container starts at once; a VM first boots a whole kernel
    const st = lt(3) + 0.4, boot = S(st, st + 6, u);
    vbar.scale.set(Math.max(0.01, boot * 2.2), 1, 1); at(vbar, -5.5 + 1.1 * boot, 2.35, 0.7); vbar.visible = u > st && u < lt(3) + 7;
    fx("spawn", V(3.8, 2.4, 0.4), u, st, { pal: "teal", size: 1.0 });
    label("hardware", V(-4.4, -0.35, 1.6), "small", S(0.6, 1.2, u));
    label("hypervisor", V(-1.2, 0.5, 1.3), "small amber", S(0.8, 1.4, u));
    label("VM: own kernel + app", V(-4.4, 2.4, 0), "tag violet", S(lt(0) + 2.2, lt(0) + 2.8, u) * (1 - S(lt(3), lt(3) + 0.4, u)));
    label("one host kernel, shared", V(3.8, -0.35, 1.6), "tag violet", S(lt(1) + 0.4, lt(1) + 1.0, u));
    label("namespaces: own pid · net · files view", V(3.8, 2.75, 0), "tag teal", S(lt(1) + 3.0, lt(1) + 3.6, u) * (1 - S(lt(2), lt(2) + 0.4, u)));
    label("cgroups: 0.5 CPU · 256 MB", V(3.8, 2.75, 0), "tag amber", S(lt(2) + 0.8, lt(2) + 1.4, u) * (1 - S(lt(3), lt(3) + 0.4, u)));
    label("container: running in ms ✓", V(3.8, 2.75, 0), "tag teal", S(st + 0.4, st + 0.9, u));
    label("VM: booting a kernel…", V(-4.4, 2.75, 0), "tag dim", win(st + 0.2, lt(3) + 7, u, 0.3));
    keyTag("Containers share the host kernel", S(lt(1) + 4.6, lt(1) + 5.4, u), "violet");
  } };
})();

lessonRun({
  course: "Microservices", n: 15, title: "Containers (Docker)", color: C.teal,
  takeaway: "One image everywhere: dependencies before source, slim and non-root, sharing one kernel.",
  beats: [
    { t: "One image, everywhere", scene: FILM[15] },
    { t: "Layers and the cache", scene: B2 },
    { t: "Small, safe images", scene: B3 },
    { t: "Processes, not VMs", scene: B4 },
  ],
});
