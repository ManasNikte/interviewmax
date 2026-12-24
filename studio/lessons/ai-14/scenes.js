// Lesson video ai-14 · MCP servers. Beat 1 reuses the film's MCP scene; beats 2-4 cover host/client/server and who
// controls each primitive, the JSON-RPC lifecycle (initialize, notification, tools/list, tools/call), and the error
// rules + trust (the code problem). Every frame is a pure function of (u, lt).
import { THREE, C, S, win, V, lerp, clamp, at, setOpacity, pop, tint, colLerp, rod, glassBox, cell, server, packet, tube, label, screenLabel, keyTag, camKeys, fx } from "../../common/lib.js";
import { lessonRun } from "../../common/lesson.js";
import { SC as FILM, model, pulse, mid, user, trip } from "../../kits/ai/kit.js";

const panel = (text, a, cls = "") => screenLabel(text, 110, 290, "panel " + cls, a);
const CAM = (u, x = 3.6) => camKeys(u, [[0, V(x, 5.4, 15.5), V(x, 1.8, 0)]], 0.35);
const F = (lt, s) => (i, f = 0) => lt(i) + f * (s.le(i) - lt(i));      // time at fraction f through line i

// 2 · Host, client, server: one client per server; tools ← model, resources ← app, prompts ← user
const B2 = (() => {
  const g = new THREE.Group();
  const host = glassBox(6.4, 3.4, 4.6, C.blue, 0.05); at(host, 3.4, 1.7, 0); g.add(host);
  const M = model(C.violet, 0.6); at(M, 1.6, 0, -0.6); g.add(M);
  const CY = [2.3, 0.8], SX = [9.0, 11.0], SZ = [-1.0, 1.0];
  const cl = CY.map((y) => { const c = cell(C.blue, 1.4, 0.8, 0.9, 0.4); at(c, 5.4, y, 0); g.add(c); return c; });
  const sv = SX.map((x, i) => { const s = server(i ? C.amber : C.teal, 1.0, 1.7, 1.0); at(s, x, 0, SZ[i]); g.add(s); return s; });
  const links = [0, 1].map((i) => { const r = rod(C.violet, 0.03, 0.7); r.userData.set(V(6.1, CY[i], 0), V(SX[i] - 0.5, 1.2, SZ[i])); g.add(r); return r; });
  const U = user(C.green); at(U, -1.4, 0, 1.6); g.add(U);
  const pT = packet(C.amber, 0.42), pR = packet(C.blue, 0.42), pP = packet(C.violet, 0.42); g.add(pT, pR, pP);
  return { group: g, update(u, lt, s) {
    CAM(u, 4.2); const f = F(lt, s);
    setOpacity(host, S(f(0, 0.25), f(0, 0.25) + 0.6, u)); pop(M, S(f(0, 0.4), f(0, 0.4) + 0.5, u)); pulse(M, u);
    cl.forEach((c, i) => pop(c, S(f(1, 0.1) + i * 0.4, f(1, 0.1) + i * 0.4 + 0.4, u)));
    sv.forEach((sv_, i) => pop(sv_, S(f(1, 0.4) + i * 0.4, f(1, 0.4) + i * 0.4 + 0.4, u)));
    links.forEach((r, i) => setOpacity(r, S(f(1, 0.6) + i * 0.3, f(1, 0.6) + i * 0.3 + 0.4, u)));
    pop(U, S(lt(4) - 0.3, lt(4) + 0.2, u));
    trip(pT, u, f(2, 0.15), 1.8, [V(11.0, 1.2, 1.0), V(5.4, 0.8, 0), mid(M)], true); if (u > lt(3) + 0.3) pT.visible = false;
    trip(pR, u, f(3, 0.15), 1.6, [V(9.0, 1.2, -1.0), V(5.4, 2.3, 0), V(3.4, 2.6, -0.4)], true); if (u > lt(4) + 0.3) pR.visible = false;
    trip(pP, u, f(4, 0.15), 2.0, [V(9.0, 1.2, -1.0), V(5.4, 2.3, 0), V(1.0, 1.6, 1.2), V(-1.4, 1.8, 1.6)], true);
    label("host: code editor", V(3.4, 3.75, 0), "tag blue", S(f(0, 0.3), f(0, 0.3) + 0.5, u));
    label("client 1", V(4.0, 2.3, 0), "small blue", S(f(1, 0.1), f(1, 0.1) + 0.4, u));
    label("client 2", V(4.0, 0.8, 0), "small blue", S(f(1, 0.5), f(1, 0.5) + 0.4, u));
    label("notes server", V(9.0, 2.3, -1.0), "small teal", S(f(1, 0.4), f(1, 0.4) + 0.4, u));
    label("tracker server", V(11.0, -0.45, 1.6), "small amber", S(f(1, 0.8), f(1, 0.8) + 0.4, u));
    label("one client per server", V(8.2, 3.3, 0), "tag violet", S(f(1, 0.85), f(1, 0.85) + 0.5, u));
    label("model", V(1.6, -0.4, 0), "small violet", S(f(0, 0.5), f(0, 0.5) + 0.5, u));
    label("tool · create_ticket · model calls it", V(4.4, 4.5, 0), "code amber", win(f(2, 0.1), lt(3), u, 0.3));
    label("resource · notes://plan.md · app reads it", V(4.4, 4.5, 0), "code blue", win(f(3, 0.1), lt(4), u, 0.3));
    label("prompt · “summarise this file” · user picks it", V(4.4, 4.5, 0), "code violet", S(f(4, 0.1), f(4, 0.1) + 0.4, u));
    label("user", V(-1.4, -0.4, 1.6), "small ok", S(lt(4), lt(4) + 0.5, u));
    keyTag("Tools: model · resources: app", S(f(3, 0.6), f(3, 0.6) + 0.8, u), "violet");
  } };
})();

// 3 · The messages: JSON-RPC 2.0 lifecycle between a client and a server
const B3 = (() => {
  const g = new THREE.Group();
  const CL = cell(C.blue, 1.4, 1.0, 1.0, 0.4); at(CL, 4.0, 1.2, 0); g.add(CL);
  const SV = server(C.teal, 1.2, 2.0, 1.2); at(SV, 10.2, 0, 0); g.add(SV);
  const pipe = tube([V(4.8, 1.2, 0), V(9.5, 1.2, 0)], 0.07, C.violet, { op: 0.5 }); g.add(pipe);
  const N = 4; const req = Array.from({ length: N }, () => packet(C.amber, 0.42)), res = Array.from({ length: N }, () => packet(C.teal, 0.42));
  [...req, ...res].forEach((p) => g.add(p));
  const A = V(4.8, 1.5, 0), B = V(9.5, 1.5, 0);
  const MSG = [
    '→ { "jsonrpc": "2.0", "id": 1,\n    "method": "initialize",\n    "params": { "protocolVersion":\n                "2025-06-18" } }\n← { "jsonrpc": "2.0", "id": 1,\n    "result": { "protocolVersion": …,\n      "capabilities": { "tools": {} } } }',
    '→ { "jsonrpc": "2.0",\n    "method": "notifications/initialized" }\n\n   no "id"  →  no response',
    '→ { "jsonrpc": "2.0", "id": 2,\n    "method": "tools/list" }\n← { "id": 2, "result": { "tools": [\n    { "name": "add",\n      "description": "Add two numbers",\n      "inputSchema": { … } }, … ] } }',
    '→ { "jsonrpc": "2.0", "id": 3,\n    "method": "tools/call",\n    "params": { "name": "add",\n      "arguments": { "a": 2, "b": 3 } } }\n← { "id": 3, "result": {\n    "content": [{ "type": "text",\n                  "text": "5" }],\n    "isError": false } }',
  ];
  const METH = ["initialize", "notifications/initialized", "tools/list", "tools/call · add"];
  return { group: g, update(u, lt, s) {
    CAM(u); const f = F(lt, s);
    pop(CL, S(0.3, 0.8, u)); pop(SV, S(0.5, 1.0, u)); setOpacity(pipe, S(0.6, 1.2, u));
    const tq = [f(1, 0.1), f(2, 0.15), f(3, 0.05), f(4, 0.05)];
    req.forEach((p, i) => trip(p, u, tq[i], 1.1, [A, B]));
    res.forEach((p, i) => { if (i === 1) { p.visible = false; return; } trip(p, u, tq[i] + 1.4, 1.1, [B, A]); });
    const cur = tq.reduce((c, t, i) => (u >= t - 0.3 ? i : c), -1);
    const nx = (i) => (i < 3 ? tq[i + 1] - 0.4 : 1e9);
    MSG.forEach((m, i) => panel(m, win(tq[i] - 0.3, Math.min(nx(i), lt(5) + 0.2), u, 0.3) * (i === 3 ? 1 - S(lt(5) - 0.2, lt(5) + 0.2, u) : 1)));
    if (cur >= 0) label(METH[cur], V(7.15, 2.3, 0), "code amber", win(tq[cur] - 0.3, Math.min(nx(cur), lt(5)), u, 0.3));
    label("client", V(4.0, 0.25, 0.6), "small blue", S(0.6, 1.2, u)); label("server", V(10.2, -0.35, 0.7), "small teal", S(0.8, 1.4, u));
    label("JSON-RPC 2.0: method · params · id", V(7.2, 3.6, 0), "tag violet", win(f(0, 0.2), tq[0], u, 0.3));
    label("protocol version + capabilities agreed", V(7.2, 3.3, 0), "small teal", win(tq[0] + 2.5, tq[1] - 0.3, u, 0.3));
    label("no id → no response", V(9.6, 3.3, 0), "tag amber", win(f(2, 0.6), tq[2] - 0.3, u, 0.3));
    label("names · descriptions · input schemas", V(7.2, 3.3, 0), "small teal", win(tq[2] + 2.5, tq[3] - 0.3, u, 0.3));
    label('"5" · isError: false', V(7.2, 3.3, 0), "code teal", win(tq[3] + 2.5, lt(5) + 0.2, u, 0.3));
    const tr = S(f(5, 0.45), f(5, 0.45) + 0.4, u);
    label(tr > 0.5 ? "HTTP · remote server" : "stdio · host launches a local process", V(7.15, 0.2, 0.6), "tag " + (tr > 0.5 ? "amber" : "teal"), S(lt(5), lt(5) + 0.5, u));
    panel('same JSON-RPC messages\nover either transport', S(lt(5), lt(5) + 0.5, u), "teal");
    fx("spark", B, u, tq[3] + 1.1, { size: 0.8 });                                                    // the tools/call lands
    keyTag("Initialize → list → call", S(f(4, 0.7), f(4, 0.7) + 0.8, u), "teal");
  } };
})();

// 4 · Errors and trust: protocol errors vs isError results; id may be 0; least privilege for the server
const B4 = (() => {
  const g = new THREE.Group();
  const SV = server(C.teal, 1.2, 2.0, 1.2); at(SV, 8.6, 0, 0); g.add(SV);
  const box_ = glassBox(3.4, 3.0, 3.0, C.teal, 0.05); at(box_, 8.6, 1.5, 0); g.add(box_);
  const N = 4; const rq = Array.from({ length: N + 1 }, () => packet(C.amber, 0.4)), rs = Array.from({ length: N }, () => packet(C.red, 0.4));
  [...rq, ...rs].forEach((p) => g.add(p));
  const A = V(3.2, 1.3, 0), B = V(7.6, 1.3, 0);
  const IN = ['{ "jsonrpc": "1.0", … }', '"method": "tools/delete"', 'tools/call "ad"', 'tools/call add {a: "2"}'];
  const OUT = ["error -32600 Invalid Request", "error -32601 Method not found", "error -32602 Unknown tool: ad", "result · isError: true\n“Invalid arguments”"];
  return { group: g, update(u, lt, s) {
    CAM(u); const f = F(lt, s);
    pop(SV, S(0.3, 0.8, u));
    const tq = [f(1, 0.15), f(1, 0.4), f(1, 0.65), f(2, 0.1)];
    rq.forEach((p, i) => { if (i < N) trip(p, u, tq[i], 0.8, [A, B]); });
    rs.forEach((p, i) => { trip(p, u, tq[i] + 0.9, 0.8, [B, A.clone().add(V(0, 0.8, 0))]); tint(p, i === 3 ? C.amber : C.red, 1.1); });
    const cur = tq.reduce((c, t, i) => (u >= t - 0.2 ? i : c), -1);
    const until = (i) => (i < 3 ? tq[i + 1] - 0.2 : lt(3));
    if (cur >= 0) { label(IN[cur], V(5.4, 2.4, 0), "code amber", win(tq[cur] - 0.2, until(cur), u, 0.2));
      label(OUT[cur], V(5.4, -0.3, 0.6), "panel " + (cur === 3 ? "amber" : "red"), win(tq[cur] + 1.2, until(cur), u, 0.2)); }
    const T = ["protocol errors (JSON-RPC error)", "  bad envelope    → -32600", "  unknown method  → -32601", "  unknown tool    → -32602", "tool failure (a result)", "  bad arguments   → isError: true", "notification      → no response"];
    const TT = [f(1, 0), tq[0] + 1.2, tq[1] + 1.2, tq[2] + 1.2, tq[3], tq[3] + 1.2, lt(3)];
    panel(T.filter((_, i) => u >= TT[i]).join("\n") || " ", S(lt(1) - 0.2, lt(1) + 0.3, u) * (1 - S(lt(4) - 0.4, lt(4), u)));
    label("two kinds of errors", V(6.4, 4.2, 0), "tag amber", win(f(0, 0.1), lt(1) + 1, u, 0.3));
    // id may be 0
    label('{ "id": 0, … }', V(5.4, 3.3, 0), "code", win(f(3, 0.05), lt(4), u, 0.3));
    label("if (req.id) ✗   skips id 0", V(5.4, 2.4, 0), "code red", win(f(3, 0.35), lt(4), u, 0.3));
    label('"id" in req ✓', V(5.4, 1.5, 0), "code teal", win(f(3, 0.6), lt(4), u, 0.3));
    // trust: least privilege
    setOpacity(box_, S(lt(4), lt(4) + 0.5, u));
    const tb = f(4, 0.3); trip(rq[N], u, tb, 0.9, [A, B]);
    label('read_note "../../.ssh/id_rsa"', V(5.0, 2.4, 0), "code red", win(tb - 0.3, tb + 2.4, u, 0.3));
    label("notes server: ~/notes only · read-only", V(8.6, 3.5, 0), "tag teal", S(lt(4) + 0.2, lt(4) + 0.8, u));
    label("validate inputs · auth for remote (HTTP)", V(7.6, -0.5, 0.8), "small", S(f(4, 0.7), f(4, 0.7) + 0.5, u));
    panel("least privilege\n  only the folder it needs\n  read-only unless writing is the job\nvalidate every input\nauth on remote servers", S(f(4, 0.25), f(4, 0.25) + 0.5, u), "teal");
    fx("boom", B, u, tb + 0.9, { size: 0.9, pal: "fire" });                                            // the path-escape is rejected
    keyTag("Tool failures are results", S(f(2, 0.7), f(2, 0.7) + 0.8, u), "amber");
  } };
})();

lessonRun({
  course: "AI engineering", n: 14, title: "MCP servers", color: C.violet,
  takeaway: "Host, client, server; initialize, list, call; failures as results; least privilege.",
  beats: [
    { t: "What MCP is", scene: FILM[14] },
    { t: "Host, client, server", scene: B2 },
    { t: "The messages", scene: B3 },
    { t: "Errors and trust", scene: B4 },
  ],
});
