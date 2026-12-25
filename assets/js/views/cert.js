// Course certificates. When every lesson of a course is complete, the course page offers one. The server issues it
// (issue_certificate() checks all lessons are complete), so the id can be verified by anyone at <site>/?cert=<id>.
// The learner can download a PDF (made in the browser with jsPDF), add it to their LinkedIn profile, or share it.
import { esc, icon, toast } from "../ui.js";
import { rpc, configured, syncNow } from "../cloud.js";
import { course, COURSES } from "../data.js";
import { state } from "../store.js";

const JSPDF = "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.2/jspdf.umd.min.js";
let jspdf = null;
function loadPdf() {
  jspdf ||= new Promise((res, rej) => {
    if (window.jspdf) return res(window.jspdf.jsPDF);
    const s = document.createElement("script"); s.src = JSPDF; s.async = true;
    s.onload = () => (window.jspdf ? res(window.jspdf.jsPDF) : rej(new Error("PDF maker failed to load")));
    s.onerror = () => { jspdf = null; rej(new Error("PDF maker failed to load")); };
    document.head.appendChild(s);
  });
  return jspdf;
}
const siteUrl = () => location.origin + location.pathname.replace(/index\.html$/, "");
export const certUrl = (id) => `${siteUrl()}?cert=${encodeURIComponent(id)}`;
const fmtDate = (t) => new Date(t).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
const certName = (c) => `${c.title}: ${c.lessons.length}-lesson course`;

export function certCard(c) {
  return `<section class="card cert-card" style="--cc:${c.color}" id="cert-card">
    <div class="cert-ic">${icon("trophy")}</div>
    <div class="cert-main"><h2>You finished ${esc(c.title)}</h2>
      <p class="sub" id="cert-sub">${configured() ? "Get your certificate: a PDF you can keep, add to your LinkedIn profile, and share. Anyone can check it's real with its link." : "Certificates need an account, so they can be verified. Sign in with an account to get one."}</p>
      <div class="row" id="cert-actions">${configured() ? `<button type="button" class="btn primary" id="cert-get">${icon("trophy")} Get my certificate</button>` : ""}</div>
    </div></section>`;
}

export function mountCertCard(root, c) {
  const get = root.querySelector("#cert-get"); if (!get) return;
  const sub = root.querySelector("#cert-sub"), actions = root.querySelector("#cert-actions");
  get.addEventListener("click", async () => {
    get.disabled = true; get.textContent = "Checking your lessons…";
    try {
      await syncNow();   // make sure the server has every completed lesson before it checks
      const cert = await rpc("issue_certificate", { p_course: c.id, p_lessons: c.lessons.length });
      show(cert);
    } catch (e) {
      get.disabled = false; get.innerHTML = `${icon("trophy")} Get my certificate`;
      sub.textContent = /finish all lessons/i.test(e.message) ? `The server doesn't have all ${c.lessons.length} lessons as complete yet (${e.message.replace(/^.*\((.*)\).*$/, "$1")}). Wait a moment for your progress to sync, then try again.` : e.message;
    }
  });
  function show(cert) {
    const url = certUrl(cert.id), d = new Date(cert.issued_at);
    const add = `https://www.linkedin.com/profile/add?${new URLSearchParams({ startTask: "CERTIFICATION_NAME", name: certName(c), organizationName: "InterviewMax",
      issueYear: String(d.getFullYear()), issueMonth: String(d.getMonth() + 1), certUrl: url, certId: cert.id })}`;
    const share = `https://www.linkedin.com/sharing/share-offsite/?${new URLSearchParams({ url })}`;
    sub.innerHTML = `Issued to <b>${esc(cert.name)}</b> on ${fmtDate(cert.issued_at)} · ID <code>${esc(cert.id)}</code>. Anyone can check it at <a href="${esc(url)}" target="_blank" rel="noopener">its link</a>.`;
    actions.innerHTML = `<button type="button" class="btn primary" id="cert-pdf">${icon("download")} Download PDF</button>
      <a class="btn" href="${esc(add)}" target="_blank" rel="noopener noreferrer">${icon("plus")} Add to LinkedIn profile</a>
      <a class="btn" href="${esc(share)}" target="_blank" rel="noopener noreferrer">Share on LinkedIn</a>
      <button type="button" class="btn ghost" id="cert-copy">Copy link</button>`;
    actions.querySelector("#cert-pdf").addEventListener("click", () => pdf(cert, c).catch((e) => toast(e.message)));
    actions.querySelector("#cert-copy").addEventListener("click", () => navigator.clipboard.writeText(url).then(() => toast("Link copied.")));
  }
}

// A4 landscape certificate drawn with jsPDF (built-in Helvetica; no external images)
export async function pdf(cert, c) {
  const JsPDF = await loadPdf();
  const doc = new JsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const W = 297, H = 210;
  const hex = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim();
  const rgb = /^#([0-9a-f]{6})$/i.test(hex) ? [0, 2, 4].map((i) => parseInt(hex.slice(1 + i, 3 + i), 16)) : [42, 111, 219];
  doc.setFillColor(250, 250, 251); doc.rect(0, 0, W, H, "F");
  doc.setDrawColor(...rgb); doc.setLineWidth(1.2); doc.rect(10, 10, W - 20, H - 20);
  doc.setLineWidth(0.3); doc.rect(13, 13, W - 26, H - 26);
  doc.setFillColor(...rgb); doc.roundedRect(W / 2 - 7, 24, 14, 14, 3, 3, "F");
  doc.setTextColor(255, 255, 255); doc.setFont("helvetica", "bold"); doc.setFontSize(12); doc.text("IM", W / 2, 33, { align: "center" });
  doc.setTextColor(20, 22, 28); doc.setFontSize(13); doc.text("InterviewMax", W / 2, 47, { align: "center" });
  doc.setFont("helvetica", "normal"); doc.setFontSize(11); doc.setTextColor(110, 114, 125);
  doc.text("CERTIFICATE OF COMPLETION", W / 2, 62, { align: "center" });
  doc.setFontSize(12); doc.text("This certifies that", W / 2, 78, { align: "center" });
  doc.setFont("helvetica", "bold"); doc.setTextColor(20, 22, 28); doc.setFontSize(30); doc.text(cert.name, W / 2, 96, { align: "center", maxWidth: W - 60 });
  doc.setFont("helvetica", "normal"); doc.setFontSize(12); doc.setTextColor(110, 114, 125); doc.text("has completed the course", W / 2, 110, { align: "center" });
  doc.setFont("helvetica", "bold"); doc.setFontSize(20); doc.setTextColor(...rgb); doc.text(c.title, W / 2, 124, { align: "center", maxWidth: W - 60 });
  doc.setFont("helvetica", "normal"); doc.setFontSize(11); doc.setTextColor(90, 94, 104);
  doc.text(`${c.lessons.length} lessons, each with a narrated video, exercises, a hands-on assignment and a tested coding problem.`, W / 2, 136, { align: "center", maxWidth: W - 70 });
  doc.setDrawColor(200, 203, 210); doc.setLineWidth(0.3);
  doc.line(50, 168, 120, 168); doc.line(W - 120, 168, W - 50, 168);
  doc.setTextColor(20, 22, 28); doc.setFontSize(12); doc.text(fmtDate(cert.issued_at), 85, 164, { align: "center" });
  doc.text("Manas Nikte", W - 85, 164, { align: "center" });
  doc.setFontSize(9); doc.setTextColor(110, 114, 125); doc.text("Date issued", 85, 174, { align: "center" }); doc.text("Founder, InterviewMax", W - 85, 174, { align: "center" });
  doc.setFontSize(9); doc.text(`Certificate ID ${cert.id}  ·  Verify at ${certUrl(cert.id)}`, W / 2, 190, { align: "center" });
  doc.save(`InterviewMax-${c.id}-certificate-${cert.id}.pdf`);
}

// Public page for ?cert=<id>: works signed out (get_certificate is open to everyone, one certificate per id)
export async function verifyPage(el, id) {
  el.innerHTML = `<div class="verify"><div class="verify-card"><p class="muted">Checking certificate ${esc(id)}…</p></div></div>`;
  let cert = null, err = "";
  try { const r = await rpc("get_certificate", { p_id: id }); cert = Array.isArray(r) ? r[0] : r; } catch (e) { err = e.message; }
  const c = cert && (course(cert.course_id) || COURSES.find((x) => x.id === cert.course_id));
  el.innerHTML = `<div class="verify"><div class="verify-card">
    <div class="verify-brand"><img src="assets/favicon.svg" alt="" width="32" height="32"><div><b>InterviewMax</b><span class="muted small">Built by Manas Nikte</span></div></div>
    ${cert ? `<p class="verify-ok">${icon("check")} Verified certificate</p>
      <h1>${esc(cert.name)}</h1><p class="sub">completed <b>${esc(c?.title || cert.course_id)}</b>${c?.lessons?.length ? `, a ${c.lessons.length}-lesson course` : ""}, on ${fmtDate(cert.issued_at)}.</p>
      <dl class="ad-dl"><dt>Certificate ID</dt><dd><code>${esc(cert.id)}</code></dd><dt>Issued by</dt><dd>InterviewMax</dd></dl>`
      : `<p class="verify-bad">${icon("alert")} Not found</p><h1>No certificate with this ID</h1><p class="sub">${err ? esc(err) : "Check the link. Certificate IDs are 12 letters and digits."}</p>`}
    <a class="btn primary" href="${esc(siteUrl())}">Learn on InterviewMax</a>
  </div></div>`;
}
