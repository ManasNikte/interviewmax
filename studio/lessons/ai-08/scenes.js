// Lesson video ai-08 · RAG. Beat 1 reuses the film's scene 8 (embed → retrieve top k → prompt → cited answer); beats 2-5
// cover building the prompt (rank, dedupe, k, numbering, character budget, header, "(none)": the code problem),
// citations and incremental re-indexing (RAG vs fine-tuning), debugging retrieval first + the k trade-off, and query
// rewriting from chat history. Every frame is a pure function of (u, lt).
import { THREE, C, S, V, lerp, win, mat, glow, box, cell, rod, glassBox, setOpacity, pop, tint, colLerp, label, screenLabel,
  keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, model, pulse, mid, mtop, trip, hop, docCard, slab, mkPool, user } from "../../kits/ai/kit.js";

const RIG = (u, p = V(0, 3.2, 17), l = V(0, 2.6, 0)) => camKeys(u, [[0, p, l]], 0.3);
const hbar = (g, color) => { const b = box(1, 0.5, 0.5, mat(color, { e: color, ei: 0.45, r: 0.4 }), 0.03); g.add(b); return b; };
const setH = (b, x0, w, y, z = 0) => { b.scale.set(Math.max(0.001, w), 1, 1); b.position.set(x0 + w / 2, y, z); b.visible = w > 0.01; };
const HEADER = "Answer using only the numbered sources.\nCite each claim like [1]. If the sources\ndo not answer the question, say you\ndon't know.";

// 2 · Build the prompt: rank (score desc, id asc), skip duplicate text, take k, number, fit the character budget
const B2 = (() => {
  const g = new THREE.Group();
  const CH = [["c1", "policy.md", "Refunds within 30 days", 0.82], ["c2", "faq.md", "Shipping takes 3-5 days", 0.41], ["c3", "policy.md", "Opened software: no refund", 0.77], ["c4", "policy.md", "Refunds within 30 days", 0.80]];
  const rank = CH.map((c, i) => i).sort((a, b) => CH[b][3] - CH[a][3] || (CH[a][0] < CH[b][0] ? -1 : 1));   // c1, c4, c3, c2
  const cards = CH.map(() => { const c = cell(C.blue, 5.2, 0.7, 0.45, 0.35); g.add(c); return c; });
  const cut = box(6.0, 0.05, 0.8, glow(C.amber, 0.9), 0.01); g.add(cut);
  const segs = [64, 51, 46].map((n, i) => hbar(g, i < 2 ? C.teal : C.red)); const lim = glassBox(120 * 0.06, 0.75, 0.75, C.amber, 0.05); g.add(lim);
  return { group: g, update(u, lt) {
    RIG(u);
    const srt = S(lt(0) + 1.6, lt(0) + 2.8, u), dup = S(lt(0) + 5.0, lt(0) + 5.8, u), kk = S(lt(0) + 6.6, lt(0) + 7.2, u);
    const outCards = S(lt(2) - 0.4, lt(2) + 0.2, u);
    cards.forEach((c, i) => { const r = rank.indexOf(i), rr = r > 1 ? r - dup : r;   // after the duplicate is dropped, rows close up
      c.position.set(4.2, 5.0 - lerp(i, rr, srt) * 0.95, 0); pop(c, S(lt(0) + 0.6 + i * 0.2, lt(0) + 1.0 + i * 0.2, u) * (i === 3 ? 1 - dup : 1) * (1 - outCards));
      const keep = i === 0 || i === 2; tint(c, colLerp(colLerp(C.blue, C.red, i === 3 ? S(lt(0) + 4.4, lt(0) + 5.0, u) : 0), keep ? C.teal : C.dim, kk), 0.4); });
    cut.position.set(4.2, 5.0 - 1.5 * 0.95, 0.3); pop(cut, kk * (1 - outCards));
    // budget (example: k = 3, maxChars = 120)
    const ob = S(lt(2) + 3.0, lt(2) + 3.6, u) * (1 - S(lt(3) - 0.3, lt(3) + 0.3, u));
    let x = 0.6; [64, 51, 46].forEach((n, i) => { const k = S(lt(2) + 3.4 + i * 0.9, lt(2) + 4.0 + i * 0.9, u) * ob; setH(segs[i], x, n * 0.06 * k, 1.4, i === 2 ? 0.3 : 0); x += n * 0.06; });
    lim.position.set(0.6 + 3.6, 1.4, 0); setOpacity(lim, ob);
    // labels
    cards.forEach((c, i) => label(`${CH[i][0]} · ${CH[i][2]} · ${CH[i][3].toFixed(2)}`, c.position.clone().add(V(0, 0, 0.35)), "small", c.visible ? c.scale.x : 0));
    label("“How long is the refund window?”", V(4.2, 1.2, 0), "code amber", S(lt(1) + 0.2, lt(1) + 0.8, u) * (1 - outCards));
    label("same text as c1 → skip", V(4.2, 5.0 - 1 * 0.95 - 0.0, 0.6), "tag red", win(lt(0) + 4.2, lt(0) + 5.8, u, 0.3));
    label("k = 2", V(1.0, 5.0 - 1.5 * 0.95, 0.3), "tag amber", kk * (1 - outCards));
    const lines = "Sources:\n[1] (policy.md) Refunds are accepted\n    within 30 days of delivery.\n[2] (policy.md) Opened software cannot\n    be refunded.\n\nQuestion: How long is the refund window?";
    screenLabel(lines, 110, 300, "panel teal", S(lt(2) + 0.2, lt(2) + 0.8, u) * (1 - S(lt(3) - 0.3, lt(3) + 0.2, u)));
    screenLabel(HEADER + "\n\nSources:\n[1] (policy.md) Refunds are …\n[2] (policy.md) Opened software …\n\nQuestion: How long is the …", 110, 260, "panel violet", S(lt(3) - 0.1, lt(3) + 0.5, u) * (1 - S(lt(3) + 7.0, lt(3) + 7.4, u)));
    screenLabel(HEADER + "\n\nSources:\n(none)\n\nQuestion: What is the SLA?", 110, 260, "panel amber", S(lt(3) + 7.2, lt(3) + 7.7, u));
    label("example: k = 3, maxChars = 120", V(4.2, 2.4, 0), "small", ob);
    label("64 + 51 = 115 ≤ 120 ✓", V(4.2, 0.6, 0), "small teal", S(lt(2) + 4.6, lt(2) + 5.1, u) * ob);
    label("+ 46 = 161 > 120 → stop", V(8.0, 1.4, 0.4), "small red", S(lt(2) + 5.6, lt(2) + 6.1, u) * ob);
    label("citations: [c1, c3]", V(4.2, 3.0, 0), "code teal", S(lt(2) + 0.8, lt(2) + 1.4, u) * (1 - S(lt(2) + 2.6, lt(2) + 3.0, u)));
    fx("poof", V(4.2, 5.0 - 0.95, 0.3), u, lt(0) + 5.1, { size: 1.0 });
    keyTag("Rank · dedupe · k · number · fit", S(lt(2) + 6.4, lt(2) + 7.2, u), "teal");
  } };
})();

// 3 · Citations and updates: [n] links to its chunk; claims checked one by one; re-index only changed chunks
const B3 = (() => {
  const g = new THREE.Group();
  const D = [0, 1].map(() => { const d = docCard(0xdfe7ec, 1.3, 1.6); g.add(d); return d; });
  const links = [0, 1].map(() => { const r = rod(C.teal, 0.03, 0.8); g.add(r); return r; });
  const HB = Array.from({ length: 8 }, () => { const c = cell(C.blue, 0.85, 0.85, 0.4, 0.35); g.add(c); return c; });
  const CHG = [2, 5];
  return { group: g, update(u, lt) {
    RIG(u);
    const outA = S(lt(2) - 0.4, lt(2) + 0.2, u);
    const DP = [V(-0.8, 0.2, 0), V(1.4, 0.2, 0)];
    D.forEach((d, i) => { d.position.copy(DP[i]); pop(d, S(lt(0) + 2.0 + i * 0.4, lt(0) + 2.5 + i * 0.4, u) * (1 - outA)); });
    const AN = [V(3.2, 5.2, 0), V(3.2, 4.4, 0)];
    links.forEach((r, i) => { const k = S(lt(0) + 3.0 + i * 0.6, lt(0) + 3.6 + i * 0.6, u) * (1 - outA); r.userData.set(AN[i].clone().add(V(-2.7, 0, 0)), AN[i].clone().add(V(-2.7, 0, 0)).lerp(DP[i].clone().add(V(0, 1.7, 0)), k)); r.visible = k > 0.02; });
    // quarterly update
    HB.forEach((c, i) => { c.position.set(-0.6 + i * 1.05, 3.2, 0); pop(c, S(lt(2) + 0.4 + i * 0.08, lt(2) + 0.8 + i * 0.08, u) * (1 - S(lt(2) + 4.0, lt(2) + 4.6, u) * 0.5));
      tint(c, CHG.includes(i) ? colLerp(C.blue, C.amber, S(lt(2) + 1.6, lt(2) + 2.1, u)).lerp(new THREE.Color(C.teal), S(lt(2) + 3.0, lt(2) + 3.6, u)) : C.blue, 0.4); });
    // labels
    label("Refunds within 30 days [1].", AN[0], "code", S(lt(0) + 1.0, lt(0) + 1.6, u) * (1 - outA));
    label("Opened software: no refund [2].", AN[1], "code", S(lt(0) + 1.4, lt(0) + 2.0, u) * (1 - outA));
    label("policy.md §2", DP[0].clone().add(V(0, -0.45, 0.5)), "small", D[0].visible ? 1 : 0); label("policy.md §5", DP[1].clone().add(V(0, -0.45, 0.5)), "small", D[1].visible ? 1 : 0);
    label("claim 1 ✓ supported", V(5.6, 2.4, 0), "tag teal", S(lt(1) + 2.4, lt(1) + 3.0, u) * (1 - outA));
    label("claim 2 ✓ supported", V(5.6, 1.6, 0), "tag teal", S(lt(1) + 3.2, lt(1) + 3.8, u) * (1 - outA));
    label("handbook · 8 sections shown", V(3.1, 4.3, 0), "small", S(lt(2) + 0.6, lt(2) + 1.2, u));
    label("2 changed → re-embed", V(1.5, 2.2, 0), "tag amber", S(lt(2) + 2.0, lt(2) + 2.6, u));
    label("6 unchanged → skip", V(5.6, 2.2, 0), "tag dim", S(lt(2) + 2.4, lt(2) + 3.0, u));
    label("RAG: changing facts · sources", V(0.6, 0.6, 0), "tag teal", S(lt(2) + 4.4, lt(2) + 5.0, u));
    label("fine-tuning: behaviour · format", V(6.0, 0.6, 0), "tag violet", S(lt(2) + 7.4, lt(2) + 8.0, u));
    fx("spawn", V(-0.6 + 2 * 1.05, 3.2, 0.3), u, lt(2) + 3.0, { size: 0.9, pal: "teal" });
    fx("spawn", V(-0.6 + 5 * 1.05, 3.2, 0.3), u, lt(2) + 3.1, { size: 0.9, pal: "teal" });
    keyTag("Numbered sources = checkable answers", S(lt(1) + 3.6, lt(1) + 4.4, u), "teal");
  } };
})();

// 4 · Debug retrieval first: log retrieved chunks; quality ≤ retrieval; bigger k vs retrieve-more-then-rerank
const B4 = (() => {
  const g = new THREE.Group();
  const M = model(C.violet, 0.85); M.position.set(3.2, 0, 0); g.add(M);
  const RET = Array.from({ length: 5 }, () => { const c = cell(C.blue, 0.8, 0.8, 0.4, 0.35); g.add(c); return c; });
  const right = cell(C.teal, 0.8, 0.8, 0.4, 0.5); right.position.set(7.6, 4.6, 0); g.add(right);
  const many = Array.from({ length: 24 }, () => { const c = cell(C.blue, 0.42, 0.42, 0.3, 0.35); g.add(c); return c; });
  return { group: g, update(u, lt) {
    RIG(u);
    const outA = S(lt(2) - 0.4, lt(2) + 0.2, u);
    pop(M, S(lt(0) + 0.6, lt(0) + 1.2, u) * (1 - outA)); pulse(M, u);
    RET.forEach((c, i) => { c.position.set(-0.4 + i * 1.0, 4.6, 0); pop(c, S(lt(1) + 0.6 + i * 0.15, lt(1) + 1.0 + i * 0.15, u) * (1 - outA)); });
    pop(right, S(lt(1) + 2.4, lt(1) + 2.8, u) * (1 - outA)); tint(right, colLerp(C.teal, C.red, S(lt(1) + 3.4, lt(1) + 4.0, u)), 0.5);
    // k trade-off: retrieve 24, rerank, keep 5
    const kr = S(lt(2) + 3.6, lt(2) + 5.0, u);
    many.forEach((c, i) => { const keep = i < 5; const x0 = -0.6 + (i % 12) * 0.62, y0 = 4.6 - Math.floor(i / 12) * 0.62;
      c.position.set(lerp(x0, keep ? 2.2 + i * 0.62 : x0, kr), lerp(y0, keep ? 2.2 : y0, kr), 0); pop(c, S(lt(2) + 0.4 + i * 0.03, lt(2) + 0.8 + i * 0.03, u) * (keep ? 1 : 1 - kr));
      tint(c, keep ? colLerp(C.blue, C.teal, kr) : C.blue, 0.4); });
    // labels
    label("confident · wrong ✗", mtop(M, 2.7), "tag red", S(lt(0) + 2.0, lt(0) + 2.6, u) * (1 - outA));
    label("right doc is in the corpus", V(7.6, 5.6, 0), "small", S(lt(0) + 3.6, lt(0) + 4.2, u) * (1 - outA));
    screenLabel("log: retrieved for q17\n  c12  c40  c7  c3  c19\nexpected: c88 → not retrieved ✗", 110, 300, "panel red", S(lt(1) + 1.0, lt(1) + 1.6, u) * (1 - outA));
    RET.forEach((c, i) => label(["c12", "c40", "c7", "c3", "c19"][i], c.position.clone().add(V(0, 0, 0.3)), "small", c.visible ? c.scale.x : 0));
    label("c88", right.position.clone().add(V(0, 0, 0.3)), "small", right.visible ? right.scale.x : 0);
    label("model never saw it → answer quality ≤ retrieval", V(2.8, 3.2, 0), "tag amber", S(lt(1) + 4.4, lt(1) + 5.0, u) * (1 - outA));
    label("k = 24: more recall · more tokens, cost, distraction", V(3.0, 5.6, 0), "small amber", S(lt(2) + 1.0, lt(2) + 1.6, u) * (1 - kr));
    label("retrieve 24 → rerank → keep 5", V(3.4, 1.2, 0), "tag teal", S(lt(2) + 4.8, lt(2) + 5.4, u));
    fx("boom", mtop(M, 2.0), u, lt(0) + 2.0, { size: 0.8, pal: "fire" });
    keyTag("Wrong answer? Check retrieval first", S(lt(1) + 5.0, lt(1) + 5.8, u), "amber");
  } };
})();

// 5 · Rewrite the query: resolve "its" from chat history before retrieval; expand abbreviations
const B5 = (() => {
  const g = new THREE.Group();
  const U = user(C.blue); U.position.set(-0.8, 0, 0.8); g.add(U);
  const RW = model(C.amber, 0.6); RW.position.set(2.6, 0, 0); g.add(RW);
  const hits = [0, 1, 2].map(() => { const c = cell(C.blue, 3.2, 0.6, 0.4, 0.35); g.add(c); return c; });
  const qp = mkPool(g, 2, C.amber, 0.34);
  return { group: g, update(u, lt) {
    RIG(u);
    pop(U, S(lt(0) + 0.6, lt(0) + 1.2, u)); pop(RW, S(lt(2) + 0.2, lt(2) + 0.8, u)); pulse(RW, u);
    const bad = S(lt(1) + 1.0, lt(1) + 1.8, u) * (1 - S(lt(2) + 2.6, lt(2) + 3.2, u)), good = S(lt(2) + 3.4, lt(2) + 4.2, u);
    hits.forEach((c, i) => { c.position.set(6.4, 4.4 - i * 0.9, 0); pop(c, Math.max(bad, good)); tint(c, good > 0.5 ? (i === 0 ? C.teal : C.blue) : C.red, 0.4); });
    trip(qp[0], u, lt(1) + 0.1, 1.2, [V(-0.8, 2.0, 0.8), V(2.4, 3.8, 0.6), V(4.6, 3.6, 0)]);
    trip(qp[1], u, lt(2) + 1.6, 1.6, [V(-0.8, 2.0, 0.8), mid(RW), V(4.6, 3.6, 0)]);
    // labels
    label("“Tell me about the Pro plan.”", V(-0.8, 4.4, 0), "code", S(lt(0) + 1.4, lt(0) + 2.0, u));
    label("“What about its price?”", V(-0.8, 3.6, 0), "code amber", S(lt(0) + 3.8, lt(0) + 4.4, u));
    const BH = ["“Its features”: release notes", "Price of the Starter plan", "Pricing FAQ: taxes"], GH = ["Pro plan: price per month", "Pro plan: annual discount", "Plans compared"];
    hits.forEach((c, i) => label(good > 0.5 ? GH[i] : BH[i], c.position.clone().add(V(0, 0, 0.3)), "small", c.visible ? c.scale.x : 0));
    label("retrieval sees only this query ✗", V(6.4, 5.4, 0), "tag red", bad);
    label("rewrite with history", mtop(RW, 2.3), "small amber", S(lt(2) + 0.6, lt(2) + 1.2, u));
    label("“What is the price of the Pro plan?”", V(2.6, 5.6, 0), "code teal", S(lt(2) + 1.2, lt(2) + 1.8, u));
    label("right chunk ✓", V(6.4, 5.4, 0), "tag teal", S(lt(2) + 4.2, lt(2) + 4.8, u));
    label("“PTO policy” → “paid time off policy”", V(2.6, -0.4, 0.6), "code violet", S(lt(2) + 5.4, lt(2) + 6.0, u));
    fx("sparkle", V(6.4, 4.4, 0.3), u, lt(2) + 4.0, { pal: "teal", size: 1.0 });
    keyTag("Make the query self-contained", S(lt(2) + 6.0, lt(2) + 6.8, u), "teal");
  } };
})();

lessonRun({
  course: "AI engineering", n: 8, title: "RAG", color: C.teal,
  takeaway: "Rank, dedupe, number and fit the sources; cite them; and fix retrieval before the prompt.",
  beats: [
    { t: "Retrieve, then answer", scene: FILM[8] },
    { t: "Build the prompt", scene: B2 },
    { t: "Citations and updates", scene: B3 },
    { t: "Debug retrieval first", scene: B4 },
    { t: "Rewrite the query", scene: B5 },
  ],
});
