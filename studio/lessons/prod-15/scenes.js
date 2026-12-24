// Lesson video prod-15 · Docker images. Beat 1 reuses the film's Docker-images scene; beats 2-5 cover sequential cache
// invalidation and layer order, why a later delete doesn't shrink (the code problem's size rules), multi-stage builds,
// and image vs container + safe images. Every frame is a pure function of (u, lt).
import { THREE, C, S, V, win, lerp, mat, box, glow, tint, colLerp, setOpacity, label, screenLabel, keyTag, camKeys, fx, pop, packet } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, fly } from "../../kits/prod/kit.js";

const panel = (txt, a, cls = "") => screenLabel(txt, 110, 290, "panel " + cls, a);
const at3 = (o, x, y, z) => { o.position.set(x, y, z); return o; };
const slab = (g, color, w = 4.2, d = 2.2) => { const b = box(w, 1, d, mat(color, { e: color, ei: 0.3, r: 0.5 }), 0.05); g.add(b); return b; };
// place a slab of height h (world units) with its bottom at y0
const put = (b, x, y0, h, z = 0) => { b.scale.y = Math.max(0.03, h); b.position.set(x, y0 + Math.max(0.03, h) / 2, z); };

// 2 · The cache order: change step n → n onward rebuilds; COPY . . before npm ci vs manifests first
const B2 = (() => {
  const g = new THREE.Group();
  const SL = Array.from({ length: 5 }, () => slab(g, C.blue));
  const X = 8.0;
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(8.2, 5.8, 11.5), V(8.2, 1.4, 0)]], 0.4);
    const ph = u < lt(1) - 0.2 ? 0 : u < lt(2) - 0.2 ? 1 : 2;
    const P = [
      { n: 5, names: ["FROM", "step 2", "step 3", "step 4", "step 5"], edit: lt(0) + 7.0, from: 2, t0: lt(0) },
      { n: 3, names: ["FROM node:20-slim", "COPY . .", "RUN npm ci"], edit: lt(1) + 2.6, from: 1, t0: lt(1) - 0.2 },
      { n: 4, names: ["FROM node:20-slim", "COPY package*.json ./", "RUN npm ci", "COPY . ."], edit: lt(2) + 7.6, from: 3, t0: lt(2) - 0.2 },
    ][ph];
    SL.forEach((b, i) => {
      const on = i < P.n, k = S(P.t0 + 0.2 + i * 0.15, P.t0 + 0.5 + i * 0.15, u);
      const rb = i >= P.from ? S(P.edit + (i - P.from) * 0.35, P.edit + 0.3 + (i - P.from) * 0.35, u) : 0;
      put(b, X, i * 0.62 + 0.5 * rb * (1 - S(P.edit + 1.2 + (i - P.from) * 0.35, P.edit + 1.6 + (i - P.from) * 0.35, u)), 0.5);
      pop(b, on ? k : 0); b.scale.y = 0.5;
      tint(b, colLerp(i === 0 ? C.blue : C.violet, C.amber, rb), 0.3 + 0.3 * rb);
      if (on) {
        label(P.names[i], V(X, i * 0.62 + 0.25, 1.2), "ink", k);
        label(u > P.edit && i < P.from ? "CACHED" : u > P.edit ? "rebuilt" : "", V(X + 3.0, i * 0.62 + 0.25, 1.1), "small " + (i < P.from ? "teal" : "amber"), u > P.edit + 0.2 + Math.max(0, i - P.from) * 0.35 ? 1 : 0);
      }
    });
    label("edit step 3", V(X - 3.4, 2 * 0.62 + 0.25, 1.1), "code amber", win(P.edit - 0.8, P.edit + 2.4, u, 0.3) * (ph === 0 ? 1 : 0));
    label("code edit", V(X - 3.4, 1 * 0.62 + 0.25, 1.1), "code amber", win(P.edit - 0.8, P.edit + 2.4, u, 0.3) * (ph === 1 ? 1 : 0));
    label("reinstalls every dependency", V(X, 3 * 0.62 + 0.5, 0.8), "tag red", S(P.edit + 1.2, P.edit + 1.8, u) * (ph === 1 ? 1 : 0));
    label("code edit → only the last layer", V(X, 4 * 0.62 + 0.5, 0.8), "tag teal", S(P.edit + 1.2, P.edit + 1.8, u) * (ph === 2 ? 1 : 0));
    panel("FROM node:20-slim\nCOPY . .\nRUN npm ci", ph === 1 ? S(lt(1) - 0.2, lt(1) + 0.4, u) * (1 - S(lt(2) - 0.4, lt(2) - 0.1, u)) : 0, "red");
    panel("FROM node:20-slim\nCOPY package*.json ./\nRUN npm ci\nCOPY . .", ph === 2 ? S(lt(2) - 0.1, lt(2) + 0.5, u) : 0, "teal");
    fx("spark", V(X, P.from * 0.62 + 0.4, 1.0), u, P.edit, { size: 1.0 });
    keyTag("Dependencies before code", S(lt(2) + 3.0, lt(2) + 3.8, u), "teal");
  } };
})();

// 3 · Deleting doesn't shrink: sizes per layer (1 unit = 100 MB), whiteout vs cleanup in the same RUN
const B3 = (() => {
  const g = new THREE.Group();
  const A = { base: slab(g, C.blue, 2.4, 1.8), cache: slab(g, C.amber, 2.4, 1.8), gcc: slab(g, C.violet, 2.4, 1.8), src: slab(g, C.teal, 2.4, 1.8), rm: slab(g, C.grey, 2.4, 1.8) };
  const B = { base: slab(g, C.blue, 2.4, 1.8), gcc: slab(g, C.violet, 2.4, 1.8), src: slab(g, C.teal, 2.4, 1.8), tmp: slab(g, C.amber, 2.4, 1.8) };
  const XA = 8.6, XB = 14.6;
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(9.2, 5.6, 13.5), V(9.2, 1.4, 0)]], 0.4);
    const p = (t) => S(t, t + 0.4, u);
    put(A.base, XA, 0, 0.8); pop(A.base, p(lt(0) + 0.6)); A.base.scale.y = 0.8;
    put(A.cache, XA, 0.82, 0.4); A.cache.scale.x = A.cache.scale.z = p(lt(0) + 2.4); A.cache.visible = p(lt(0) + 2.4) > 0.01;
    put(A.gcc, XA, 1.24, 1.2); A.gcc.scale.x = A.gcc.scale.z = p(lt(0) + 4.4); A.gcc.visible = p(lt(0) + 4.4) > 0.01;
    put(A.src, XA, 2.46, 0.08); A.src.scale.x = A.src.scale.z = p(lt(0) + 8.4); A.src.visible = p(lt(0) + 8.4) > 0.01;
    put(A.rm, XA, 2.56, 0.04); A.rm.scale.x = A.rm.scale.z = p(lt(1) + 0.6); A.rm.visible = p(lt(1) + 0.6) > 0.01;
    const hid = S(lt(1) + 1.6, lt(1) + 2.2, u); setOpacity(A.cache, 1 - 0.6 * hid);
    const b0 = lt(2) + 0.6, gone = S(b0 + 1.6, b0 + 2.0, u);
    put(B.base, XB, 0, 0.8); B.base.scale.x = B.base.scale.z = p(b0); B.base.visible = p(b0) > 0.01;
    put(B.tmp, XB, 0.82, 0.4); B.tmp.scale.x = B.tmp.scale.z = p(b0 + 0.8) * (1 - gone); B.tmp.visible = p(b0 + 0.8) * (1 - gone) > 0.01;
    put(B.gcc, XB, 0.82 + 0.4 * (1 - gone), 1.2); B.gcc.scale.x = B.gcc.scale.z = p(b0 + 1.0); B.gcc.visible = p(b0 + 1.0) > 0.01;
    put(B.src, XB, 2.04 + 0.4 * (1 - gone), 0.08); B.src.scale.x = B.src.scale.z = p(b0 + 2.4); B.src.visible = p(b0 + 2.4) > 0.01;
    panel("FROM base            80 MB\nRUN  add apt cache   40\n     add gcc        120\nCOPY src              5\nRUN  rm apt cache     0", S(lt(0) + 0.2, lt(0) + 0.8, u) * (1 - S(lt(2) - 0.3, lt(2) + 0.2, u)), "");
    panel("FROM base            80 MB\nRUN  add apt cache\n     add gcc\n     rm apt cache  120\nCOPY src              5", S(lt(2) - 0.2, lt(2) + 0.4, u), "teal");
    label("base 80", V(XA + 1.9, 0.4, 0.9), "small", p(lt(0) + 0.8));
    label("apt cache 40", V(XA + 2.2, 1.02, 0.9), "small amber", p(lt(0) + 2.6) * (1 - hid));
    label("hidden, still shipped: 40", V(XA + 2.6, 1.02, 0.9), "small red", hid);
    label("gcc 120", V(XA + 1.9, 1.84, 0.9), "small violet", p(lt(0) + 4.6));
    label("src 5", V(XA + 1.9, 2.5, 0.9), "small teal", p(lt(0) + 8.6));
    label("rm → whiteout, frees 0", V(XA, 3.0, 0.9), "code", p(lt(1) + 0.8) * (1 - S(lt(1) + 4.0, lt(1) + 4.4, u)));
    label("245 MB · 40 wasted", V(XA, 3.1, 0.9), "tag red", S(lt(1) + 4.2, lt(1) + 4.8, u));
    label("205 MB · 0 wasted", V(XB, 2.7, 0.9), "tag teal", S(b0 + 3.4, b0 + 4.0, u));
    fx("poof", V(XB, 1.0, 0.6), u, b0 + 1.6, { size: 1.0 });
    keyTag("Clean up in the same RUN", S(b0 + 4.2, b0 + 5.0, u), "teal");
  } };
})();

// 4 · Multi-stage: a fat builder, a tiny runtime stage that copies only the artifact (1 unit = 250 MB)
const B4 = (() => {
  const g = new THREE.Group();
  const XA = 5.2, XB = 11.0;
  const bb = slab(g, C.grey, 2.6, 2.0), bs = slab(g, C.teal, 2.6, 2.0), bm = slab(g, C.violet, 2.6, 2.0);
  const app = box(0.5, 0.3, 0.5, glow(C.teal, 1.0), 0.05); g.add(app);
  const fb = slab(g, C.blue, 2.0, 1.6), fa = box(0.5, 0.3, 0.5, glow(C.teal, 1.0), 0.05); g.add(fa);
  const fly1 = packet(C.teal, 0.36); g.add(fly1);
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(8.2, 4.6, 17.5), V(8.2, 2.6, 0)]], 0.4);
    const p = (t) => S(t, t + 0.4, u);
    put(bb, XA, 0, 3.6); bb.scale.x = bb.scale.z = p(lt(0) + 1.6); bb.visible = p(lt(0) + 1.6) > 0.01;
    put(bs, XA, 3.62, 0.06); bs.scale.x = bs.scale.z = p(lt(0) + 2.6); bs.visible = p(lt(0) + 2.6) > 0.01;
    put(bm, XA, 3.7, 1.2); bm.scale.x = bm.scale.z = p(lt(0) + 4.2); bm.visible = p(lt(0) + 4.2) > 0.01;
    at3(app, XA, 5.07, 0); pop(app, p(lt(0) + 7.2));
    const f0 = lt(1) + 0.4; put(fb, XB, 0, 0.2); fb.scale.x = fb.scale.z = p(f0); fb.visible = p(f0) > 0.01;
    fly(fly1, [V(XA, 5.1, 0), V((XA + XB) / 2, 5.6, 0), V(XB, 0.35, 0)], (u - f0 - 1.4) / 1.4);
    at3(fa, XB, 0.36, 0); pop(fa, p(f0 + 2.8));
    label("builder · FROM … AS build", V(XA, -0.5, 1.4), "tag", p(lt(0) + 1.2));
    label("base 900 MB", V(XA + 2.4, 1.8, 0.9), "small", p(lt(0) + 1.8));
    label("modules 300 MB", V(XA + 2.6, 4.3, 0.9), "small violet", p(lt(0) + 4.4));
    label("app.js 2 MB", V(XA, 5.7, 0.4), "code teal", p(lt(0) + 7.4) * (1 - S(f0 + 1.2, f0 + 1.5, u)));
    label("≈ 1,207 MB", V(XA + 2.8, 5.2, 0.9), "tag red", S(lt(0) + 8.4, lt(0) + 9.0, u));
    label("COPY --from=build", V((XA + XB) / 2 + 0.8, 3.2, 0), "code amber", win(f0 + 1.2, f0 + 3.4, u, 0.3));
    label("runtime · base 50 MB", V(XB, -0.5, 1.4), "tag", p(f0 + 0.2));
    label("52 MB", V(XB, 1.3, 0.3), "tag teal", S(f0 + 3.0, f0 + 3.6, u));
    label("slim / distroless base", V(XB, 2.4, 0.3), "small teal", S(lt(2) + 0.4, lt(2) + 1.0, u));
    label(".dockerignore: node_modules .git *.log", V(XB, 3.0, 0.3), "code", S(lt(2) + 1.8, lt(2) + 2.4, u));
    fx("spark", V(XB, 0.6, 0), u, f0 + 2.8, { size: 1.0 });
    keyTag("Only the artifact ships", S(f0 + 3.6, f0 + 4.4, u), "teal");
  } };
})();

// 5 · Image vs container, and safe images: pin, non-root, no secrets in layers
const B5 = (() => {
  const g = new THREE.Group();
  const LC = [C.blue, C.violet, C.violet, C.teal];
  const img = LC.map((c) => slab(g, c, 3.0, 2.0));
  const cont = [0, 1].map(() => { const gg = new THREE.Group(); LC.forEach((c, i) => gg.add(at3(box(2.0, 0.32, 1.4, mat(c, { e: c, ei: 0.25, op: 0.55 }), 0.05), 0, 0.17 + i * 0.36, 0))); const w = box(2.0, 0.16, 1.4, glow(C.amber, 0.9), 0.04); at3(w, 0, 0.17 + 4 * 0.36 - 0.08, 0); gg.add(w); g.add(gg); return gg; });
  return { group: g, update(u, lt) {
    camKeys(u, [[0, V(9.6, 5.8, 13), V(9.6, 1.0, 0)], [lt(1) - 0.6, V(7.0, 5.8, 12), V(6.4, 1.0, 0), 2.0]], 0.4);
    img.forEach((b, i) => { put(b, 7.0, i * 0.56, 0.5); const k = S(0.4 + i * 0.15, 0.8 + i * 0.15, u); b.scale.x = b.scale.z = Math.max(0.001, k); b.visible = k > 0.01; });
    const del = lt(0) + 2.6;
    cont.forEach((c, i) => { at3(c, 10.6 + i * 2.8, 0, 0.2); pop(c, S(0.9 + i * 0.3, 1.3 + i * 0.3, u) * (i === 1 ? 1 - S(del, del + 0.4, u) : 1) * (1 - S(lt(1) - 0.8, lt(1) - 0.3, u))); });
    label("image · read-only · shipped", V(7.0, 2.8, 0), "tag blue", S(0.8, 1.4, u));
    label("container + writable layer", V(10.6, 2.3, 0.2), "small amber", S(1.2, 1.8, u) * (1 - S(lt(1) - 0.6, lt(1) - 0.2, u)));
    label("deleted: writable layer gone, image stays", V(13.4, 3.2, 0.2), "small red", win(del + 0.4, lt(1) - 0.4, u, 0.3));
    panel("FROM node:20.11-slim@sha256:9b1…\nUSER app            # non-root\n# secrets: mounted at run time,\n#   never in COPY, ENV or ARG", S(lt(1) - 0.2, lt(1) + 0.4, u), "teal");
    label("pinned by digest", V(9.8, 0.25, 1.2), "small teal", S(lt(1) + 0.8, lt(1) + 1.4, u));
    label("USER app", V(9.8, 1.4, 1.2), "small teal", S(lt(1) + 2.6, lt(1) + 3.2, u));
    label("no secrets in any layer", V(9.8, 2.5, 1.2), "small teal", S(lt(1) + 4.4, lt(1) + 5.0, u));
    fx("poof", V(13.4, 0.9, 0.2), u, del, { size: 1.1 });
    keyTag("Pin · non-root · no secrets", S(lt(1) + 5.4, lt(1) + 6.2, u), "teal");
  } };
})();

lessonRun({
  course: "Production", n: 15, title: "Docker images", color: C.blue,
  takeaway: "Dependencies before code, clean up in the same RUN, ship only the artifact, pinned and non-root.",
  beats: [
    { t: "Layers", scene: FILM[15] },
    { t: "The cache order", scene: B2 },
    { t: "Deleting doesn't shrink", scene: B3 },
    { t: "Multi-stage builds", scene: B4 },
    { t: "Image vs container", scene: B5 },
  ],
});
