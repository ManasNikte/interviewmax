// Lesson video ai-05 · Vector databases. Beat 1 reuses the film's scene 5 (records, nearest k, metadata filter); beats 2-5
// cover the record + upsert by id + content hash (the code problem's store), pre- vs post-filtering, access control in
// the query, and choosing a store by scale. Every frame is a pure function of (u, lt).
import { THREE, C, S, V, lerp, win, mat, glow, box, sph, cell, glassBox, setOpacity, pop, tint, colLerp, label, screenLabel,
  keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, model, pulse, mid, trip, hop, ring, docCard, slab, user, mkPool } from "../../kits/ai/kit.js";

const RIG = (u, p = V(0, 3.2, 17), l = V(0, 2.6, 0)) => camKeys(u, [[0, p, l]], 0.3);

// 2 · The record and upserts: id · vector · metadata · text; upsert replaces by id; hashes skip unchanged chunks
const B2 = (() => {
  const g = new THREE.Group();
  const PARTS = [["id", 1.4, C.amber], ["vector", 2.0, C.violet], ["metadata", 2.2, C.blue], ["text", 2.0, C.teal]];
  const rec = PARTS.map(([, w, c]) => { const s = slab(c, w - 0.08, 0.7, 0.8); g.add(s); return s; });
  const ROWS = [["doc7#1", "9f2c"], ["doc7#2", "41ab"], ["doc7#3", "c0de"]];
  const rows = ROWS.map(() => { const c = cell(C.blue, 3.8, 0.6, 0.5, 0.35); g.add(c); return c; });
  const inc = mkPool(g, 1, C.amber, 0.4)[0], bad = mkPool(g, 1, C.red, 0.36)[0];
  return { group: g, update(u, lt) {
    RIG(u);
    let x = -0.6; const rx = [];
    rec.forEach((s, i) => { const w = PARTS[i][1]; rx.push(x + w / 2); s.position.set(x + w / 2, 5.0, 0); pop(s, S(lt(0) + 1.0 + i * 0.6, lt(0) + 1.5 + i * 0.6, u)); x += w; });
    // the store: three chunk rows
    const tIn = lt(1) - 0.2;
    rows.forEach((c, i) => { c.position.set(3.4, 3.2 - i * 0.85, 0); pop(c, S(tIn + i * 0.2, tIn + 0.4 + i * 0.2, u) * (1 - S(lt(2) + 4.8 + i * 0.15, lt(2) + 5.2 + i * 0.15, u))); });
    // re-ingesting doc7#3 lands on its own row (replace, not append)
    trip(inc, u, lt(1) + 3.6, 1.4, [V(8.6, 3.2 - 2 * 0.85, 0.6), V(5.6, 3.2 - 2 * 0.85, 0.6)]);
    const repl = win(lt(1) + 4.8, lt(1) + 6.4, u, 0.3); tint(rows[2], colLerp(C.blue, C.amber, repl), 0.4 + repl * 0.3);
    // edited document: chunk 2's hash changed → only it is re-embedded
    const ed = S(lt(2) + 0.6, lt(2) + 1.1, u);
    rows.forEach((c, i) => { if (i === 1) tint(c, colLerp(C.blue, C.red, ed * (1 - S(lt(2) + 2.0, lt(2) + 2.6, u))).lerp(new THREE.Color(C.teal), S(lt(2) + 2.0, lt(2) + 2.6, u)), 0.45); });
    // wrong length: rejected
    trip(bad, u, lt(2) + 6.6, 1.0, [V(8.6, 1.0, 0.6), V(6.2, 1.0, 0.6)]);
    // labels
    PARTS.forEach(([n], i) => label(n, V(rx[i], 5.0, 0.5), "small", rec[i].visible ? rec[i].scale.x : 0));
    screenLabel("{ id: \"doc7#3\",\n  vector: [0.12, −0.48, …],\n  metadata: { tenant: \"acme\",\n    source: \"refunds.pdf\",\n    chunk: 3, hash: \"c0de…\" },\n  text: \"Refunds take 5–7 days…\" }", 110, 290, "panel", S(lt(0) + 4.0, lt(0) + 4.6, u) * (1 - S(lt(1) - 0.3, lt(1) + 0.2, u)));
    label("cite · update · dedupe", V(rx[2], 3.9, 0), "tag blue", S(lt(0) + 6.4, lt(0) + 7.0, u) * (1 - S(lt(1), lt(1) + 0.5, u)));
    const h2 = S(lt(2) + 0.6, lt(2) + 1.0, u) > 0.5 ? "7e19 ≠ 41ab" : "41ab";
    rows.forEach((c, i) => label(`${ROWS[i][0]} · hash ${i === 1 ? h2 : ROWS[i][1]}`, c.position.clone().add(V(0, 0, 0.35)), "code", c.visible ? c.scale.x : 0));
    screenLabel("upsert(\"doc7#3\", v, meta)\n→ replaces, count stays 3", 110, 290, "panel amber", S(lt(1) + 0.4, lt(1) + 1.0, u) * (1 - S(lt(2) - 0.3, lt(2) + 0.2, u)));
    label("same id → replace, not append", V(3.4, 0.0, 0), "tag amber", S(lt(1) + 5.0, lt(1) + 5.6, u) * (1 - S(lt(2) - 0.2, lt(2) + 0.3, u)));
    label("same hash → skip · changed → re-embed", V(3.4, 0.0, 0), "tag teal", S(lt(2) + 1.6, lt(2) + 2.2, u) * (1 - S(lt(2) + 4.2, lt(2) + 4.6, u)));
    label("deleted → remove doc7#1…#3", V(3.4, 0.0, 0), "tag red", S(lt(2) + 4.6, lt(2) + 5.1, u) * (1 - S(lt(2) + 6.4, lt(2) + 6.8, u)));
    label("dim 3, got [1, 2] → false", V(6.2, 1.7, 0.6), "code red", S(lt(2) + 7.4, lt(2) + 8.0, u));
    fx("spawn", V(3.4, 3.2 - 0.85, 0.4), u, lt(2) + 2.0, { size: 1.0, pal: "teal" });
    fx("poof", V(3.4, 3.2 - 0.85, 0.4), u, lt(2) + 4.9, { size: 1.4 });
    keyTag("Upsert by id: re-ingest safely", S(lt(1) + 6.2, lt(1) + 7.0, u), "amber");
  } };
})();

// 3 · Pre- vs post-filter: top 5 then filter → 1 result; filter then top 5 → 5 results; list values; over-fetch
const B3 = (() => {
  const g = new THREE.Group(); const Q = V(4.0, 3.0, 0);
  const PTS = [[4.6, 3.3, 0], [3.4, 2.6, 0], [4.3, 2.2, 0], [3.5, 3.7, 0], [4.9, 2.5, 1], [2.3, 4.0, 1], [6.2, 4.3, 1], [5.8, 1.0, 1], [2.0, 1.4, 1], [6.6, 2.6, 1], [1.2, 3.0, 0], [7.2, 4.8, 0]];
  const P = PTS.map(([x, y]) => V(x, y, 0)), A = PTS.map((p) => p[2] === 1);
  const byD = P.map((p, i) => i).sort((i, j) => P[i].distanceTo(Q) - P[j].distanceTo(Q));
  const top5 = byD.slice(0, 5), pre5 = byD.filter((i) => A[i]).slice(0, 5);
  const dots = P.map((p, i) => { const s = sph(0.2, glow(A[i] ? C.teal : C.grey, 0.9)); s.position.copy(p); g.add(s); return s; });
  const hal = P.map((p) => { const r = ring(0.36, C.amber, 0.03); r.position.copy(p); g.add(r); return r; });
  const q = box(0.42, 0.42, 0.42, glow(C.amber, 1.0), 0.05); q.rotation.z = 0.78; q.position.copy(Q); g.add(q);
  return { group: g, update(u, lt) {
    RIG(u);
    pop(q, S(lt(0) + 0.6, lt(0) + 1.1, u));
    const post = S(lt(0) + 4.2, lt(0) + 5.0, u), pre = S(lt(1) + 0.4, lt(1) + 1.4, u);
    dots.forEach((d, i) => { const k = S(lt(0) + 0.4 + i * 0.08, lt(0) + 0.8 + i * 0.08, u);
      const gone = !A[i] && top5.includes(i) ? post * (1 - pre) : 0; const faded = !A[i] ? pre : 0;
      pop(d, k * (1 - gone) * (1 - 0.7 * faded) + (gone > 0 ? 0 : 0)); });
    hal.forEach((r, i) => { const a = top5.includes(i) ? S(lt(0) + 2.4, lt(0) + 3.0, u) * (1 - pre) : 0, b = pre5.includes(i) ? S(lt(1) + 2.6 + pre5.indexOf(i) * 0.3, lt(1) + 3.0 + pre5.indexOf(i) * 0.3, u) : 0;
      setOpacity(r, Math.max(a, b)); tint(r, b > 0 ? C.teal : C.amber, 0.8); });
    // panels and labels
    screenLabel("hits = search(q, k=5)\nhits = [h for h in hits\n        if h.tenant == \"acme\"]", 110, 290, "panel red", S(lt(0) + 0.8, lt(0) + 1.4, u) * (1 - S(lt(1) - 0.3, lt(1) + 0.2, u)));
    screenLabel("rows = [r for r in store\n        if matches(r.meta, filter)]\ntop5 = best(rows, q, k=5)", 110, 290, "panel teal", S(lt(1) - 0.1, lt(1) + 0.5, u) * (1 - S(lt(2) - 0.3, lt(2) + 0.2, u)));
    screenLabel("filter = { tenant: \"acme\",\n           lang: [\"en\", \"fr\"] }\n# every key must match;\n# a list matches any item", 110, 290, "panel violet", S(lt(2) - 0.1, lt(2) + 0.5, u) * (1 - S(lt(2) + 2.6, lt(2) + 3.0, u)));
    screenLabel("ANN: filter-aware search,\nor fetch 50 → filter → top 5", 110, 290, "panel amber", S(lt(2) + 3.0, lt(2) + 3.5, u));
    label("query", Q.clone().add(V(0, 0.55, 0)), "small amber", S(lt(0) + 0.8, lt(0) + 1.2, u));
    label("acme", V(7.6, 1.2, 0), "tag teal", S(lt(0) + 1.4, lt(0) + 2.0, u)); label("other tenants", V(7.6, 0.4, 0), "tag dim", S(lt(0) + 1.4, lt(0) + 2.0, u));
    label("post-filter: 1 result ✗", V(4.0, 5.6, 0), "tag red", S(lt(0) + 6.0, lt(0) + 6.6, u) * (1 - pre));
    label("pre-filter: 5 results ✓", V(4.0, 5.6, 0), "tag teal", S(lt(1) + 4.2, lt(1) + 4.8, u));
    top5.filter((i) => !A[i]).forEach((i, j) => fx("poof", P[i], u, lt(0) + 4.3 + j * 0.12, { size: 0.7 }));
    keyTag("Filter first, then rank", S(lt(1) + 4.6, lt(1) + 5.4, u), "teal");
  } };
})();

// 4 · Access control: tenant + groups from the signed-in user, in every query; losing access = a metadata change
const B4 = (() => {
  const g = new THREE.Group();
  const U = user(C.blue); U.position.set(-0.6, 0, 1.0); g.add(U);
  const F = [["Support wiki", "support"], ["Billing", "support"], ["HR", "hr"], ["Other co. docs", "beta corp"]];
  const docs = F.map(() => { const d = docCard(0xdfe7ec, 1.4, 1.7); g.add(d); return d; });
  const fx0 = (i) => 2.4 + i * 1.9;
  const gate = ring(1.0, C.teal, 0.05); gate.position.set(4.8, 4.6, 0); g.add(gate);
  const q = mkPool(g, 2, C.amber, 0.36);
  return { group: g, update(u, lt) {
    RIG(u);
    pop(U, S(lt(0) + 0.6, lt(0) + 1.2, u));
    docs.forEach((d, i) => { d.position.set(fx0(i), 0.2, 0); pop(d, S(lt(0) + 1.0 + i * 0.3, lt(0) + 1.4 + i * 0.3, u)); });
    setOpacity(gate, S(lt(1) + 0.4, lt(1) + 1.0, u));
    const lost = S(lt(2) + 2.6, lt(2) + 3.4, u);
    const allowed = (i) => (i === 0 || (i === 1 && lost < 0.5));
    const tq1 = lt(1) + 2.4, tq2 = lt(2) + 4.0;
    trip(q[0], u, tq1, 1.6, [V(-0.6, 1.8, 1.0), V(1.6, 4.6, 0.6), V(4.8, 4.6, 0)]);
    trip(q[1], u, tq2, 1.6, [V(-0.6, 1.8, 1.0), V(1.6, 4.6, 0.6), V(4.8, 4.6, 0)]);
    const shown1 = win(tq1 + 1.6, lt(2) + 0.4, u, 0.3), shown2 = S(tq2 + 1.6, tq2 + 2.0, u);
    docs.forEach((d, i) => { const k = Math.max(shown1 * (i <= 1 ? 1 : 0), shown2 * (allowed(i) ? 1 : 0));
      tint(d.children[0], colLerp(0xdfe7ec, C.teal, k).lerp(new THREE.Color(C.dim), (i >= 2 ? Math.max(shown1, shown2) : 0) * 0.7 + (i === 1 ? shown2 * 0.7 : 0)), 0.15 + k * 0.3); });
    // labels
    F.forEach(([n, grp], i) => { label(n, V(fx0(i), 2.25, 0), "small", docs[i].visible ? 1 : 0);
      label(i === 1 && lost > 0.5 ? "group: finance" : grp === "beta corp" ? "tenant: beta" : `group: ${grp}`, V(fx0(i), -0.45 - (i % 2) * 0.4, 0.5), i === 1 && lost > 0.5 ? "small amber" : "small", docs[i].visible ? 1 : 0); });
    label("“Only show acme's documents, please.”", V(-0.6, 5.6, 0), "code red", win(lt(0) + 2.0, lt(1) + 0.4, u, 0.3));
    label("✗ not a security boundary", V(-0.6, 4.8, 0), "small red", win(lt(0) + 2.6, lt(1) + 0.4, u, 0.3));
    screenLabel("filter = {\n  tenant: user.tenant,   # \"acme\"\n  groups: user.groups    # [\"support\"]\n}  # from the login, every query", 110, 290, "panel teal", S(lt(1) + 0.4, lt(1) + 1.0, u));
    label("permission filter", V(4.8, 5.85, 0), "tag teal", S(lt(1) + 0.8, lt(1) + 1.4, u));
    label("Billing → finance only", V(fx0(1), 3.4, 0), "tag amber", S(lt(2) + 3.0, lt(2) + 3.6, u));
    label("excluded · no re-embedding", V(fx0(1) + 0.6, 2.8, 0), "small amber", S(tq2 + 1.8, tq2 + 2.4, u));
    fx("spark", V(4.8, 4.6, 0), u, tq1 + 1.55, { size: 0.9 });
    keyTag("Authorise in the data layer", S(lt(1) + 3.6, lt(1) + 4.4, u), "teal");
  } };
})();

// 5 · Choosing a store: brute force to tens of thousands, ANN beyond; Postgres + extension at 200k; dedicated at scale
const B5 = (() => {
  const g = new THREE.Group();
  const LX = (n) => -6.4 + (Math.log10(n) - 3) * 2.4;   // 1,000 → −6.4 … 1,000,000,000 → 8.0
  const axis = box(14.8, 0.06, 0.06, glow(C.ink, 0.5), 0.01); axis.position.set(0.8, 1.0, 0); g.add(axis);
  const Z = [[1e3, 5e4, C.teal], [5e4, 5e6, C.blue], [5e6, 1e9, C.violet]];
  const zones = Z.map(([, , c]) => { const b = box(1, 0.5, 0.6, mat(c, { e: c, ei: 0.45, r: 0.4 }), 0.04); g.add(b); return b; });
  const pin = box(0.12, 1.6, 0.12, glow(C.amber, 0.9), 0.02); g.add(pin);
  const cmp = cell(C.amber, 0.3, 0.3, 0.3, 0.8); g.add(cmp);
  return { group: g, update(u, lt) {
    RIG(u);
    setOpacity(axis, S(lt(0) + 0.6, lt(0) + 1.2, u)); const ZT = [lt(0) + 3.4, lt(0) + 6.0, lt(2) + 0.4];
    zones.forEach((b, i) => { const [a, c] = Z[i], k = S(ZT[i], ZT[i] + 0.8, u); const w = (LX(c) - LX(a)) * k;
      b.scale.set(Math.max(0.001, w), 1, 1); b.position.set(LX(a) + w / 2, 1.6 + i * 0.0, 0); b.visible = w > 0.01; });
    pin.position.set(LX(2e5), 2.4, 0.3); pop(pin, S(lt(1) + 1.6, lt(1) + 2.2, u));
    // brute force: the query visits every vector, one after another
    const kb = (Math.max(0, u - lt(0) - 1.4) / 2.4) % 1; cmp.position.set(lerp(-6.4, LX(5e4), kb), 2.4, 0); pop(cmp, win(lt(0) + 1.4, lt(1) + 0.4, u, 0.3));
    // labels
    [1e3, 1e4, 1e5, 1e6, 1e7, 1e8, 1e9].forEach((n, i) => label(["1K", "10K", "100K", "1M", "10M", "100M", "1B"][i], V(LX(n), 0.4, 0), "small", S(lt(0) + 0.8 + i * 0.1, lt(0) + 1.2 + i * 0.1, u)));
    label("vectors", V(8.0, -0.2, 0), "small dim", S(lt(0) + 1.2, lt(0) + 1.6, u));
    label("brute force: compare all · exact", V(LX(7e3), 3.4, 0), "tag teal", S(ZT[0] + 0.4, ZT[0] + 1.0, u));
    label("approximate index (ANN)", V(LX(5e5), 3.4, 0), "tag blue", S(ZT[1] + 0.4, ZT[1] + 1.0, u));
    label("Postgres + vector extension · 200K", V(LX(2e5), 4.4, 0), "tag amber", S(lt(1) + 2.0, lt(1) + 2.6, u));
    label("dedicated vector service", V(LX(7e7), 4.4, 0), "tag violet", S(lt(2) + 0.8, lt(2) + 1.4, u));
    label("scale · filtering · operations", V(LX(7e7), 5.3, 0), "small", S(lt(2) + 2.0, lt(2) + 2.6, u));
    fx("spark", V(LX(2e5), 1.6, 0.3), u, lt(1) + 1.9, { size: 0.9 });
    keyTag("Reuse what you run, then scale", S(lt(1) + 4.0, lt(1) + 4.8, u), "amber");
  } };
})();

lessonRun({
  course: "AI engineering", n: 5, title: "Vector databases", color: C.blue,
  takeaway: "Upsert by id, filter before you rank, authorise in every query, and start simple.",
  beats: [
    { t: "Vectors with metadata", scene: FILM[5] },
    { t: "The record and upserts", scene: B2 },
    { t: "Pre- vs post-filter", scene: B3 },
    { t: "Access control", scene: B4 },
    { t: "Choosing a store", scene: B5 },
  ],
});
