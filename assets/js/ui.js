// Small UI helpers: escaping, a markdown-lite renderer, icons, toasts, modal, rings, drag-to-resize.
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export const fmtTime = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
export const fmtMin = (sec) => { const m = Math.round(sec / 60); return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60 ? (m % 60) + " min" : ""}`.trim() : `${m} min`; };
export const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
export const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
export const modKey = isMac ? "⌘" : "Ctrl";

// markdown-lite: paragraphs, "- " bullets, `code`, **bold**, ```fenced``` blocks. Input is escaped first.
export function md(text) {
  // keep fenced code blocks whole even when they contain blank lines
  const src = String(text ?? "").replace(/\r/g, "");
  const blocks = []; src.split(/(```[\s\S]*?```)/).forEach((part, i) => { if (i % 2) blocks.push(part); else blocks.push(...part.split(/\n{2,}/).filter((b) => b.trim())); });
  return blocks.map((b) => {
    if (/^```/.test(b)) return `<pre class="example">${esc(b.replace(/^```\w*\n?|```$/g, ""))}</pre>`;
    // a block may mix text lines and "- " bullets: group consecutive bullets into one list
    let out = "", para = [], list = [];
    const flushP = () => { if (para.length) out += `<p>${para.map(inline).join("<br>")}</p>`; para = []; };
    const flushL = () => { if (list.length) out += `<ul>${list.map((x) => `<li>${inline(x)}</li>`).join("")}</ul>`; list = []; };
    for (const line of b.split("\n")) {
      if (/^\s*[-*] /.test(line)) { flushP(); list.push(line.replace(/^\s*[-*] /, "")); }
      else if (list.length && /^\s{2,}\S/.test(line)) list[list.length - 1] += " " + line.trim();
      else { flushL(); para.push(line); }
    }
    flushP(); flushL();
    return out;
  }).join("");
}
export function inline(s) {
  return esc(s).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
}

const I = {
  home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5 10v10h14V10"/>',
  today: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  week: '<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  book: '<path d="M4 5.5C7 4.5 9.5 4.8 12 6.5c2.5-1.7 5-2 8-1v13c-3-1-5.5-.7-8 1-2.5-1.7-5-2-8-1Z"/><path d="M12 6.5v13"/>',
  code: '<path d="m8 8-4 4 4 4M16 8l4 4-4 4M14 5l-4 14"/>',
  review: '<path d="M4 12a8 8 0 1 0 2.3-5.6L4 8.5"/><path d="M4 4v4.5h4.5"/>',
  plan: '<path d="M4 19V9M10 19V5M16 19v-7M22 19H2"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
  play: '<path d="M7 4.5v15l13-7.5Z"/>',
  video: '<rect x="3" y="5" width="14" height="14" rx="2.5"/><path d="m17 10 4-2.5v9L17 14"/>',
  quiz: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01"/>',
  task: '<rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  flame: '<path d="M12 21c4 0 7-2.8 7-6.8 0-3.7-2.6-6-4.4-8.2-.4 2-1.4 3.3-2.6 3.9C12.4 7 11 4.6 9 3c.3 3-1.3 5-2.7 6.9C5.2 11.3 5 12.6 5 14.2 5 18.2 8 21 12 21Z"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  dot: '<circle cx="12" cy="12" r="7"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  volume: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4Z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
  mute: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4Z"/><path d="m16 9.5 5 5M21 9.5l-5 5"/>',
  film: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  left: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  chevR: '<path d="m9 6 6 6-6 6"/>',
  chevL: '<path d="m15 6-6 6 6 6"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  upload: '<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z"/>',
  monitor: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  alert: '<path d="M12 3 2 20h20Z"/><path d="M12 10v4M12 17h.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  bulb: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.4 1 1.1 1 1.9V16h5v-.2c0-.8.4-1.5 1-1.9A6 6 0 0 0 12 3Z"/>',
  shuffle: '<path d="M16 4h4v4M4 20 20 4M20 16v4h-4M15 15l5 5M4 4l5 5"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5Z"/><path d="m3 13 9 5 9-5"/>',
  reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  keyboard: '<rect x="2" y="6" width="20" height="13" rx="2.5"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 15h10"/>',
  trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0Z"/><path d="M17 5h3v2a4 4 0 0 1-3 3.9M7 5H4v2a4 4 0 0 0 3 3.9"/>',
  expand: '<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M15.5 4.8a3.5 3.5 0 0 1 0 6.4M18 14.5a6.5 6.5 0 0 1 3.5 5.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  logout: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 16l-4-4 4-4M6 12h10"/>',
  terminal: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="m7 9 3 3-3 3M13 15h4"/>',
};
export const icon = (n, cls = "ic") => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n] || ""}</svg>`;

// ---------- toasts: a small stack, newest at the bottom ----------
export function toast(msg, kind = "info") {
  let box = document.getElementById("toasts");
  if (!box) { box = document.createElement("div"); box.id = "toasts"; box.className = "toasts"; box.setAttribute("role", "status"); document.body.appendChild(box); }
  if (kind === "info" && /saved|passed|submitted|accepted|done|restored|downloaded|solved|watched/i.test(msg)) kind = "good";
  const t = document.createElement("div");
  t.className = `toast ${kind}`;
  t.innerHTML = `${icon(kind === "good" ? "check" : kind === "bad" ? "alert" : "info")}<span>${esc(msg)}</span>`;
  box.appendChild(t);
  while (box.children.length > 3) box.firstElementChild.remove();
  setTimeout(() => { t.classList.add("out"); setTimeout(() => t.remove(), 220); }, 2800);
}

// ---------- modal dialog with focus trap ----------
export function modal(html, onMount, { wide = false, cls = "" } = {}) {
  const prev = document.activeElement;
  const back = document.createElement("div"); back.className = "modal-back";
  back.innerHTML = `<div class="modal${wide ? " wide" : ""}${cls ? " " + cls : ""}" role="dialog" aria-modal="true">${html}</div>`;
  document.body.appendChild(back);
  const box = back.firstElementChild;
  const h = box.querySelector("h2"); if (h) { h.id ||= "dlg-" + Math.random().toString(36).slice(2, 8); box.setAttribute("aria-labelledby", h.id); }
  const onKey = (e) => {
    if (e.key === "Escape") { e.stopPropagation(); close(); }
    if (e.key === "Tab") {
      const f = [...box.querySelectorAll("button, [href], input, textarea, select, [tabindex]:not([tabindex='-1'])")].filter((x) => !x.disabled && x.offsetParent);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f.at(-1).focus(); }
      else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); }
    }
  };
  const close = () => { back.remove(); document.removeEventListener("keydown", onKey, true); prev?.focus?.({ preventScroll: true }); };
  back.addEventListener("click", (e) => { if (e.target === back) close(); });
  document.addEventListener("keydown", onKey, true);
  onMount?.(box, close);
  (box.querySelector("[autofocus]") || box.querySelector("input, textarea, select, button, a"))?.focus();
  return close;
}

// progress ring svg (big, with a number and "of max")
export function ring(value, max, color = "var(--accent)", label = "") {
  const r = 50, c = 2 * Math.PI * r, k = max ? Math.min(1, value / max) : 0;
  return `<svg class="ring" viewBox="0 0 120 120" role="img" aria-label="${esc(label || `${value} of ${max}`)}">
    <circle cx="60" cy="60" r="${r}" stroke="var(--track)"/>
    <circle cx="60" cy="60" r="${r}" stroke="${color}" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - k)}" transform="rotate(-90 60 60)"/>
    <text x="60" y="66" text-anchor="middle" font-size="30" font-weight="600" fill="var(--text)" class="tnum">${value}</text>
    <text x="60" y="86" text-anchor="middle" font-size="13" fill="var(--muted)">of ${max}</text></svg>`;
}
// a small ring with a percentage, for cards
export function miniRing(value, max, color = "var(--accent)", size = 44, label = "") {
  const r = 18, c = 2 * Math.PI * r, k = max ? Math.min(1, value / max) : 0;
  return `<svg class="mring" width="${size}" height="${size}" viewBox="0 0 44 44" role="img" aria-label="${esc(label || `${value} of ${max}`)}">
    <circle cx="22" cy="22" r="${r}" fill="none" stroke="var(--track)" stroke-width="3"/>
    <circle cx="22" cy="22" r="${r}" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - k)}" transform="rotate(-90 22 22)"/>
    <text x="22" y="26" text-anchor="middle" font-size="11" font-weight="600" fill="var(--text)" class="tnum">${pct(value, max)}%</text></svg>`;
}

// ---------- drag-to-resize: a splitter between two panes ----------
// axis "x": sets --split on the container as a percentage; "y" likewise with --vsplit. Remembers it under key.
export function splitter(handle, container, { axis = "x", key, min = 22, max = 78, def = 46 } = {}) {
  const prop = axis === "x" ? "--split" : "--vsplit";
  let v = +(localStorage.getItem(key) || def); if (!(v >= min && v <= max)) v = def;
  container.style.setProperty(prop, v + "%");
  const setV = (n) => { v = Math.min(max, Math.max(min, n)); container.style.setProperty(prop, v + "%"); handle.setAttribute("aria-valuenow", Math.round(v)); };
  handle.setAttribute("role", "separator"); handle.setAttribute("tabindex", "0"); handle.setAttribute("aria-orientation", axis === "x" ? "vertical" : "horizontal");
  handle.setAttribute("aria-valuemin", min); handle.setAttribute("aria-valuemax", max); handle.setAttribute("aria-valuenow", Math.round(v));
  const persist = () => { try { localStorage.setItem(key, String(Math.round(v))); } catch (e) {} window.dispatchEvent(new Event("resize")); };
  handle.addEventListener("pointerdown", (e) => {
    e.preventDefault(); handle.setPointerCapture(e.pointerId); handle.classList.add("drag"); document.body.classList.add(axis === "x" ? "resizing-x" : "resizing-y");
    const r = container.getBoundingClientRect();
    const move = (ev) => setV(axis === "x" ? ((ev.clientX - r.left) / r.width) * 100 : ((ev.clientY - r.top) / r.height) * 100);
    const up = () => { handle.removeEventListener("pointermove", move); handle.removeEventListener("pointerup", up); handle.classList.remove("drag"); document.body.classList.remove("resizing-x", "resizing-y"); persist(); };
    handle.addEventListener("pointermove", move); handle.addEventListener("pointerup", up);
  });
  handle.addEventListener("keydown", (e) => {
    const d = { ArrowLeft: -2, ArrowUp: -2, ArrowRight: 2, ArrowDown: 2 }[e.key];
    if (d) { e.preventDefault(); setV(v + d); persist(); }
  });
  handle.addEventListener("dblclick", () => { setV(def); persist(); });
}

export const kbd = (s) => s.split(" ").map((k) => `<kbd>${esc(k)}</kbd>`).join("");
