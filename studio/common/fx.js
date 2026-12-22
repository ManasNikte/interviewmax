// Pixel effects for the films, written in the PixelFX approach (patch-gg/pixelfx, MIT; method credited to Hugo Duprez's
// Sprite Fusion VFX): small effects painted into a low-resolution buffer and scaled up with hard pixels, a colour pass
// plus an additive light pass, palettes as dark-to-bright ramps, all randomness from a seed. Every effect is a pure
// function draw(ctx, k, o) of its progress k in [0, 1], so any frame renders on its own and chunks stay in sync.
export const FX_W = 480, FX_H = 270;           // the buffer: 1920x1080 / 4, scaled up with image-rendering: pixelated

export const PAL = {
  fire:   ["#2a0c06", "#7a1e0b", "#c8410f", "#f08a24", "#ffd36b", "#fff6d6"],
  ice:    ["#0b2236", "#1d4e7a", "#3f8fd0", "#8fd0ff", "#d8f3ff", "#ffffff"],
  holy:   ["#3a2a06", "#8a6410", "#d9a521", "#ffd85e", "#fff3b8", "#ffffff"],
  arcane: ["#1b0b33", "#46207a", "#7d46d8", "#b38bff", "#e2d2ff", "#ffffff"],
  elec:   ["#0a1a33", "#1f4fa8", "#4f8fff", "#9cc6ff", "#e6f1ff", "#ffffff"],
  toxic:  ["#0b2210", "#1f5a24", "#3fa63a", "#8fe06a", "#d8ffb8", "#ffffff"],
  smoke:  ["#15181c", "#2a3038", "#454e59", "#6b7581", "#9aa3ad", "#c9d0d6"],
  teal:   ["#062521", "#0e5a51", "#1e9686", "#3fd1bd", "#a6f2e6", "#ffffff"],
};
const lerp = (a, b, k) => a + (b - a) * k;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const easeOut = (k) => 1 - (1 - k) ** 3;
// seeded generator (mulberry32): the same seed always gives the same particles
export function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const ramp = (pal, v) => pal[Math.max(0, Math.min(pal.length - 1, Math.round(v * (pal.length - 1))))];
const px = (c, x, y, s, col) => { c.fillStyle = col; c.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), Math.max(1, Math.round(s)), Math.max(1, Math.round(s))); };
// 4x4 Bayer dither: soft edges in pixel art without blur
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const dith = (x, y, a) => a > BAYER[((y & 3) << 2) | (x & 3)];
function disc(c, cx, cy, r, colFn, light = false) {
  const R = Math.ceil(r);
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
    const d = Math.hypot(x, y) / Math.max(0.5, r); if (d > 1) continue;
    const X = Math.round(cx + x), Y = Math.round(cy + y); const col = colFn(d, X, Y); if (!col) continue;
    c.fillStyle = col; c.fillRect(X, Y, 1, 1);
  }
}

// ---------- the effects: draw(c, k, o, L) where c = colour pass, L = light pass (additive) ----------
const E = {};
// impact: a flash and a radial spray of sparks (a request lands, a hit, a write)
E.spark = { dur: 0.6, draw(c, k, o, L) {
  const r = rng(o.seed), n = o.n ?? 16, pal = PAL[o.pal || "holy"], s = o.size ?? 1;
  if (k < 0.18) disc(L, o.x, o.y, (3 + 10 * k / 0.18) * s, (d) => (d < 0.5 ? pal[5] : pal[4]), true);
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, sp = (14 + r() * 26) * s, life = 0.5 + r() * 0.5;
    const kk = clamp(k / life); if (kk >= 1) continue;
    const d = easeOut(kk) * sp, x = o.x + Math.cos(a) * d, y = o.y + Math.sin(a) * d + 10 * kk * kk * (o.grav ?? 1);
    px(L, x, y, kk < 0.5 ? 2 : 1, ramp(pal, 1 - kk));
    if (kk < 0.6) px(L, x - Math.cos(a) * 2, y - Math.sin(a) * 2, 1, ramp(pal, 0.6 - kk));
  }
} };
// explosion: fireball, smoke and debris (a crash, a failure, an outage)
E.boom = { dur: 1.3, draw(c, k, o, L) {
  const r = rng(o.seed), pal = PAL[o.pal || "fire"], sm = PAL.smoke, s = o.size ?? 1;
  const R = (6 + 22 * easeOut(clamp(k / 0.45))) * s;
  if (k < 0.55) disc(L, o.x, o.y, R * (1 - 0.3 * clamp((k - 0.3) / 0.25)), (d, X, Y) => {
    const heat = (1 - d) * (1 - clamp((k - 0.15) / 0.4)); return dith(X, Y, 0.35 + heat) ? ramp(pal, 0.25 + heat * 0.8) : null; });
  for (let i = 0; i < 9; i++) {                                   // smoke puffs drift up and fade
    const a = r() * Math.PI * 2, d = (8 + r() * 16) * s, kk = clamp((k - 0.15) / 0.85);
    if (kk <= 0) continue;
    const x = o.x + Math.cos(a) * d * (0.6 + kk), y = o.y + Math.sin(a) * d * 0.6 - 18 * kk * s, rr = (4 + r() * 5) * s * (0.6 + kk);
    disc(c, x, y, rr, (dd, X, Y) => (dith(X, Y, (1 - kk) * (1 - dd * 0.6)) ? ramp(sm, 0.5 - 0.3 * dd) : null));
  }
  for (let i = 0; i < 14; i++) {                                  // debris
    const a = r() * Math.PI * 2, sp = (20 + r() * 34) * s, kk = clamp(k / (0.7 + r() * 0.3)); if (kk >= 1) continue;
    px(L, o.x + Math.cos(a) * sp * easeOut(kk), o.y + Math.sin(a) * sp * easeOut(kk) + 22 * kk * kk, 1, ramp(pal, 0.9 - kk * 0.7));
  }
} };
// lightning: a jagged bolt from (x, y) to (x2, y2), re-struck a few times (a fast path, a push, an alert)
E.zap = { dur: 0.7, draw(c, k, o, L) {
  const pal = PAL[o.pal || "elec"], strikes = 4, si = Math.min(strikes - 1, Math.floor(k * strikes * 1.4));
  const fade = 1 - clamp((k - 0.6) / 0.4); if (fade <= 0) return;
  const r = rng(o.seed * 31 + si), seg = 12, pts = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, j = i === 0 || i === seg ? 0 : (r() - 0.5) * 14;
    const nx = -(o.y2 - o.y), ny = o.x2 - o.x, nl = Math.hypot(nx, ny) || 1;
    pts.push([lerp(o.x, o.x2, t) + (nx / nl) * j, lerp(o.y, o.y2, t) + (ny / nl) * j]);
  }
  const line = (a, b, col, w) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])); for (let i = 0; i <= n; i++) px(L, lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n), w, col); };
  for (let i = 0; i < seg; i++) { line(pts[i], pts[i + 1], pal[2], 3); }
  for (let i = 0; i < seg; i++) { line(pts[i], pts[i + 1], fade > 0.5 ? pal[5] : pal[4], 1); }
  const b = Math.floor(r() * (seg - 4)) + 2, bl = [pts[b], [pts[b][0] + (r() - 0.3) * 24, pts[b][1] + (r() - 0.5) * 24]]; line(bl[0], bl[1], pal[3], 1);
  disc(L, o.x2, o.y2, 4 + 3 * Math.sin(k * 30), () => pal[4]);
} };
// sparkle: rising four-point stars (success, accepted, a cache hit, a passing test)
E.sparkle = { dur: 1.1, draw(c, k, o, L) {
  const r = rng(o.seed), pal = PAL[o.pal || "holy"], n = o.n ?? 10, s = o.size ?? 1;
  for (let i = 0; i < n; i++) {
    const t0 = r() * 0.4, kk = clamp((k - t0) / 0.6); if (kk <= 0 || kk >= 1) continue;
    const x = o.x + (r() - 0.5) * 34 * s, y = o.y + (r() - 0.5) * 16 * s - 18 * kk * s, tw = Math.sin(kk * Math.PI);
    const arm = Math.round(1 + 2 * tw), col = ramp(pal, 0.5 + 0.5 * tw);
    px(L, x, y, 1, pal[5]); for (let a = 1; a <= arm; a++) { px(L, x + a, y, 1, col); px(L, x - a, y, 1, col); px(L, x, y + a, 1, col); px(L, x, y - a, 1, col); }
  }
} };
// shockwave: an expanding dithered ring (a broadcast, a deploy, a fan-out)
E.ring = { dur: 0.9, draw(c, k, o, L) {
  const pal = PAL[o.pal || "teal"], R = (4 + 40 * easeOut(k)) * (o.size ?? 1), w = 3 * (1 - k) + 1;
  for (let a = 0; a < Math.PI * 2; a += 0.7 / Math.max(4, R)) for (let d = -w / 2; d <= w / 2; d += 1) {
    const X = Math.round(o.x + Math.cos(a) * (R + d)), Y = Math.round(o.y + Math.sin(a) * (R + d) * (o.flat ?? 1));
    if (dith(X, Y, 1 - k)) px(L, X, Y, 1, ramp(pal, 1 - k * 0.8));
  }
} };
// poof: a puff of smoke (a pod or node disappears, an item is evicted)
E.poof = { dur: 0.9, draw(c, k, o) {
  const r = rng(o.seed), sm = PAL[o.pal || "smoke"], s = o.size ?? 1;
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + r(), d = 10 * easeOut(k) * s * (0.6 + r() * 0.6), rr = (3 + 5 * k) * s;
    disc(c, o.x + Math.cos(a) * d, o.y + Math.sin(a) * d * 0.7 - 6 * k * s, rr, (dd, X, Y) => (dith(X, Y, (1 - k) * (1.1 - dd)) ? ramp(sm, 0.9 - 0.5 * dd - 0.3 * k) : null));
  }
} };
// spawn: a ring of rising motes that gathers into a point (a new pod, a new connection, a new node)
E.spawn = { dur: 1.0, draw(c, k, o, L) {
  const r = rng(o.seed), pal = PAL[o.pal || "teal"], s = o.size ?? 1, n = 14;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + r() * 0.3, rad = (22 * (1 - easeOut(k)) + 2) * s;
    px(L, o.x + Math.cos(a) * rad, o.y + Math.sin(a) * rad * 0.5 - 14 * k * s * r(), k > 0.8 ? 1 : 2, ramp(pal, 0.4 + 0.6 * k));
  }
  if (k > 0.75) disc(L, o.x, o.y, 6 * (1 - (k - 0.75) / 0.25) * s, () => pal[5]);
} };
// fire: flames rising from a base line of width w (a hot shard, an overloaded server). Loops while active.
E.fire = { dur: 2.0, loop: true, draw(c, k, o, L, t) {
  const pal = PAL[o.pal || "fire"], w = (o.w ?? 24) * (o.size ?? 1), n = Math.round(w * 1.4), H = 26 * (o.size ?? 1);
  for (let i = 0; i < n; i++) {
    const r = rng(o.seed * 97 + i), ph = r(), sp = 0.7 + r() * 0.6, life = ((t * sp + ph) % 1);
    const x = o.x + (r() - 0.5) * w * (1 - life * 0.6) + Math.sin((t * 3 + ph * 7)) * 2 * life, y = o.y - life * H * (0.6 + r() * 0.5);
    px(L, x, y, life < 0.3 ? 3 : life < 0.7 ? 2 : 1, ramp(pal, 1 - life));
  }
} };
export const EFFECTS = E;

// queue for the current frame (filled by scenes through fx(), drawn once by the film)
const queue = [];
export const queueFx = (item) => queue.push(item);
let cv, cc, lv, lc;
export function drawFx(canvas, t) {
  if (!cv) { cv = canvas; cc = cv.getContext("2d"); lv = document.createElement("canvas"); lv.width = FX_W; lv.height = FX_H; lc = lv.getContext("2d"); }
  cc.clearRect(0, 0, FX_W, FX_H); lc.clearRect(0, 0, FX_W, FX_H);
  for (const q of queue) { const e = E[q.kind]; if (e) e.draw(cc, q.k, q.o, lc, q.t ?? 0); }
  queue.length = 0;
  cc.save(); cc.globalCompositeOperation = "lighter"; cc.drawImage(lv, 0, 0); cc.restore();
}
