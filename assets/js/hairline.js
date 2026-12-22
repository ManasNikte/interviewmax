// Small line-drawn isometric figures for empty states, in the style of Hairline (lucasmarkes/hairline, MIT):
// stroke-only drawings on opaque plates (so nearer plates hide the lines behind them), no fills, no glow, no text.
// Each layer leans a little toward the pointer on a spring; figures sleep off-screen and stay still under
// prefers-reduced-motion. Written by hand for this app; nothing is installed.
import { reducedMotion } from "./ui.js";

const C = Math.cos(Math.PI / 6), S = 0.5;
const P = (x, y, z, k = 22) => [200 + (x - y) * C * k, 196 + (x + y) * S * k - z * k];
const pts = (a) => a.map((p) => p.map((n) => n.toFixed(1)).join(",")).join(" ");
// a box (plate) at x,y,z with size w (x), d (y), h (z): top, left and right faces
function box(x, y, z, w, d, h) {
  const t = [P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)];
  const l = [P(x, y + d, z + h), P(x + w, y + d, z + h), P(x + w, y + d, z), P(x, y + d, z)];
  const r = [P(x + w, y, z + h), P(x + w, y + d, z + h), P(x + w, y + d, z), P(x + w, y, z)];
  return `<polygon points="${pts(l)}"/><polygon points="${pts(r)}"/><polygon points="${pts(t)}"/>`;
}
const line = (a, b) => `<polyline points="${pts([a, b])}"/>`;
const layer = (depth, body) => `<g data-depth="${depth}">${body}</g>`;

const FIGURES = {
  // a stack of cards: nothing to review
  stack: () => layer(0, box(-3, -3, 0, 6, 6, 0.5)) + layer(1, box(-2.6, -2.6, 0.9, 5.2, 5.2, 0.4)) + layer(2, box(-2.2, -2.2, 1.7, 4.4, 4.4, 0.4) + line(P(-1.4, -1.2, 2.1), P(1.2, -1.2, 2.1)) + line(P(-1.4, -0.2, 2.1), P(0.6, -0.2, 2.1))),
  // steps up to a flag: everything complete
  summit: () => layer(0, box(-3.5, -2, 0, 7, 4, 0.5)) + layer(1, box(-3.5, -2, 0.5, 5, 4, 0.8) ) + layer(2, box(-3.5, -2, 1.3, 3, 4, 0.8)) + layer(3, line(P(-2, 0, 2.1), P(-2, 0, 4.4)) + `<polygon points="${pts([P(-2, 0, 4.4), P(-0.6, 0, 4), P(-2, 0, 3.6)])}"/>`),
  // an open, empty box: no results
  box: () => layer(0, box(-3, -3, 0, 6, 6, 0.4)) + layer(1, box(-1.8, -1.8, 0.4, 3.6, 3.6, 1.8)) + layer(2, `<polygon points="${pts([P(-1.8, -1.8, 2.2), P(-3, -2.6, 3), P(-1.8 + 0.4, -3, 3), P(1.8, -1.8, 2.2)])}"/>`),
};
export function hairline(kind = "stack", label = "") {
  const f = FIGURES[kind] || FIGURES.stack;
  return `<svg class="hl-fig" viewBox="0 0 400 320" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'} fill="none">${f()}</svg>`;
}

// ---------- the spring: one loop per visible figure, stops when settled ----------
const live = new Set();
let pointer = null, raf = 0;
function tick() {
  raf = 0; let moving = false;
  for (const s of live) {
    const r = s.el.getBoundingClientRect();
    const tx = pointer ? Math.max(-1, Math.min(1, (pointer[0] - (r.left + r.width / 2)) / 600)) : 0;
    const ty = pointer ? Math.max(-1, Math.min(1, (pointer[1] - (r.top + r.height / 2)) / 600)) : 0;
    for (const a of ["x", "y"]) {
      const target = a === "x" ? tx : ty;
      s.v[a] = (s.v[a] + (target - s.p[a]) * 0.06) * 0.82;   // stiffness, damping
      s.p[a] += s.v[a];
      if (Math.abs(s.v[a]) > 0.0005 || Math.abs(target - s.p[a]) > 0.001) moving = true;
    }
    s.layers.forEach((g) => { const k = +g.dataset.depth * 3; g.setAttribute("transform", `translate(${(s.p.x * k).toFixed(2)} ${(s.p.y * k).toFixed(2)})`); });
  }
  if (moving) raf = requestAnimationFrame(tick);
}
const kick = () => { if (!raf && live.size) raf = requestAnimationFrame(tick); };
addEventListener("pointermove", (e) => { pointer = [e.clientX, e.clientY]; kick(); }, { passive: true });
const io = "IntersectionObserver" in window ? new IntersectionObserver((es) => es.forEach((e) => {
  const s = e.target.__hl; if (!s) return;
  if (e.isIntersecting) { live.add(s); kick(); } else live.delete(s);
})) : null;
// call after a view renders: wires every figure inside root (no-op with reduced motion)
export function wireHairlines(root) {
  for (const s of live) if (!s.el.isConnected) { live.delete(s); io?.unobserve(s.el); }
  if (reducedMotion() || !io) return;
  root.querySelectorAll(".hl-fig").forEach((el) => {
    if (el.__hl) return;
    el.__hl = { el, layers: [...el.querySelectorAll("g[data-depth]")], p: { x: 0, y: 0 }, v: { x: 0, y: 0 } };
    io.observe(el);
  });
}
