// Lesson video ai-13 · Agent memory and planning. Beat 1 reuses the film's memory scene; beats 2-4 cover the
// conversation token budget (the code problem), exact facts + plans in structured state with a budget split, and
// long-term memory as per-user retrieval. Every frame is a pure function of (u, lt).
import { THREE, C, S, win, V, lerp, clamp, at, setOpacity, pop, tint, colLerp, box, mat, glassBox, dbCyl, cell, packet, label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, slab, docCard, user, trip, hop } from "../../kits/ai/kit.js";

const panel = (text, a, cls = "") => screenLabel(text, 110, 290, "panel " + cls, a);
const CAM = (u) => camKeys(u, [[0, V(3.6, 5.4, 15.5), V(3.6, 1.8, 0)]], 0.35);
const F = (lt, s) => (i, f = 0) => lt(i) + f * (s.le(i) - lt(i));      // time at fraction f through line i

// 2 · Keep the newest turns: a context column under a 20-token budget; the omitted-note costs tokens too
const B2 = (() => {
  const g = new THREE.Group(); const X = 6.6, K = 0.16;
  const TOK = { sys: 6, note: 8, m1: 7, m2: 6, m3: 5 }, COL = { sys: C.violet, note: C.amber, m1: C.blue, m2: C.blue, m3: C.blue };
  const ORDER = ["sys", "note", "m1", "m2", "m3"];
  const blk = {}; ORDER.forEach((k) => { const b = box(2.8, 1, 1.2, mat(COL[k], { e: COL[k], ei: 0.4, r: 0.4 }), 0.04); g.add(b); blk[k] = b; });
  const bud = box(3.8, 0.03, 1.8, mat(C.amber, { e: C.amber, ei: 0.8, op: 0.5 }), 0); at(bud, X, 20 * K, 0); g.add(bud);
  const NAME = { sys: 'system "Be helpful."', note: '"[2 earlier messages omitted]"', m1: 'user "one two three"', m2: 'asst "four five"', m3: 'user "six"' };
  return { group: g, update(u, lt, s) {
    CAM(u); const f = F(lt, s);
    const d1 = S(f(4, 0.05), f(4, 0.05) + 0.6, u), d2 = S(f(4, 0.42), f(4, 0.42) + 0.6, u);
    const kk = { sys: S(f(0, 0.2), f(0, 0.2) + 0.4, u), m1: S(f(0, 0.45), f(0, 0.45) + 0.4, u) * (1 - d1), m2: S(f(0, 0.6), f(0, 0.6) + 0.4, u) * (1 - d2), m3: S(f(0, 0.75), f(0, 0.75) + 0.4, u), note: d1 };
    let y = 0; const ymid = {};
    ORDER.forEach((k) => { const h = TOK[k] * K * kk[k]; const b = blk[k]; b.scale.set(1, Math.max(0.001, h - 0.04 * kk[k]), 1); b.position.set(X, y + h / 2, 0); b.visible = kk[k] > 0.01; ymid[k] = y + h / 2; y += h; });
    const pin = win(lt(1), lt(2) + 0.3, u, 0.3);
    tint(blk.sys, C.violet, 0.4 + 0.5 * pin);
    const costs = S(f(3, 0.2), f(3, 0.2) + 0.5, u);
    setOpacity(bud, S(f(3, 0.3), f(3, 0.3) + 0.5, u));
    label("budget 20", V(X + 2.7, 20 * K, 0), "small amber", S(f(3, 0.3), f(3, 0.3) + 0.5, u));
    ORDER.forEach((k) => { if (kk[k] < 0.5) return; label(costs > 0.5 ? `${k === "note" ? "note" : k === "sys" ? "system" : NAME[k].split(" ")[0]}  ${TOK[k]}` : (k === "sys" ? "system" : NAME[k].split(" ")[0]), V(X, ymid[k], 0.7), "small", 1); });
    label("system prompt: always kept", V(X - 3.6, ymid.sys, 0.4), "tag violet", pin);
    label("drop the oldest ↓", V(X + 3.4, ymid.m1 ?? 1, 0), "tag red", win(f(2, 0.15), lt(3), u, 0.3));
    label("keep the newest ↑", V(X + 3.4, ymid.m3, 0), "tag teal", win(f(2, 0.15), lt(3), u, 0.3));
    const tot = d2 > 0.5 ? "19 ≤ 20 ✓" : d1 > 0.5 ? "25 > 20 ✗" : "24 > 20 ✗";
    label(`total ${tot}`, V(X, 4.55, 0), "code " + (d2 > 0.5 ? "teal" : "red"), S(f(3, 0.8), f(3, 0.8) + 0.4, u));
    label("newest: never dropped", V(X + 3.4, ymid.m3, 0), "tag teal", S(lt(5), lt(5) + 0.5, u));
    fx("poof", V(X, 2.0, 0.5), u, f(4, 0.05) + 0.2, { size: 1.0 });
    fx("poof", V(X, 2.3, 0.5), u, f(4, 0.42) + 0.2, { size: 1.0 });
    fx("sparkle", V(X, 3.2, 0.5), u, f(4, 0.42) + 0.6, { size: 1.0, pal: "teal" });                  // the context fits
    panel("context() =\n  system prompt         (always)\n  [d earlier messages omitted]\n  newest messages, oldest first", S(f(0, 0.3), f(0, 0.3) + 0.5, u) * (1 - S(lt(3) - 0.3, lt(3), u)));
    const P = ["cost = 4 + words", 'system "Be helpful."    6', 'user "one two three"   7', 'asst "four five"       6', 'user "six"             5', "total 24 > 20 ✗",
      "drop 1: 6+8+6+5 = 25 ✗", "drop 2: 6+8+5   = 19 ✓"];
    const T = [lt(3), f(3, 0.3), f(3, 0.42), f(3, 0.55), f(3, 0.68), f(3, 0.8), f(4, 0.3), f(4, 0.7)];
    panel(P.filter((_, i) => u >= T[i]).join("\n"), S(lt(3), lt(3) + 0.4, u));
    keyTag("Smallest drop that fits", S(f(4, 0.8), f(4, 0.8) + 0.8, u), "teal");
  } };
})();

// 3 · Exact facts in state: a lossy summary vs task state in every prompt; the plan as state; the budget split
const B3 = (() => {
  const g = new THREE.Group();
  const turns = [0, 1, 2].map((i) => { const b = slab(C.blue, 3.0, 0.45, 1.0); at(b, 3.4, 0.4 + i * 0.6, 0); g.add(b); return b; });
  const sum = slab(C.violet, 3.0, 0.5, 1.0); at(sum, 3.4, 0.4, 0); g.add(sum);
  const st = glassBox(3.4, 2.2, 1.2, C.teal, 0.1); at(st, 10.2, 1.4, 0); g.add(st);
  const pr = glassBox(2.0, 2.6, 1.2, C.glass, 0.08); at(pr, 6.9, 1.4, 0); g.add(pr);
  const sp = [0, 1].map(() => { const p = packet(C.teal, 0.4); g.add(p); return p; });
  const steps = [0, 1, 2, 3].map((i) => { const c = cell(C.dim, 1.8, 0.6, 1.0, 0.4); at(c, 3.6 + i * 2.3, 1.0, 0); g.add(c); return c; });
  const SEG = [["system", 500, C.violet], ["state", 300, C.teal], ["memories", 1200, C.blue], ["recent turns", 4000, C.glass], ["answer (reserved)", 2000, C.amber]];
  const segs = SEG.map(([, , c]) => { const b = box(1, 0.8, 1.0, mat(c, { e: c, ei: 0.45, r: 0.4 }), 0.03); g.add(b); return b; });
  return { group: g, update(u, lt, s) {
    CAM(u); const f = F(lt, s);
    // A · summary vs state (lines 0-2)
    const A = S(0.3, 0.8, u) * (1 - S(lt(3) - 0.5, lt(3) - 0.1, u));
    const sq = S(f(0, 0.5), f(0, 0.5) + 0.8, u);
    turns.forEach((b, i) => { pop(b, A * (1 - sq)); b.position.y = lerp(0.4 + i * 0.6, 0.4, sq); });
    pop(sum, A * S(f(0, 0.5) + 0.5, f(0, 0.5) + 0.9, u));
    pop(st, A * S(f(2, 0.05), f(2, 0.05) + 0.5, u)); pop(pr, A * S(f(2, 0.6), f(2, 0.6) + 0.4, u));
    sp.forEach((p, i) => { trip(p, u, f(2, 0.7) + i * 1.2, 1.0, [V(8.5, 1.4, 0), V(7.4, 1.4, 0)]); if (A < 0.3) p.visible = false; });
    label("old turns", V(3.4, 2.2, 0), "small", A * (1 - sq));
    label("summary", V(3.4, -0.35, 0.6), "small violet", A * sq);
    label("“customer wants a refund”", V(3.4, 1.35, 0), "code", A * S(f(1, 0.1), f(1, 0.1) + 0.5, u));
    label("which order?", V(2.6, 2.3, 0), "tag red", A * S(f(1, 0.55), f(1, 0.55) + 0.4, u));
    label("how much?", V(4.6, 2.95, 0), "tag red", A * S(f(1, 0.8), f(1, 0.8) + 0.4, u));
    label('task state\n{ "order_id": 1042,\n  "refund_eur": 45,\n  "status": "approved" }', V(10.2, 1.4, 0.7), "panel teal", A * S(f(2, 0.1), f(2, 0.1) + 0.5, u));
    label("every prompt", V(6.9, 3.2, 0), "tag teal", A * S(f(2, 0.7), f(2, 0.7) + 0.5, u));
    fx("poof", V(3.4, 1.0, 0.4), u, f(0, 0.5) + 0.3, { size: 1.1 });                                  // old turns squeezed: detail lost
    // B · the plan is state (line 3)
    const B = S(lt(3) - 0.2, lt(3) + 0.3, u) * (1 - S(lt(4) - 0.5, lt(4) - 0.1, u));
    const tS = [f(3, 0.25), f(3, 0.4), f(3, 0.6), f(3, 0.85)];
    steps.forEach((c, i) => { pop(c, B * S(lt(3) + i * 0.15, lt(3) + i * 0.15 + 0.4, u) * (i === 3 ? S(tS[3], tS[3] + 0.4, u) : 1));
      tint(c, i < 2 ? colLerp(C.dim, C.teal, S(tS[i], tS[i] + 0.3, u)) : i === 2 ? colLerp(C.dim, C.red, S(tS[2], tS[2] + 0.3, u)) : C.amber, 0.45); });
    ["fetch order", "check policy", "refund to card", "store credit"].forEach((t, i) => label(t, V(3.6 + i * 2.3, -0.1, 0.6), "small", B * (i === 3 ? S(tS[3], tS[3] + 0.4, u) : S(lt(3), lt(3) + 0.5, u))));
    label("card expired → re-plan", V(8.2, 2.5, 0), "tag red", B * S(tS[2] + 0.2, tS[2] + 0.6, u));
    fx("boom", V(8.2, 1.0, 0.3), u, tS[2], { size: 0.8, pal: "fire" });
    panel("plan (state kept by your code)\n1 fetch order 1042     ✓\n2 check refund policy  ✓\n3 refund €45 to card   ✗ expired\n→ re-plan\n3 offer store credit   …".split("\n").filter((_, i) => i < 1 + (u > tS[0]) + (u > tS[1]) + (u > tS[2]) + 2 * (u > tS[3])).join("\n"), B);
    // C · budget split (line 4): 8,000 tokens, 2,000 reserved for the answer
    const Cc = S(lt(4) - 0.2, lt(4) + 0.3, u);
    let x = -0.6; const W = 10 / 8000;
    SEG.forEach(([n, t], i) => { const w = t * W, k = S(f(4, 0.1) + i * 0.25, f(4, 0.1) + i * 0.25 + 0.4, u) * Cc; const b = segs[i];
      b.scale.set(Math.max(0.001, w - 0.05), 1, 1); b.position.set(x + w / 2, 1.2, 0); pop(b, k); b.scale.x = Math.max(0.001, (w - 0.05) * k);
      const ly = i === 1 ? -0.1 : i === 0 ? 2.25 : 1.2;
      label(`${n} ${t.toLocaleString("en-US")}`, V(x + w / 2, ly, i < 2 ? 0 : 0.6), i < 2 ? "small" : "code", k); x += w; });
    label("= 8,000 tokens", V(4.4, 3.3, 0), "tag teal", S(f(4, 0.8), f(4, 0.8) + 0.5, u) * Cc);
    keyTag("Exact facts live in state", S(f(2, 0.8), f(2, 0.8) + 0.8, u), "teal");
  } };
})();

// 4 · Long-term memory: per-user notes with embeddings + metadata, top-3 retrieval, inspect and delete
const B4 = (() => {
  const g = new THREE.Group();
  const A = user(C.blue); at(A, 2.6, 0, 0.6); g.add(A);
  const DA = dbCyl(C.blue, 0.9, 1.6); at(DA, 6.4, 0, 0); g.add(DA);
  const wall = box(0.06, 3.0, 3.2, mat(C.glass, { op: 0.25 }), 0); at(wall, 8.6, 1.5, 0); g.add(wall);
  const B = user(C.green); at(B, 10.8, 0, 0.6); g.add(B);
  const DB = dbCyl(C.green, 0.7, 1.2); at(DB, 10.8, 0, -1.8); g.add(DB);
  const notes = [0, 1, 2].map(() => { const c = docCard(0xdfe7ec, 0.7, 0.85); g.add(c); return c; });
  const q = packet(C.amber, 0.4); g.add(q);
  const hits = [0, 1, 2].map(() => { const c = docCard(0xdfe7ec, 0.55, 0.65); g.add(c); return c; });
  const NOTE = ["prefers short answers", "weak topic: SQL joins", "goal: interview in May"];
  return { group: g, update(u, lt, s) {
    CAM(u); const f = F(lt, s);
    pop(A, S(0.3, 0.9, u)); pop(DA, S(0.5, 1.1, u)); pop(B, S(f(4, 0.1), f(4, 0.1) + 0.5, u)); pop(DB, S(f(4, 0.1), f(4, 0.1) + 0.5, u)); setOpacity(wall, S(f(4, 0.15), f(4, 0.15) + 0.5, u));
    const del = S(f(4, 0.72), f(4, 0.72) + 0.4, u);
    notes.forEach((c, i) => { const t = f(1, 0.1) + i * 0.6; const k = S(t, t + 1.0, u);
      c.position.copy(hop(V(2.6, 2.2, 0.6), V(6.4, 1.7, 0), k, 1.2)); pop(c, S(t - 0.2, t, u) * (1 - S(t + 0.9, t + 1.1, u))); });
    trip(q, u, f(2, 0.1), 1.2, [V(2.6, 1.8, 0.6), V(4.5, 2.4, 0), V(6.4, 1.8, 0)]);
    hits.forEach((c, i) => { const t = f(2, 0.5) + i * 0.25; const k = S(t, t + 0.9, u);
      c.position.copy(hop(V(6.4, 1.6, 0), V(3.0 + i * 0.75, 3.3, 0), k, 0.8)); pop(c, S(t, t + 0.2, u) * (1 - S(lt(3) - 0.4, lt(3), u))); });
    label("Ada", V(2.6, -0.35, 1.0), "small blue", S(0.6, 1.2, u));
    label("Ada's notes", V(6.4, -0.35, 0.8), "small blue", S(0.8, 1.4, u));
    label("note + embedding + {user: ada, date: 2026-03}", V(5.0, 3.9, 0), "code", win(f(1, 0.2), lt(2), u, 0.3));
    label("“help me plan this week”", V(3.2, 2.9, 0.6), "code amber", win(f(2, 0.05), f(2, 0.5), u, 0.3));
    label("top 3 relevant notes → prompt", V(3.8, 4.1, 0), "tag teal", S(f(2, 0.75), f(2, 0.75) + 0.5, u) * (1 - S(lt(3) - 0.4, lt(3), u)));
    label("nightly fine-tune on chats ✗", V(4.4, 4.0, 0), "tag red", win(f(3, 0.05), lt(4), u, 0.3));
    label("every message in every prompt ✗", V(4.4, 3.3, 0), "tag red", win(f(3, 0.5), lt(4), u, 0.3));
    label("Ben", V(10.8, -0.35, 1.0), "small ok", S(f(4, 0.1), f(4, 0.1) + 0.5, u));
    label("scoped per user", V(8.6, 3.4, 0), "tag violet", S(f(4, 0.2), f(4, 0.2) + 0.5, u));
    fx("spawn", V(6.4, 1.8, 0.3), u, f(1, 0.1) + 1.0, { size: 0.8, pal: "teal" });                      // a memory is stored
    fx("poof", V(6.4, 1.6, 0.5), u, f(4, 0.72), { size: 1.0 });                                        // the user deletes a memory
    const L = ["memories · user: ada", "• prefers short answers", "• weak topic: SQL joins", del > 0.5 ? "" : "• goal: interview in May", "", "[ view ]   [ delete ]"].filter((x, i) => !(i === 3 && del > 0.5));
    panel(L.join("\n"), S(f(4, 0.4), f(4, 0.4) + 0.5, u));
    keyTag("Visible, deletable, per user", S(f(4, 0.85), f(4, 0.85) + 0.8, u), "violet");
  } };
})();

lessonRun({
  course: "AI engineering", n: 13, title: "Agent memory and planning", color: C.teal,
  takeaway: "Pin the system prompt, keep facts in state, and retrieve long-term notes per user.",
  beats: [
    { t: "Kinds of memory", scene: FILM[13] },
    { t: "Keep the newest turns", scene: B2 },
    { t: "Exact facts in state", scene: B3 },
    { t: "Long-term memory", scene: B4 },
  ],
});
