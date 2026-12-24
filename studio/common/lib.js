// Shared 3D toolkit for the study films (same approach as the Heat Ledger films).
// Every frame is a pure function of time: FILM.renderAt(t). Scenes never keep state between frames,
// so chunks render in parallel and always match the narration's timeline.json.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { queueFx, drawFx, EFFECTS, FX_W } from "./fx.js";
export { THREE };

// ---------- the film's look: one visual style per course (after Lemo-Opuscar's style library: a style fixes materials,
// light, colour logic, type and camera grammar; scenes stay the same). films/<id>/look.js: { look, accent, title } ----------
let CFG = {};
try { CFG = (await import(new URL("./look.js", location.href).href)).default || {}; } catch (e) { /* default look */ }
export const LOOK = CFG.look || "keynote", ACCENT = CFG.accent || "#3fb8a6", COURSE = CFG.title || "";
document.body.classList.add("look-" + LOOK); document.documentElement.style.setProperty("--acc", ACCENT);
const LOOKS = {
  // Dark Tech Keynote: black stage, glossy objects, a pool of light, soft shadows, bloom on what glows
  keynote:   { bg: ["#1d2a36", "#0d141b", "#030507"], fog: [0x05080b, 34, 90], exposure: 1.0, env: 0.32, bloom: [0.45, 0.55, 0.9], shadows: 0.45,
               hemi: 0.55, key: 2.1, rim: 1.1, fill: 0.35, grid: [0x1c2833, 0x121a22, 0.55] },
  // Blueprint: line drawings on blue drafting paper, translucent fills, everything outlined, no shadows
  blueprint: { bg: ["#1f5d9c", "#164a80", "#0b2c52"], fog: [0x0f3863, 40, 110], exposure: 1.0, env: 0.1, bloom: [0.25, 0.4, 0.9], shadows: 0,
               hemi: 0.9, key: 0.8, rim: 0.4, fill: 0.2, grid: [0x6f9fd0, 0x3f74ad, 0.16], paper: "grid", edges: [0xffffff, 0.55], fillOp: 0.24 },
  // Isometric infographic: light paper, near-orthographic camera, flat matte pastel objects, soft contact shadows
  iso:       { bg: ["#fbfaf7", "#f1efe9", "#e4e1d8"], fog: null, exposure: 1.0, env: 0.55, bloom: [0, 0, 1], shadows: 0.2, fov: 13,
               hemi: 1.25, key: 1.7, rim: 0.4, fill: 0.5, grid: [0xd9d5cb, 0xe6e2d9, 0.9], paper: "dots" },
  // Sci-fi hologram HUD: cyan wireframes on deep navy, additive glow, scanlines
  holo:      { bg: ["#0d2a3c", "#06141f", "#020609"], fog: [0x030a10, 30, 90], exposure: 1.0, env: 0.05, bloom: [0.5, 0.45, 0.75], shadows: 0,
               hemi: 0.4, key: 0.6, rim: 0.5, fill: 0.2, grid: [0x0f4a5c, 0x0a2a36, 0.7], edges: [0x7fe9ff, 0.3], fillOp: 0.2, additive: true },
};
export const LK = LOOKS[LOOK] || LOOKS.keynote;

export const W = 1920, H = 1080;
export const $ = (s) => document.querySelector(s);
export const renderer = new THREE.WebGLRenderer({ canvas: $("#c"), antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
renderer.setSize(W, H, false); renderer.setPixelRatio(1);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = LK.exposure;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = LK.shadows > 0; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
export const scene = new THREE.Scene();
// background: a soft radial glow, darker at the edges (a studio backdrop rather than a flat colour)
{
  const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 576; const g = cv.getContext("2d");
  const rg = g.createRadialGradient(512, 250, 40, 512, 300, 720);
  rg.addColorStop(0, LK.bg[0]); rg.addColorStop(0.5, LK.bg[1]); rg.addColorStop(1, LK.bg[2]);
  g.fillStyle = rg; g.fillRect(0, 0, 1024, 576);
  if (LK.paper === "grid") {            // drafting paper: fine and coarse rules
    for (let x = 0; x <= 1024; x += 16) { g.fillStyle = x % 64 ? "rgba(255,255,255,.05)" : "rgba(255,255,255,.11)"; g.fillRect(x, 0, 1, 576); }
    for (let y = 0; y <= 576; y += 16) { g.fillStyle = y % 64 ? "rgba(255,255,255,.05)" : "rgba(255,255,255,.11)"; g.fillRect(0, y, 1024, 1); }
  }
  if (LK.paper === "dots") { g.fillStyle = "rgba(60,50,30,.10)"; for (let y = 8; y < 576; y += 18) for (let x = 8; x < 1024; x += 18) g.fillRect(x, y, 1.6, 1.6); }
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; scene.background = tx;
}
scene.fog = LK.fog ? new THREE.Fog(LK.fog[0], LK.fog[1] * (LK.fov ? 36 / LK.fov : 1), LK.fog[2] * (LK.fov ? 36 / LK.fov : 1)) : null;
export const camera = new THREE.PerspectiveCamera(LK.fov || 36, W / H, 0.1, 900);
// image-based lighting: soft studio reflections on every material
{
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = LK.env;
}
// post: 4x MSAA render, a gentle bloom on glowing things, then tone mapping + sRGB
const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, rt);
composer.setPixelRatio(1); composer.setSize(W, H);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), ...LK.bloom);
if (LK.bloom[0] > 0) composer.addPass(bloom);
composer.addPass(new OutputPass());

// ---------- palette ----------
// teal = good / done, violet = structure / pointer, amber = active / attention, red = problem, blue = data
export const C = {
  ink: 0xe8eef2, glass: 0x8ec3dc, teal: 0x3fb8a6, violet: 0x8f86e8, amber: 0xf1b25f, red: 0xe2603f, blue: 0x6fa8dc,
  green: 0x8fbf5f, pink: 0xc77dbb, dim: 0x3b4a55, grey: 0x6d7b86, floor: 0x101820, white: 0xffffff, ok: 0x5fd3c0, warm: 0xf08a3c,
};

// ---------- math ----------
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const lerp = (a, b, k) => a + (b - a) * k;
export const S = (a, b, t) => ease((t - a) / (b - a));            // 0 → 1 as t goes a → b
export const win = (a, b, t, f = 0.6) => S(a, a + f, t) * (1 - S(b - f, b, t)); // 1 inside [a, b], soft edges
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
let _seed = 11;
export const setSeed = (s) => { _seed = s; };
export const rnd = () => ((_seed = (_seed * 16807) % 2147483647) / 2147483647);
// a step index that advances every `dt` seconds from `t0`: handy for "algorithm steps"
export const step = (u, t0, dt, n) => clamp(Math.floor((u - t0) / dt), -1, n);
// fractional progress within the current step
export const stepK = (u, t0, dt) => ease(((u - t0) / dt) % 1 * 1.6);

// ---------- meshes ----------
// physical materials with a light clearcoat: crisp highlights and soft reflections from the studio environment
export const mat = (color, o = {}) => adapt(new THREE.MeshPhysicalMaterial({ color, roughness: o.r ?? 0.5, metalness: o.m ?? 0.1,
  clearcoat: o.op === undefined ? (o.cc ?? 0.35) : 0, clearcoatRoughness: 0.35,
  emissive: o.e ?? 0x000000, emissiveIntensity: o.ei ?? 1, transparent: o.op !== undefined, opacity: o.op ?? 1, depthWrite: o.op === undefined }), o);
export const glow = (color, ei = 0.7, op) => mat(color, { e: color, ei, op });
// fit a material to the look (in place, so every scene keeps its references)
const CYAN = new THREE.Color(0x7fe9ff);
function adapt(m, o) {
  const glowy = (o.ei ?? 0) >= 0.6 && o.e !== undefined;
  if (LOOK === "iso") { m.roughness = 0.85; m.metalness = 0; m.clearcoat = 0; m.emissiveIntensity *= glowy ? 0.55 : 0.25; }
  if (LOOK === "blueprint" || LOOK === "holo") {
    m.userData.edge = true; m.roughness = 1; m.clearcoat = 0; m.metalness = 0;
    if (LOOK === "holo") { m.color.lerp(CYAN, 0.35); if (m.emissive) m.emissive.lerp(CYAN, 0.35); m.blending = THREE.AdditiveBlending; }
    if (!glowy) { m.transparent = true; m.depthWrite = false; m.opacity = (o.op ?? 1) * (o.op !== undefined ? 0.7 : LK.fillOp / (o.op ?? 1)); m.emissiveIntensity *= 0.5; }
  }
  return m;
}
const rbCache = {};
export const box = (w, h, d, m, r = 0.04) => {
  if (!r) return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  const rr = Math.min(r, w / 2, h / 2, d / 2); const k = `${w}|${h}|${d}|${rr}`;
  return new THREE.Mesh(rbCache[k] ??= new RoundedBoxGeometry(w, h, d, 4, rr), m);
};
export const sph = (r, m) => new THREE.Mesh(new THREE.SphereGeometry(r, 40, 28), m);
export const cyl = (r, h, m, seg = 32) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), m);
export const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };
export const grp = (...kids) => { const g = new THREE.Group(); kids.forEach((k) => g.add(k)); return g; };

export function glassBox(w, h, d, color = C.glass, op = 0.14) {
  const g = new THREE.Group();
  const m = box(w, h, d, mat(color, { op, r: 0.15 }), 0.03);
  const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d)), new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.75 }));
  g.add(m, e); g.userData = { m, e };
  return g;
}
// fade a whole object; remembers each material's starting opacity
export const setOpacity = (o, a) => o.traverse((n) => {
  if (n.material) { n.material.transparent = true; n.material.opacity = (n.userData.op0 ??= n.material.opacity) * a; n.visible = a > 0.01; }
});
export const show = (o, a) => { setOpacity(o, a); return o; };
export const pop = (o, k) => { o.scale.setScalar(Math.max(0.001, k)); o.visible = k > 0.002; return o; };
export function tube(points, r, color, o = {}) {
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), Math.max(8, points.length * 6), r, 8);
  return new THREE.Mesh(g, mat(color, { e: color, ei: o.ei ?? 0.6, op: o.op }));
}
export const colLerp = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), clamp(k));
export const tint = (m, c, ei) => {
  const col = c instanceof THREE.Color ? c : new THREE.Color(c);
  m.traverse((n) => { if (n.isMesh && n.material?.color) { n.material.color.copy(col); if (n.material.emissive) n.material.emissive.copy(col); if (ei !== undefined) n.material.emissiveIntensity = ei; } });
};

// a straight rod between two points, re-aimable every frame: rod.userData.set(a, b)
const UP = V(0, 1, 0);
export function rod(color, r = 0.04, ei = 0.7) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 10), glow(color, ei));
  m.userData.set = (a, b) => {
    const d = b.clone().sub(a); const L = d.length();
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(UP, d.normalize()); m.scale.set(1, Math.max(0.001, L), 1);
  };
  return m;
}
// an arrow: rod + cone tip. arrow.userData.set(a, b)
export function arrow(color, r = 0.045, ei = 0.8) {
  const g = new THREE.Group();
  const shaft = rod(color, r, ei); const tip = new THREE.Mesh(new THREE.ConeGeometry(r * 3, r * 7, 14), glow(color, ei));
  g.add(shaft, tip);
  g.userData.set = (a, b) => {
    const d = b.clone().sub(a); const L = d.length(); const n = d.clone().normalize();
    const end = b.clone().sub(n.clone().multiplyScalar(r * 3.5));
    shaft.userData.set(a, end); tip.position.copy(end); tip.quaternion.setFromUnitVectors(UP, n);
    g.visible = L > 0.01;
  };
  return g;
}
// a point along a smooth path (k in 0..1)
export const pathAt = (pts, k) => new THREE.CatmullRomCurve3(pts).getPointAt(clamp(k));
export const lineAt = (a, b, k) => a.clone().lerp(b, clamp(k));

// a value cell: a rounded block (its number goes in a label)
export const cell = (color = C.blue, w = 1, h = 1, d = 1, ei = 0.35) => box(w, h, d, mat(color, { e: color, ei, r: 0.4 }), 0.1);
// a database: three stacked discs
export function dbCyl(color = C.blue, r = 0.9, h = 1.6) {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) { const c = cyl(r, h / 3 - 0.06, mat(color, { e: color, ei: 0.35, r: 0.35 })); at(c, 0, (i + 0.5) * h / 3, 0); g.add(c); }
  return g;
}
// a server: a tall slab with a few glowing status lights
export function server(color = C.glass, w = 1.1, h = 1.8, d = 1.1) {
  const g = new THREE.Group();
  g.add(at(box(w, h, d, mat(0x1c2a35, { r: 0.6 }), 0.06), 0, h / 2, 0));
  for (let i = 0; i < 4; i++) {
    g.add(at(box(w * 0.8, 0.05, 0.02, glow(color, 0.5), 0), 0, 0.3 + i * (h - 0.5) / 3, d / 2 + 0.01));
    const led = sph(0.05, glow(C.teal, 1.4)); at(led, w * 0.32, 0.3 + i * (h - 0.5) / 3 + 0.12, d / 2 + 0.02); g.add(led);
  }
  return g;
}
// a small glowing packet (a request, message, event)
export const packet = (color = C.amber, s = 0.28) => box(s, s * 0.7, s, glow(color, 1.1), 0.05);
// a flat platform/tray under a group of things
export const pad = (w, d, color = 0x16222c) => at(box(w, 0.12, d, mat(color, { r: 0.85 }), 0.05), 0, -0.06, 0);

// lights and floor
scene.add(new THREE.HemisphereLight(0xcfe2ee, LOOK === "iso" ? 0x9a9488 : 0x0b1016, LK.hemi));
const key = new THREE.DirectionalLight(0xfff4e8, LK.key); key.position.set(9, 16, 11); scene.add(key, key.target);
key.castShadow = LK.shadows > 0; key.shadow.mapSize.set(4096, 4096); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 5;
Object.assign(key.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 70 }); key.shadow.camera.updateProjectionMatrix();
const rim = new THREE.DirectionalLight(0x8ec3dc, LK.rim); rim.position.set(-10, 7, -9); scene.add(rim);
const fill = new THREE.DirectionalLight(0xb3acff, LK.fill); fill.position.set(-8, 3, 12); scene.add(fill);
const grid = new THREE.GridHelper(160, 160, LK.grid[0], LK.grid[1]); grid.position.y = -0.02;
grid.material.transparent = true; grid.material.opacity = LK.grid[2]; scene.add(grid);
// a floor that only shows shadows: grounds every object in the scene
const shadowFloor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.ShadowMaterial({ opacity: LK.shadows }));
shadowFloor.rotation.x = -Math.PI / 2; shadowFloor.position.y = -0.03; shadowFloor.receiveShadow = true; scene.add(shadowFloor);
// opaque, visible meshes cast shadows; glass, faded and line objects do not (re-checked every frame, so fades stay right)
// outlined looks: every mesh gets its silhouette edges as a child line (follows the mesh, fades with it)
const edgeGeo = new Map(), WHITE = new THREE.Color(0xffffff);
function addEdges(root) {
  if (!LK.edges) return;
  root.traverse((n) => {
    if (!n.isMesh || !n.material?.userData?.edge || n.userData.edgeLine) return;
    let g = edgeGeo.get(n.geometry);
    if (!g) {
      const src = n.geometry;
      if (src.type === "SphereGeometry") {        // a drafting globe: three latitudes and six meridians
        const r = src.parameters.radius, pts = [], seg = 40;
        const ring = (f) => { for (let i = 0; i < seg; i++) { const a = (i / seg) * Math.PI * 2, b = ((i + 1) / seg) * Math.PI * 2; pts.push(...f(a), ...f(b)); } };
        for (const lat of [-0.75, 0, 0.75]) ring((a) => [Math.cos(a) * r * Math.cos(lat), r * Math.sin(lat), Math.sin(a) * r * Math.cos(lat)]);
        for (let m = 0; m < 6; m++) { const ph = (m / 6) * Math.PI; ring((a) => [Math.cos(a) * r * Math.cos(ph), Math.sin(a) * r, Math.cos(a) * r * Math.sin(ph)]); }
        g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
      } else if (src instanceof RoundedBoxGeometry) {   // bevels are too soft for edge detection: outline the box it rounds
        src.computeBoundingBox(); const b = src.boundingBox, sz = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
        g = new THREE.EdgesGeometry(new THREE.BoxGeometry(sz.x, sz.y, sz.z)); g.translate(c.x, c.y, c.z);
      } else g = new THREE.EdgesGeometry(src, 28);
      edgeGeo.set(src, g);
    }
    const lm = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, blending: LK.additive ? THREE.AdditiveBlending : THREE.NormalBlending });
    const l = new THREE.LineSegments(g, lm); l.userData.isEdge = true; n.add(l); n.userData.edgeLine = l;
  });
}
function syncEdges(root) {
  if (!LK.edges) return;
  root.traverse((n) => { const l = n.userData.edgeLine; if (l && n.visible) l.material.color.copy(n.material.color).lerp(LOOK === "holo" ? CYAN : WHITE, LK.edges[1]); });
}
function syncShadows(root) {
  if (!LK.shadows) return;
  root.traverse((n) => { if (n.isMesh && n !== shadowFloor) n.castShadow = n.visible && !!n.material && (n.material.opacity ?? 1) > 0.85; });
}
// keep the shadow camera centred on what the camera is looking at, so every scene gets crisp shadows
const _look = new THREE.Vector3();
function aimKey() {
  camera.getWorldDirection(_look); const t = camera.position.clone().add(_look.multiplyScalar(clamp(camera.position.y / Math.max(0.15, -_look.y), 4, 40 * (LK.fov ? 36 / LK.fov : 1))));
  t.y = 0; key.target.position.copy(t); key.position.copy(t).add(V(9, 16, 11)); key.target.updateMatrixWorld(); key.updateMatrixWorld();
}
export const floorGrid = grid;

// ---------- labels: crisp HTML placed over 3D points ----------
// classes: small, tag, big, num, code, panel, plus colour classes teal violet amber red blue dim ok
const labelBox = $("#labels"); const pool = []; let used = 0;
export function label(text, pos, cls = "", alpha = 1) {
  if (alpha <= 0.01) return;
  let d = pool[used]; if (!d) { d = document.createElement("div"); labelBox.appendChild(d); pool.push(d); }
  used++;
  const p = pos.clone().project(camera);
  if (p.z > 1) { d.style.opacity = 0; return; }
  if (d._c !== cls) { d.className = "lb " + cls; d._c = cls; }
  if (d._t !== text) { d.textContent = text; d._t = text; }
  d.style.left = ((p.x + 1) / 2 * W).toFixed(1) + "px"; d.style.top = ((1 - p.y) / 2 * H).toFixed(1) + "px";
  d.style.opacity = clamp(alpha).toFixed(3);
}
// a label pinned to the screen (x, y in px), e.g. a code panel
const fixedPool = []; let fixedUsed = 0;
export function screenLabel(text, x, y, cls = "", alpha = 1) {
  if (alpha <= 0.01) return;
  let d = fixedPool[fixedUsed]; if (!d) { d = document.createElement("div"); labelBox.appendChild(d); fixedPool.push(d); }
  fixedUsed++;
  if (d._c !== cls) { d.className = "lb fixed " + cls; d._c = cls; }
  if (d._t !== text) { d.textContent = text; d._t = text; }
  d.style.left = x + "px"; d.style.top = y + "px"; d.style.opacity = clamp(alpha).toFixed(3);
}
// the key fact of a scene (complexity, rule), pinned top-right under the progress chip, clear of the caption and of scene labels
export const keyTag = (text, alpha, cls = "teal") => {
  screenLabel(text, 1810, 126, "tag rx ktag " + cls, alpha);
  if (alpha > 0.01) fixedPool[fixedUsed - 1].style.setProperty("--sw", alpha.toFixed(3));   // a light sweeps across as it lands
  if (alpha > 0.02 && alpha < 0.98) queueFx({ kind: "sparkle", k: alpha, o: { x: 1810 / 4 - 30, y: (126 + 52) / 4, seed: text.length * 7 + 3, n: 8, pal: "holy", size: 1.0 } });
};
// ---------- pixel effects (fx.js): fx(kind, at, u, t0, opts) ----------
// kind: spark | boom | zap | sparkle | ring | poof | spawn | fire. at: a 3D point (V) or [x, y] in screen px.
// Shows from scene time t0 for the effect's duration (fire loops until opts.until). opts.to = end point for zap,
// opts.pal = fire | ice | holy | arcane | elec | toxic | smoke | teal, opts.size, opts.n, opts.seed.
const toPx = (p) => { if (Array.isArray(p)) return p; const q = p.clone().project(camera); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H]; };
export function fx(kind, at, u, t0, o = {}) {
  const e = EFFECTS[kind]; if (!e) return;
  const d = o.dur ?? e.dur, end = e.loop ? (o.until ?? t0 + d) : t0 + d;
  if (u < t0 || u > end) return;
  const [x, y] = toPx(at), k = e.loop ? ((u - t0) / d) % 1 : (u - t0) / d;
  const extra = o.to ? (([a, b]) => ({ x2: a / 4, y2: b / 4 }))(toPx(o.to)) : {};
  queueFx({ kind, k, t: u - t0, o: { seed: (Math.round(t0 * 100) * 13 + kind.length) | 0, ...o, x: x / 4, y: y / 4, ...extra } });
}
function flushLabels() {
  for (let i = used; i < pool.length; i++) pool[i].style.opacity = 0; used = 0;
  for (let i = fixedUsed; i < fixedPool.length; i++) fixedPool[i].style.opacity = 0; fixedUsed = 0;
}

// ---------- camera ----------
// iso look: the same framing through a long lens (dolly back so the subject keeps its size: a near-orthographic view)
const DOLLY = LK.fov ? Math.tan((36 / 2) * Math.PI / 180) / Math.tan((LK.fov / 2) * Math.PI / 180) : 1;
export const cam = (pos, look) => { camera.position.copy(look).add(pos.clone().sub(look).multiplyScalar(DOLLY)); camera.lookAt(look); camera.updateMatrixWorld(); };
// camera through key poses: [t, pos, look, dur]; adds a slow drift so the world always feels 3D
export function camKeys(u, keys, drift = 1) {
  const p = keys[0][1].clone(), l = keys[0][2].clone();
  for (let i = 1; i < keys.length; i++) { const k = S(keys[i][0], keys[i][0] + (keys[i][3] ?? 2.5), u); p.lerp(keys[i][1], k); l.lerp(keys[i][2], k); }
  p.x += Math.sin(u * 0.13) * 0.45 * drift; p.y += Math.sin(u * 0.11) * 0.18 * drift;
  cam(p, l);
}
// orbit around a point: angle in radians
export const orbit = (center, r, h, ang) => V(center.x + Math.sin(ang) * r, center.y + h, center.z + Math.cos(ang) * r);

// ---------- the film ----------
// scenes: [{ group, update(u, lt, s) }], titles: [{ k, t, i }] (kicker, title, index for the progress chip)
// ---------- the film ----------
// scenes: [{ group, update(u, lt) }], titles: [{ k, t, i }] (kicker, title, index for the progress chip).
// Shots after Video ShotCraft's grammar: one motion per shot, a wordmark held 1 s+ after it settles, a 0.5 s rest after
// motion, ease-out curves, no overshoot. Opening = wordmark lockup; each concept = kinetic title (kicker types on, words
// rise one by one, an accent rule draws); between concepts = a chapter card that slides across; ending = lockup again.
const eo = (x) => 1 - (1 - clamp(x)) ** 3;
export const BRAND = "InterviewMax";
export function run({ SC, TITLES, total = 20, endTitle = "", endSub = "", endFoot = "", openTitle = "", openSub = "" }) {
  let TL = null;
  const sceneOf = (t) => TL.scenes.find((s) => t >= s.start && t < s.end) || TL.scenes[TL.scenes.length - 1];
  const linesOf = (n) => TL.lines.filter((l) => l.scene === n);
  const LAST = SC.length - 1;
  SC.forEach((s) => { s.group.visible = false; scene.add(s.group); addEdges(s.group); });
  const course = openTitle || COURSE || endTitle;
  // opening lockup
  const op = $("#open");
  op.innerHTML = `<div class="ow">${course.split(" ").map((w) => `<span>${w}</span>`).join(" ")}</div><i class="orule"></i><div class="osub">${openSub || BRAND}</div>`;
  const opW = [...op.querySelectorAll(".ow span")];
  // end card
  $("#end").innerHTML = `<div class="h">${endTitle}</div><i class="erule"></i><div class="s">${endSub}</div><div class="tm">${endFoot || BRAND + " · built by Manas Nikte"}</div>`;
  const endKids = [...$("#end").children];
  // watermark: always on, bottom-right, clear of the captions
  $("#wm").innerHTML = `<i></i><b>${BRAND}</b><span>by Manas Nikte</span>`;
  // chapter card
  const wipe = $("#wipe");
  let titleN = -1, words = [];
  const eb = $("#eyebrow");

  function renderAt(t) {
    const s = sceneOf(t), n = s.n, u = t - s.start;
    const ls = linesOf(n);
    const lt = (i) => (i >= ls.length ? s.end : ls[i].start) - s.start;   // line i's start, seconds into the scene
    const le = (i) => (i >= ls.length ? s.end : ls[Math.max(0, i)].end) - s.start;
    SC.forEach((x, i) => { x.group.visible = i === n; });
    SC[n].update(u, lt, { dur: s.end - s.start, le, n, nl: ls.length });
    syncShadows(SC[n].group); syncEdges(SC[n].group); aimKey();
    composer.render();
    flushLabels();
    // caption
    const line = TL.lines.find((l) => t >= l.start - 0.15 && t <= l.end + 0.5);
    const cp = $("#cap"); const txt = line ? line.cap : "";
    if (cp._t !== txt) { cp.querySelector("span").textContent = txt; cp._t = txt; }
    cp.style.opacity = line ? 1 : 0;
    // opening lockup (scene 0): words rise one by one, rule draws, hold, then it lifts away
    const T = TITLES[n] || { k: "", t: "" };
    if (n === 0 && u < 5) {
      const out = eo((u - 3.9) / 0.8);
      op.style.opacity = (S(0.15, 0.5, u) * (1 - out)).toFixed(3);
      op.style.transform = `translate(-50%, calc(-50% - ${(out * 60).toFixed(1)}px)) scale(${(1 - 0.12 * out).toFixed(3)})`;
      opW.forEach((w, i) => { const k = eo((u - 0.35 - i * 0.11) / 0.55); w.style.opacity = k.toFixed(3); w.style.transform = `translateY(${((1 - k) * 46).toFixed(1)}px)`; });
      op.style.setProperty("--rule", eo((u - 0.9) / 0.7).toFixed(3));
      op.querySelector(".osub").style.opacity = eo((u - 1.4) / 0.5).toFixed(3);
    } else op.style.opacity = 0;
    // concept title: kicker types on, title words rise, accent rule draws; leaves after ~7 s
    if (titleN !== n) {
      titleN = n; eb.querySelector(".t").innerHTML = (T.t || "").split(" ").map((w) => `<span>${w}</span>`).join(" ");
      words = [...eb.querySelectorAll(".t span")];
    }
    const showTitle = n !== 0 && (T.t || T.k);
    if (showTitle) {
      const kk = T.k || "", nk = Math.round(eo((u - 0.25) / 0.6) * kk.length);
      eb.querySelector(".k").textContent = kk.slice(0, nk);
      words.forEach((w, i) => { const k = eo((u - 0.45 - i * 0.08) / 0.5); w.style.opacity = k.toFixed(3); w.style.transform = `translateY(${((1 - k) * 28).toFixed(1)}px)`; });
      eb.style.setProperty("--rule", eo((u - 0.8) / 0.6).toFixed(3));
      const out = S(6.6, 7.4, u);
      eb.style.opacity = (1 - out).toFixed(3); eb.style.transform = `translateY(${(-14 * out).toFixed(1)}px)`;
    } else eb.style.opacity = 0;
    // progress chip: "07 / 20" with a bar
    const pr = $("#prog");
    if (T.i) { pr.style.opacity = 1; pr.querySelector("span").textContent = `${String(T.i).padStart(2, "0")} / ${total}`; pr.querySelector("i").style.transform = `scaleX(${(T.i / total).toFixed(3)})`; }
    else pr.style.opacity = 0;
    // chapter card between concepts: slides in over the last 0.5 s of a scene, out over the first 0.5 s of the next
    const toEnd = s.end - t, D = 0.5;
    let wp = null, wn = n;
    if (n < LAST && toEnd < D) { wp = -1 + eo(1 - toEnd / D); wn = n + 1; }
    else if (n > 0 && u < D) wp = eo(u / D);
    if (wp !== null) {
      const NT = TITLES[wn] || {};
      if (wipe._n !== wn) { wipe._n = wn; wipe.querySelector(".wn").textContent = NT.i ? String(NT.i).padStart(2, "0") : ""; wipe.querySelector(".wt").textContent = NT.i ? NT.t || "" : "Recap"; }
      wipe.style.opacity = 1; wipe.style.transform = `translateX(${(wp * 100).toFixed(2)}%)`;
    } else wipe.style.opacity = 0;
    // fade only at the very start and the very end of the film
    const first = n === 0 ? clamp(1 - u / 1.0) : 0;
    const last = TL.scenes.at(-1);
    $("#fade").style.opacity = Math.max(first, n === LAST ? S(last.end - 0.8, last.end, t) : 0).toFixed(3);
    // end card: lockup builds in, one element after another, and holds
    const e0 = last.end - 5.2;
    const endOn = n === LAST ? S(e0, e0 + 0.6, t) : 0;
    $("#end").style.opacity = endOn.toFixed(3);
    endKids.forEach((el, i) => { const k = n === LAST ? eo((t - e0 - 0.3 - i * 0.18) / 0.6) : 0; el.style.opacity = k.toFixed(3); el.style.transform = el.classList.contains("erule") ? `scaleX(${k.toFixed(3)})` : `translateY(${((1 - k) * 22).toFixed(1)}px)`; });
    $("#labels").style.opacity = n === LAST ? (1 - S(e0, e0 + 0.6, t)).toFixed(3) : 1;
    drawFx($("#fx"), t);
  }
  window.FILM = { init(tl) { TL = tl; return { total: tl.total, scenes: tl.scenes.length, built: SC.length, look: LOOK }; }, renderAt };
  window.FILM_READY = true;
}
