// Admin: everyone using InterviewMax, for the owner only. The data comes from the Supabase function admin_overview(),
// which refuses anyone not listed in public.admins (checked on the server, so hiding this page is not the security).
// Shows: totals, the last 7 days, where learners are (approximate city), and one row per learner with their 7-day
// activity, lessons, courses and certificates.
import { esc, icon, toast } from "../ui.js";
import { rpc, configured } from "../cloud.js";
import { COURSES, course } from "../data.js";
import { localDate } from "../store.js";

let admin = false;
export const isAdmin = () => admin;
export function resetAdmin() { admin = false; }
export async function checkAdmin() {
  admin = false;
  if (!configured()) return false;
  try { admin = (await rpc("is_admin")) === true; } catch { admin = false; }
  return admin;
}

const LEAFLET = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/";
let leaflet = null;
function loadLeaflet() {
  leaflet ||= new Promise((res, rej) => {
    if (window.L) return res(window.L);
    const css = document.createElement("link"); css.rel = "stylesheet"; css.href = LEAFLET + "leaflet.min.css"; document.head.appendChild(css);
    const s = document.createElement("script"); s.src = LEAFLET + "leaflet.min.js"; s.async = true;
    s.onload = () => res(window.L); s.onerror = () => { leaflet = null; rej(new Error("map failed to load")); };
    document.head.appendChild(s);
  });
  return leaflet;
}

const DAY = 864e5;
const days = (n) => [...Array(n)].map((_, i) => localDate(new Date(Date.now() - (n - 1 - i) * DAY)));
const ago = (t) => {
  if (!t) return "never";
  const s = (Date.now() - new Date(t)) / 1000;
  if (s < 90) return "just now"; if (s < 3600) return `${Math.round(s / 60)} min ago`; if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  const d = Math.round(s / 86400); return d === 1 ? "yesterday" : d < 30 ? `${d} days ago` : new Date(t).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
};
const initials = (n) => String(n || "?").split(/[\s._@-]+/).filter(Boolean).slice(0, 2).map((x) => x[0].toUpperCase()).join("") || "?";
const place = (r) => [r.city, r.region && r.region !== r.city ? r.region : null, r.country].filter(Boolean).join(", ");

function shape(rows) {
  const d7 = days(7), d14 = days(14), weekAgo = Date.now() - 7 * DAY;
  return rows.map((r) => {
    const act = r.activity || {}, comp = r.completed || {};
    const series = d7.map((d) => ({ d, a: act[d] || 0, c: comp[d] || 0 }));
    const active7 = series.some((x) => x.a > 0) || (r.last_active && new Date(r.last_active) > weekAgo);
    const lessons7 = series.reduce((n, x) => n + x.c, 0);
    const actions7 = series.reduce((n, x) => n + x.a, 0);
    const started = (r.lessons_done || 0) > 0 || Object.keys(act).length > 0 || (r.courses || []).length > 0;
    const status = active7 ? "active" : started ? "inactive" : "new";
    return { ...r, series, active7, lessons7, actions7, status, d14: d14.map((d) => act[d] || 0) };
  });
}

export function adminPage() {
  if (!admin) {
    return { html: `<div class="empty-state"><div class="es-icon">${icon("lock")}</div><h2>Admins only</h2><p>This page is for the owner of InterviewMax.</p><a class="btn primary" href="#/">Go to your dashboard</a></div>`, title: "Admin" };
  }
  const html = `
  <header class="page-head"><div><h1>Admin</h1><p class="sub">Everyone using InterviewMax. Only you see this page; the data comes from the server, which checks you're an admin.</p></div>
    <button type="button" class="btn" id="ad-refresh">${icon("reset")} Refresh</button></header>
  <div id="ad-body"><div class="card"><p class="muted">Loading learners…</p></div></div>`;
  return { html, title: "Admin", wide: true, mount(root) {
    let map = null, rows = [], filter = "all", query = "";
    const body = root.querySelector("#ad-body");
    const load = async () => {
      try { rows = shape(await rpc("admin_overview") || []); draw(); }
      catch (e) { body.innerHTML = `<div class="card"><h2>Couldn't load your learners</h2><p class="sub">${esc(e.message)}</p></div>`; }
    };
    root.querySelector("#ad-refresh").addEventListener("click", () => { load(); toast("Refreshed."); });

    function draw() {
      const weekAgo = Date.now() - 7 * DAY;
      const k = {
        users: rows.length,
        active: rows.filter((r) => r.active7).length,
        fresh: rows.filter((r) => new Date(r.joined) > weekAgo).length,
        lessons: rows.reduce((n, r) => n + r.lessons7, 0),
        views: rows.reduce((n, r) => n + (r.views_7d || 0), 0),
        certs: rows.reduce((n, r) => n + (r.certificates || []).length, 0),
        located: rows.filter((r) => r.lat != null && r.lon != null).length,
      };
      const d7 = days(7);
      const perDay = d7.map((d) => ({ d, active: rows.filter((r) => (r.activity || {})[d] > 0).length, done: rows.reduce((n, r) => n + ((r.completed || {})[d] || 0), 0) }));
      const max = Math.max(1, ...perDay.map((x) => Math.max(x.active, x.done)));
      const dayLabel = (d) => new Date(d + "T12:00").toLocaleDateString(undefined, { weekday: "short" });
      body.innerHTML = `
      <div class="ad-kpis">
        ${[["users", k.users, "Learners"], ["active", k.active, "Active · last 7 days"], ["fresh", k.fresh, "Joined this week"],
           ["", k.lessons, "Lessons completed · 7 days"], ["", k.views, "Videos opened · 7 days"], ["", k.certs, "Certificates"]]
          .map(([f, v, l]) => `<${f ? `button type="button" data-f="${f}"` : "div"} class="ad-tile${f && filter === f ? " on" : ""}"><b class="tnum">${v}</b><span>${l}</span></${f ? "button" : "div"}>`).join("")}
      </div>
      <div class="ad-grid">
        <section class="card">
          <div class="card-head"><h2>Last 7 days</h2><span class="spacer"></span><span class="ad-legend"><i class="a"></i>Active learners <i class="c"></i>Lessons completed</span></div>
          <div class="ad-week" role="img" aria-label="Active learners and lessons completed per day, last 7 days">
            ${perDay.map((x) => `<div class="ad-day" title="${dayLabel(x.d)} ${x.d}: ${x.active} active, ${x.done} lessons completed">
              <div class="ad-bars"><i class="a" style="height:${(x.active / max) * 100}%"></i><i class="c" style="height:${(x.done / max) * 100}%"></i></div>
              <span class="ad-n tnum">${x.active}/${x.done}</span><span class="ad-d">${dayLabel(x.d)}</span></div>`).join("")}
          </div>
        </section>
        <section class="card">
          <div class="card-head"><h2>Where learners are</h2><span class="spacer"></span><span class="muted small">${k.located} of ${k.users} located · approximate city</span></div>
          <div id="ad-map" class="ad-map"></div>
        </section>
      </div>
      <section class="card flush">
        <div class="ad-bar">
          <div class="seg-ctl" role="group" aria-label="Show">
            ${[["all", "All", k.users], ["active", "Active", k.active], ["inactive", "Inactive", rows.filter((r) => r.status === "inactive").length], ["new", "Not started", rows.filter((r) => r.status === "new").length]]
              .map(([f, l, n]) => `<button type="button" data-f="${f}" class="${filter === f ? "on" : ""}">${l} <span class="tnum muted">${n}</span></button>`).join("")}
          </div>
          <input type="search" id="ad-q" placeholder="Search name, email or city" aria-label="Search learners" value="${esc(query)}">
        </div>
        <div class="ad-table-wrap"><table class="ad-table">
          <thead><tr><th>Learner</th><th>Status</th><th>Last 7 days</th><th class="num">Lessons · 7 d</th><th class="num">All lessons</th><th>Courses</th><th>Location</th><th>Last active</th></tr></thead>
          ${list().map((r, i) => row(r, i)).join("") || `<tbody><tr><td colspan="8" class="muted">No learners match.</td></tr></tbody>`}
        </table></div>
      </section>`;
      body.querySelectorAll("[data-f]").forEach((b) => b.addEventListener("click", () => { filter = b.dataset.f === "fresh" ? "fresh" : b.dataset.f; draw(); }));
      const q = body.querySelector("#ad-q");
      q.addEventListener("input", () => { query = q.value; const pos = q.selectionStart; draw(); const n = body.querySelector("#ad-q"); n.focus(); n.setSelectionRange(pos, pos); });
      body.querySelectorAll(".ad-row").forEach((tr) => {
        const open = () => { const d = tr.nextElementSibling; const on = d.hidden; d.hidden = !on; tr.setAttribute("aria-expanded", String(on)); };
        tr.addEventListener("click", open);
        tr.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
      });
      drawMap();
    }
    function list() {
      const weekAgo = Date.now() - 7 * DAY, s = query.trim().toLowerCase();
      return rows.filter((r) => filter === "all" ? true : filter === "fresh" ? new Date(r.joined) > weekAgo : filter === "users" ? true : r.status === filter)
        .filter((r) => !s || `${r.name} ${r.email} ${place(r)}`.toLowerCase().includes(s));
    }
    function row(r, i) {
      const mx = Math.max(1, ...r.series.map((x) => x.a));
      const spark = `<span class="ad-spark" title="${r.actions7} actions in the last 7 days">${r.series.map((x) => `<i style="height:${Math.max(x.a ? 12 : 3, (x.a / mx) * 100)}%" title="${x.d}: ${x.a} actions, ${x.c} lessons completed"></i>`).join("")}</span>`;
      const st = { active: `<span class="badge done">Active</span>`, inactive: `<span class="badge">Inactive</span>`, new: `<span class="badge medium">Not started</span>` }[r.status];
      const chips = (r.courses || []).map((c) => `<span class="ad-cc" style="--cc:${COURSES.find((x) => x.id === c)?.color || "var(--accent)"}">${esc(course(c)?.short || c)}</span>`).join("") || `<span class="muted small">None chosen</span>`;
      const steps = r.steps || {};
      const byCourse = Object.entries(r.by_course || {});
      return `<tbody class="ad-person">
        <tr class="ad-row" tabindex="0" aria-expanded="false" aria-controls="ad-d${i}">
          <td><span class="ad-who"><span class="ad-av">${esc(initials(r.name))}</span><span><b>${esc(r.name)}</b><span class="meta">${esc(r.email)} · joined ${ago(r.joined)}</span></span></span></td>
          <td>${st}</td><td>${spark}</td><td class="num tnum">${r.lessons7}</td><td class="num tnum">${r.lessons_done || 0}</td>
          <td><span class="ad-ccs">${chips}</span></td><td>${place(r) ? esc(place(r)) : `<span class="muted">Not known</span>`}</td><td class="nowrap muted small">${ago(r.last_active)}</td>
        </tr>
        <tr class="ad-detail" id="ad-d${i}" hidden><td colspan="8"><div class="ad-dgrid">
          <section><h3>Account</h3><dl class="ad-dl">
            <dt>Email</dt><dd>${esc(r.email)}${r.confirmed ? "" : ` <span class="badge medium">not confirmed</span>`}</dd>
            <dt>Joined</dt><dd>${new Date(r.joined).toLocaleString()}</dd>
            <dt>Last signed in</dt><dd>${r.last_sign_in ? new Date(r.last_sign_in).toLocaleString() : "Never"}</dd>
            <dt>Location</dt><dd>${place(r) ? esc(place(r)) : "Not known"}</dd>
            <dt>Videos opened · 7 days</dt><dd>${r.views_7d || 0}</dd>
            <dt>Problems solved</dt><dd>${r.solved || 0}</dd>
          </dl></section>
          <section><h3>Steps done (all time)</h3><div class="ad-steps">
            ${[["video", "Videos"], ["quiz", "Exercises"], ["assignment", "Assignments"], ["code", "Code"]].map(([k2, l]) => `<div><b class="tnum">${steps[k2] || 0}</b><span>${l}</span></div>`).join("")}
          </div>
          <h3>Lessons completed by course</h3>${byCourse.length ? byCourse.map(([c, n]) => { const t = course(c)?.lessons?.length || 20; return `<div class="ad-cbar"><span>${esc(course(c)?.short || c)}</span><span class="pbar"><i style="width:${Math.round((n / t) * 100)}%;background:${COURSES.find((x) => x.id === c)?.color || "var(--accent)"}"></i></span><span class="tnum muted small">${n}/${t}</span></div>`; }).join("") : `<p class="muted small">No lessons completed yet.</p>`}
          </section>
          <section><h3>Last 7 days</h3><div class="ad-mini">${r.series.map((x) => `<div title="${x.d}"><span class="tnum">${x.a}</span><small>${new Date(x.d + "T12:00").toLocaleDateString(undefined, { weekday: "narrow" })}</small></div>`).join("")}</div>
            <h3>Certificates</h3>${(r.certificates || []).length ? (r.certificates || []).map((c) => `<p class="small">${esc(course(c.course)?.title || c.course)} · <a href="?cert=${esc(c.id)}" target="_blank" rel="noopener">${esc(c.id)}</a> · ${new Date(c.at).toLocaleDateString()}</p>`).join("") : `<p class="muted small">None yet.</p>`}
          </section>
        </div></td></tr>
      </tbody>`;
    }
    async function drawMap() {
      const el = body.querySelector("#ad-map"); if (!el) return;
      const pts = new Map();
      for (const r of rows) if (r.lat != null && r.lon != null) {
        const key = `${(+r.lat).toFixed(1)},${(+r.lon).toFixed(1)}`;
        const p = pts.get(key) || { lat: +r.lat, lon: +r.lon, label: place(r), n: 0, active: 0 };
        p.n++; if (r.active7) p.active++; pts.set(key, p);
      }
      try {
        const L = await loadLeaflet();
        if (!el.isConnected) return;
        map?.remove();
        map = L.map(el, { scrollWheelZoom: false, worldCopyJump: true }).setView([25, 0], 2);
        const dark = document.documentElement.dataset.theme === "dark" || (document.documentElement.dataset.theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
        const base = `https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_${dark ? "Dark" : "Light"}_Gray_Base/MapServer/tile/{z}/{y}/{x}`;
        L.tileLayer(base, { maxZoom: 13, attribution: "Tiles &copy; Esri &mdash; Esri, HERE, Garmin, &copy; OpenStreetMap contributors" }).addTo(map);
        const accent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#2a6fdb";
        const all = [];
        for (const p of pts.values()) {
          all.push([p.lat, p.lon]);
          L.circleMarker([p.lat, p.lon], { radius: 6 + Math.min(14, Math.sqrt(p.n) * 4), color: accent, weight: 2, fillColor: accent, fillOpacity: p.active ? 0.55 : 0.2 })
            .addTo(map).bindPopup(`<b>${esc(p.label || "Unknown place")}</b><br>${p.n} learner${p.n === 1 ? "" : "s"} · ${p.active} active this week`);
        }
        if (all.length === 1) map.setView(all[0], 5); else if (all.length > 1) map.fitBounds(all, { padding: [30, 30], maxZoom: 6 });
      } catch { el.innerHTML = `<p class="muted small" style="padding:16px">The map didn't load. ${pts.size} place${pts.size === 1 ? "" : "s"} known.</p>`; }
    }
    load();
    return () => { map?.remove(); map = null; };
  } };
}
