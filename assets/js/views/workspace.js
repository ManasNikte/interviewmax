// The LeetCode-style workspace: problem on the left; editor, Run / Submit and a test-case console on the right.
// Both splits (left/right, editor/console) can be dragged and are remembered.
import { esc, md, toast, modal, icon, splitter, modKey } from "../ui.js";
import { state, P, recordRun, save } from "../store.js";
import { run, warm } from "../runner/runner.js";
import { describeInput, show } from "../runner/harness.js";

const CM = "https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.16/";
let cmLoad = null;
function loadScript(src) { return new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }
function codemirror() {
  cmLoad ||= (async () => {
    await loadScript(CM + "codemirror.min.js");
    await Promise.all(["mode/javascript/javascript.min.js", "mode/python/python.min.js", "mode/sql/sql.min.js",
      "addon/edit/matchbrackets.min.js", "addon/edit/closebrackets.min.js", "addon/comment/comment.min.js"].map((f) => loadScript(CM + f)));
    return window.CodeMirror;
  })();
  return cmLoad;
}
const LANGS = { javascript: "JavaScript", python: "Python 3", sql: "SQL (SQLite)" };
const SHORT = { javascript: "JavaScript", python: "Python", sql: "SQLite" };
const MODE = { javascript: "javascript", python: "python", sql: "text/x-sqlite" };
const langsOf = (p) => (p.kind === "sql" ? ["sql"] : ["javascript", "python"]);
const VCLASS = { Accepted: "ok", "Wrong Answer": "bad", "Runtime Error": "bad", "Compile Error": "bad", "Time Limit Exceeded": "warn", "Runner unavailable": "warn", Cancelled: "warn" };

export function workspace(p, { embedded = false, onSolved } = {}) {
  const st = P(p.id);
  const langs = langsOf(p);
  let lang = langs.includes(st.lang) ? st.lang : langs.includes(state().profile.lang) ? state().profile.lang : langs[0];
  const samples = p.tests.map((t, i) => [t, i]).filter(([t]) => t.sample);
  const html = `
  <div class="ws${embedded ? " embedded" : ""}">
    <div class="ws-mtabs" role="tablist" aria-label="Problem or code"><button type="button" class="on" data-mt="problem" aria-selected="true">${icon("list", "ic sm")} Problem</button><button type="button" data-mt="code" aria-selected="false">${icon("code", "ic sm")} Code</button></div>
    <section class="ws-left" aria-label="Problem">
      <div class="ws-tabs" role="tablist" aria-label="Problem panes">
        <button type="button" role="tab" aria-selected="true" class="on" data-tab="desc">${icon("list", "ic sm")} Description</button>
        <button type="button" role="tab" aria-selected="false" data-tab="hints">${icon("bulb", "ic sm")} Hints${(p.hints || []).length ? ` <span class="tcount">${p.hints.length}</span>` : ""}</button>
        <button type="button" role="tab" aria-selected="false" data-tab="sol">${icon("lock", "ic sm")} Solution</button>
        <button type="button" role="tab" aria-selected="false" data-tab="subs">${icon("clock", "ic sm")} Submissions</button>
      </div>
      <div class="ws-panes"><div data-pane="desc" role="tabpanel"></div><div data-pane="hints" role="tabpanel" hidden></div><div data-pane="sol" role="tabpanel" hidden></div><div data-pane="subs" role="tabpanel" hidden></div></div>
    </section>
    <div class="ws-split" aria-label="Resize the problem and editor panes" title="Drag to resize (double-click to reset)"></div>
    <section class="ws-right" aria-label="Code">
      <div class="ed-bar">
        <div class="lang-sw" role="group" aria-label="Language">${langs.map((l) => `<button type="button" data-lang="${l}" aria-pressed="${l === lang}" class="${l === lang ? "on" : ""}">${SHORT[l]}</button>`).join("")}</div>
        <button type="button" class="btn ghost small icon-only" data-act="reset" title="Restore the starter code" aria-label="Restore the starter code">${icon("reset", "ic sm")}</button>
        <span class="spacer"></span>
        <span class="ed-status" data-status></span>
        <button type="button" class="btn small run" data-act="run" title="Run the sample tests (${modKey} ')">${icon("play", "ic sm")} Run</button>
        <button type="button" class="btn small submit" data-act="submit" title="Run every test (${modKey} Enter)">${icon("upload", "ic sm")} Submit</button>
      </div>
      <div class="ed-wrap"><textarea class="fallback" spellcheck="false" aria-label="Code editor"></textarea></div>
      <div class="ws-hsplit" aria-label="Resize the editor and the test console" title="Drag to resize"></div>
      <div class="console">
        <div class="con-tabs" role="tablist" aria-label="Test console">
          <button type="button" role="tab" class="on" aria-selected="true" data-ctab="cases">${icon("terminal", "ic sm")} Test cases</button>
          <button type="button" role="tab" aria-selected="false" data-ctab="result">${icon("check", "ic sm")} Result <span class="rdot" hidden></span></button>
          <span class="spacer"></span><span class="con-hint"><kbd>${modKey}</kbd><kbd>'</kbd> run <kbd>${modKey}</kbd><kbd>↵</kbd> submit</span>
        </div>
        <div class="con-body" data-cpane="cases"></div>
        <div class="con-body results" data-cpane="result" aria-live="polite" hidden><div class="con-empty">${icon("terminal")}<div><b>No results yet</b><span><b>Run</b> checks the ${samples.length} sample case${samples.length === 1 ? "" : "s"}; <b>Submit</b> runs all ${p.tests.length} tests, hidden ones included.</span></div></div></div>
      </div>
    </section>
  </div>`;

  function mount(root) {
    const left = root.querySelector(".ws-left"), resultsEl = root.querySelector('[data-cpane="result"]'), casesEl = root.querySelector('[data-cpane="cases"]'), status = root.querySelector("[data-status]");
    const ta = root.querySelector("textarea.fallback");
    splitter(root.querySelector(".ws-split"), root, { axis: "x", key: "lap.split", min: 25, max: 70, def: 42 });
    splitter(root.querySelector(".ws-hsplit"), root.querySelector(".ws-right"), { axis: "y", key: "lap.vsplit", min: 25, max: 85, def: 62 });
    let cm = null;
    const getCode = () => (cm ? cm.getValue() : ta.value);
    const setCode = (v) => (cm ? cm.setValue(v) : (ta.value = v));
    const codeFor = (l) => st.code?.[l] ?? p.starter[l] ?? "";
    let saveT;
    const persist = () => { clearTimeout(saveT); saveT = setTimeout(() => { st.code = { ...st.code, [lang]: getCode() }; save(); }, 400); };
    setCode(codeFor(lang));
    ta.addEventListener("input", persist);
    ta.addEventListener("keydown", (e) => { if (e.key === "Tab") { e.preventDefault(); const s = ta.selectionStart; ta.setRangeText("    ", s, ta.selectionEnd, "end"); persist(); } });
    codemirror().then((CodeMirror) => {
      if (!root.isConnected) return;
      const value = ta.value;
      cm = CodeMirror((el) => ta.replaceWith(el), {
        value, mode: MODE[lang], lineNumbers: true, indentUnit: lang === "python" ? 4 : 2, tabSize: 4, matchBrackets: true, autoCloseBrackets: true,
        extraKeys: { Tab: (c) => (c.somethingSelected() ? c.indentSelection("add") : c.replaceSelection(c.getOption("indentWithTabs") ? "\t" : " ".repeat(c.getOption("indentUnit")))),
          "Ctrl-/": "toggleComment", "Cmd-/": "toggleComment" },
      });
      cm.getWrapperElement().style.fontSize = (state().profile.fontSize || 14) + "px";
      cm.on("change", persist);
      setTimeout(() => cm.refresh(), 30);
    }).catch(() => { status.textContent = "Plain editor (highlighting could not load)."; });
    const onResize = () => cm?.refresh();
    window.addEventListener("resize", onResize);
    warm(lang);

    // ---------- left panes ----------
    const pane = (k) => left.querySelector(`[data-pane="${k}"]`);
    const diff = `<span class="badge ${p.difficulty.toLowerCase()}">${esc(p.difficulty)}</span>`;
    const drawDesc = () => {
      pane("desc").innerHTML = `
      <h2 class="ws-title">${esc(p.title)}</h2>
      <div class="row ws-badges">${diff}${st.solvedAt ? `<span class="badge done">${icon("check", "ic xs")} Solved</span>` : st.attempts ? `<span class="badge tried">Attempted</span>` : ""}<span class="badge">${p.kind === "sql" ? "SQL" : "JavaScript or Python"}</span><span class="badge">${p.tests.length} tests</span></div>
      <div class="statement">${md(p.statement)}</div>
      ${(p.examples || []).map((x, i) => `<h3>Example ${i + 1}</h3><div class="example"><b>Input:</b> ${esc(x.input)}\n<b>Output:</b> ${esc(x.output)}${x.explain ? `\n<b>Why:</b> ${esc(x.explain)}` : ""}</div>`).join("")}
      ${p.kind === "sql" ? `<h3>Tables</h3><pre class="example">${esc(p.setup.split(/;\s*/).filter((s) => /^\s*create/i.test(s)).join(";\n\n") + ";")}</pre>` : ""}
      ${(p.constraints || []).length ? `<h3>Constraints</h3><ul class="constraints">${p.constraints.map((c) => `<li><code>${esc(c)}</code></li>`).join("")}</ul>` : ""}`;
    };
    drawDesc();
    pane("hints").innerHTML = (p.hints || []).length ? p.hints.map((h, i) => `<details class="hint"><summary>${icon("bulb", "ic sm")} Hint ${i + 1}<span class="spacer"></span>${icon("chevR", "ic sm chev")}</summary><div class="md">${md(h)}</div></details>`).join("") : '<p class="muted">No hints for this one.</p>';
    const drawSol = () => {
      const unlocked = st.solvedAt || (st.attempts || 0) >= 3 || st.revealed;
      pane("sol").innerHTML = unlocked
        ? `<p class="sub">A reference solution. Compare it with yours: is the complexity the same? Are there edge cases you handled differently?</p>${langs.map((l) => `<h3>${LANGS[l]}</h3><pre class="example code">${esc(p.solution[l])}</pre>`).join("")}`
        : `<div class="empty-state small"><div class="es-icon">${icon("lock")}</div><h3>Solution locked</h3><p>It unlocks after you solve the problem or after 3 submissions (${st.attempts || 0} so far).</p><button type="button" class="btn" data-act="reveal">Show it anyway</button></div>`;
    };
    const drawSubs = () => {
      const h = (st.history || []).slice().reverse();
      pane("subs").innerHTML = h.length ? `<table class="ptable subs"><thead><tr><th>Result</th><th>Language</th><th>Passed</th><th>When</th></tr></thead><tbody>${h.map((x) => `<tr><td><span class="vtag ${VCLASS[x.verdict] || "bad"}">${esc(x.verdict)}</span></td><td>${LANGS[x.lang]}</td><td class="num">${+x.passed}/${+x.total}</td><td class="muted">${new Date(x.at).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</td></tr>`).join("")}</tbody></table>` : `<div class="empty-state small"><div class="es-icon">${icon("clock")}</div><h3>No submissions yet</h3><p>Every Submit is listed here with its verdict.</p></div>`;
    };
    drawSol(); drawSubs();
    left.querySelector(".ws-tabs").addEventListener("click", (e) => {
      const b = e.target.closest("button[data-tab]"); if (!b) return;
      left.querySelectorAll(".ws-tabs button").forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-selected", x === b); });
      left.querySelectorAll("[data-pane]").forEach((x) => (x.hidden = x.dataset.pane !== b.dataset.tab));
    });
    left.addEventListener("click", (e) => {
      if (e.target.closest('[data-act="reveal"]')) modal(`<h2>Show the solution?</h2><p class="sub">You learn more from one more honest attempt. You can still open it.</p><div class="row" style="justify-content:flex-end;margin-top:16px"><button class="btn" data-x>Keep trying</button><button class="btn primary" data-y>Show solution</button></div>`,
        (m, close) => { m.querySelector("[data-x]").onclick = close; m.querySelector("[data-y]").onclick = () => { st.revealed = true; save(); drawSol(); close(); }; });
    });

    // phones: one pane at a time
    const mtab = (k) => { root.classList.toggle("show-code", k === "code"); root.querySelectorAll("[data-mt]").forEach((b) => { b.classList.toggle("on", b.dataset.mt === k); b.setAttribute("aria-selected", b.dataset.mt === k); }); if (k === "code") setTimeout(() => cm?.refresh(), 0); };
    root.querySelector(".ws-mtabs").addEventListener("click", (e) => { const b = e.target.closest("[data-mt]"); if (b) mtab(b.dataset.mt); });

    // ---------- console ----------
    const ctab = (k) => {
      root.querySelectorAll(".con-tabs [data-ctab]").forEach((b) => { b.classList.toggle("on", b.dataset.ctab === k); b.setAttribute("aria-selected", b.dataset.ctab === k); });
      root.querySelectorAll("[data-cpane]").forEach((x) => (x.hidden = x.dataset.cpane !== k));
      if (k === "result") root.querySelector(".rdot").hidden = true;
    };
    root.querySelector(".con-tabs").addEventListener("click", (e) => { const b = e.target.closest("[data-ctab]"); if (b) ctab(b.dataset.ctab); });
    const grid = (g) => (g ? `<div class="sqlwrap"><table class="sqlgrid"><tr>${(g.columns || []).map((c) => `<th>${esc(c)}</th>`).join("")}</tr>${(g.rows || []).slice(0, 30).map((row) => `<tr>${row.map((v) => `<td>${v === null ? "<i>NULL</i>" : esc(v)}</td>`).join("")}</tr>`).join("")}</table></div>${(g.rows || []).length > 30 ? `<div class="muted small">… ${g.rows.length - 30} more rows</div>` : ""}${(g.rows || []).length ? "" : '<div class="muted small">(no rows)</div>'}` : "");
    const inputBlock = (t) => (p.kind === "sql" ? (t.setup ? `<div class="kv-i"><span>Extra rows for this test</span><pre>${esc(t.setup)}</pre></div>` : `<div class="kv-i"><span>Input</span><pre class="muted">The tables in the description</pre></div>`) : `<div class="kv-i"><span>Input</span><pre>${esc(describeInput(p, t))}</pre></div>`);
    const expBlock = (t) => `<div class="kv-i"><span>Expected</span>${p.kind === "sql" ? grid(t.expected) : `<pre>${esc(show(t.expected))}</pre>`}</div>`;
    // the test-cases tab: the sample tests, before anything runs
    const drawCases = () => {
      casesEl.innerHTML = `<div class="cases" role="tablist">${samples.map(([, i], k) => `<button type="button" data-case="${i}" class="${k === 0 ? "on" : ""}">Case ${k + 1}</button>`).join("")}</div><div class="kv" data-detail></div>`;
      const show1 = (i) => { casesEl.querySelectorAll(".cases button").forEach((b) => b.classList.toggle("on", +b.dataset.case === i)); casesEl.querySelector("[data-detail]").innerHTML = inputBlock(p.tests[i]) + expBlock(p.tests[i]); };
      casesEl.querySelector(".cases").addEventListener("click", (e) => { const b = e.target.closest("[data-case]"); if (b) show1(+b.dataset.case); });
      if (samples.length) show1(samples[0][1]);
    };
    drawCases();

    // ---------- run / submit ----------
    root.querySelector(".lang-sw").addEventListener("click", (e) => {
      const b = e.target.closest("[data-lang]"); if (!b || b.dataset.lang === lang) return;
      st.code = { ...st.code, [lang]: getCode() }; lang = b.dataset.lang; st.lang = lang; save();
      root.querySelectorAll(".lang-sw button").forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b); });
      setCode(codeFor(lang)); if (cm) { cm.setOption("mode", MODE[lang]); cm.setOption("indentUnit", lang === "python" ? 4 : 2); }
      warm(lang);
    });
    root.querySelector('[data-act="reset"]').addEventListener("click", () => modal(`<h2>Reset to the starter code?</h2><p class="sub">Your ${LANGS[lang]} code for this problem will be replaced.</p><div class="row" style="justify-content:flex-end;margin-top:16px"><button class="btn" data-x>Cancel</button><button class="btn primary" data-y>Reset</button></div>`,
      (m, close) => { m.querySelector("[data-x]").onclick = close; m.querySelector("[data-y]").onclick = () => { setCode(p.starter[lang] || ""); st.code = { ...st.code, [lang]: p.starter[lang] }; save(); close(); }; }));
    let busy = false;
    const go = async (mode) => {
      if (busy) return; busy = true;
      root.querySelectorAll(".ed-bar .run, .ed-bar .submit").forEach((b) => (b.disabled = true));
      root.querySelector(`.ed-bar .${mode}`).classList.add("busy");
      ctab("result");
      resultsEl.innerHTML = `<div class="verdict-banner run"><span class="spin" aria-hidden="true"></span><div><div class="vb-h" data-run-status>${mode === "run" ? "Running the samples…" : "Submitting…"}</div><div class="vb-s">${LANGS[lang]}, ${mode === "run" ? samples.length + " sample case" + (samples.length === 1 ? "" : "s") : p.tests.length + " tests"}</div></div></div>`;
      status.textContent = "";
      const code = getCode(); st.code = { ...st.code, [lang]: code }; save();
      const r = await run(p, lang, code, mode, (s) => { const el = resultsEl.querySelector("[data-run-status]"); if (el) el.textContent = s; });
      busy = false; root.querySelectorAll(".ed-bar .run, .ed-bar .submit").forEach((b) => { b.disabled = false; b.classList.remove("busy"); });
      if (!root.isConnected) return;
      const passed = r.results.filter((x) => x.ok).length;
      if (mode === "submit") {
        st.history = [...(st.history || []), { at: Date.now(), lang, verdict: r.verdict, passed, total: r.tests.length }].slice(-20);
        const wasSolved = !!st.solvedAt;
        recordRun(p.id, lang, r.verdict, true);
        drawSubs(); drawSol(); drawDesc();
        if (r.verdict === "Accepted") { if (!wasSolved) toast("Accepted, problem solved"); onSolved?.(); }
      } else recordRun(p.id, lang, r.verdict, false);
      showResults(r, mode, passed);
    };
    function showResults(r, mode, passed) {
      const ok = r.verdict === "Accepted";
      const label = ok && mode === "run" ? "Samples passed" : r.verdict;
      const cls = VCLASS[r.verdict] || "bad";
      const first = Math.max(0, r.results.findIndex((x) => !x.ok));
      const head = `<div class="verdict-banner ${cls}">
          <span class="vb-icon">${icon(ok ? "check" : cls === "warn" ? "clock" : "x")}</span>
          <div><div class="vb-h verdict ${ok ? "ok" : "bad"}">${esc(label)}</div>
          <div class="vb-s">${r.results.length ? `<span><b>${passed}/${r.tests.length}</b> test cases passed</span>` : ""}<span>${r.ms} ms</span><span>${LANGS[lang]}</span>${ok && mode === "run" ? "<span>Now submit to run the hidden tests</span>" : ""}</div></div>
          ${r.results.length ? `<div class="vb-meter" aria-hidden="true">${r.results.map((x) => `<i class="${x.ok ? "ok" : "bad"}"></i>`).join("")}</div>` : ""}
        </div>
        ${r.note ? `<div class="kv"><div class="kv-i err"><span>Details</span><pre>${esc(r.note)}</pre></div></div>` : ""}`;
      const rd = root.querySelector(".rdot"); rd.hidden = !resultsEl.hidden; rd.className = `rdot ${cls}`;
      if (!r.results.length) { resultsEl.innerHTML = head + stdoutBlock(r.stdout); return; }
      // on Submit, show the samples plus the first failing hidden test (hidden inputs stay visible once they fail)
      const idx = r.results.map((x, i) => i).filter((i) => mode === "run" || r.tests[i].sample || i === first && !r.results[i].ok);
      resultsEl.innerHTML = head + `<div class="cases">${idx.map((i, k) => `<button type="button" data-case="${i}" class="${i === (r.results[first].ok ? idx[0] : first) ? "on" : ""} ${r.results[i].ok ? "pass" : "fail"}">${icon(r.results[i].ok ? "check" : "x", "ic sm")}${r.tests[i].sample ? `Case ${k + 1}` : "Hidden test"}<span class="sr">${r.results[i].ok ? ", passed" : ", failed"}</span></button>`).join("")}${mode === "submit" && idx.length < r.tests.length ? `<span class="muted small">${r.tests.length - idx.length} hidden test${r.tests.length - idx.length === 1 ? "" : "s"} ${r.results.every((x) => x.ok) ? "passed" : "not shown"}</span>` : ""}</div><div class="kv" data-detail></div>` + stdoutBlock(r.stdout);
      const detail = (i) => {
        const x = r.results[i], t = r.tests[i];
        resultsEl.querySelectorAll(".cases button").forEach((b) => b.classList.toggle("on", +b.dataset.case === i));
        resultsEl.querySelector("[data-detail]").innerHTML = `${inputBlock(t)}
          ${x.error ? `<div class="kv-i err"><span>Error</span><pre>${esc(x.error)}</pre></div>` : `<div class="kv-i ${x.ok ? "good" : "bad"}"><span>Your output</span>${p.kind === "sql" ? grid(x.got) : `<pre>${esc(show(x.got))}</pre>`}</div>`}
          ${expBlock(t)}`;
      };
      resultsEl.querySelector(".cases").addEventListener("click", (e) => { const b = e.target.closest("button[data-case]"); if (b) detail(+b.dataset.case); });
      detail(r.results[first].ok ? idx[0] : first);
    }
    const stdoutBlock = (s) => (s && s.trim() ? `<div class="kv" style="margin-top:10px"><div class="kv-i"><span>Console output</span><pre>${esc(s)}</pre></div></div>` : "");
    root.querySelector('[data-act="run"]').addEventListener("click", () => go("run"));
    root.querySelector('[data-act="submit"]').addEventListener("click", () => go("submit"));
    root.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); go("submit"); }
      if ((e.ctrlKey || e.metaKey) && e.key === "'") { e.preventDefault(); go("run"); }
    });
    return () => { window.removeEventListener("resize", onResize); clearTimeout(saveT); };
  }
  return { html, mount };
}
