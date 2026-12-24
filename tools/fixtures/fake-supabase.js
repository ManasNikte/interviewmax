// Test double for tools/e2e-accounts.mjs only (never loaded by the site): the parts of supabase-js the app uses.
// in-browser fake of the parts of supabase-js the app uses; data in localStorage "fake.db", session in "fake.session"
const db = () => JSON.parse(localStorage.getItem("fake.db") || '{"app_state":[],"lesson_progress":[],"enrollments":[],"profiles":[],"users":[]}');
const put = (d) => localStorage.setItem("fake.db", JSON.stringify(d));
const listeners = new Set();
const emit = (ev, s) => listeners.forEach((f) => f(ev, s));
const session = () => JSON.parse(localStorage.getItem("fake.session") || "null");
function q(table) {
  let op = "select", payload = null, filters = [], single = false, opts = {};
  const b = {
    select() { if (op === "select") op = "select"; return b; },
    eq(k, v) { filters.push([k, v]); return b; },
    maybeSingle() { single = true; return b; },
    insert(p) { op = "insert"; payload = p; return b; },
    update(p) { op = "update"; payload = p; return b; },
    upsert(p, o) { op = "upsert"; payload = Array.isArray(p) ? p : [p]; opts = o || {}; return b; },
    then(res, rej) { return Promise.resolve().then(run).then(res, rej); },
  };
  function run() {
    const s = session(); const uid = s?.user?.id; const d = db(); const rows = d[table];
    const own = (r) => (r.user_id ?? r.id) === uid;           // RLS
    if (!uid) return { data: null, error: { message: "not signed in" } };
    if (op === "select") { const m = rows.filter(own).filter((r) => filters.every(([k, v]) => r[k] === v)); return { data: single ? m[0] || null : m, error: null }; }
    if (op === "insert") { if (!own(payload)) return { error: { message: "RLS" } }; if (rows.some((r) => r.user_id === payload.user_id)) return { data: null, error: { code: "23505" } }; rows.push({ ...payload }); put(d); return { data: single ? { rev: payload.rev } : [{ rev: payload.rev }], error: null }; }
    if (op === "update") { const m = rows.filter(own).filter((r) => filters.every(([k, v]) => r[k] === v)); m.forEach((r) => Object.assign(r, payload)); put(d); return { data: m.map((r) => ({ rev: r.rev })), error: null }; }
    if (op === "upsert") { for (const p of payload) { if (!own(p)) return { error: { message: "RLS" } }; const key = table === "lesson_progress" ? (r) => r.user_id === p.user_id && r.lesson_id === p.lesson_id : table === "enrollments" ? (r) => r.user_id === p.user_id && r.course_id === p.course_id : (r) => r.id === p.id; const i = rows.findIndex(key); if (i >= 0) { if (!opts.ignoreDuplicates) rows[i] = { ...rows[i], ...p }; } else rows.push(p); } put(d); return { data: null, error: null }; }
  }
  return b;
}
// like Supabase with Captcha protection on: sign-in and sign-up need a Turnstile token (counted for the test)
const needCaptcha = (o) => { const ok = typeof o?.captchaToken === "string" && o.captchaToken.length > 10; if (ok) localStorage.setItem("fake.captchas", String(+(localStorage.getItem("fake.captchas") || 0) + 1)); return ok; };
export function createClient() {
  return {
    from: q,
    auth: {
      async getSession() { return { data: { session: session() } }; },
      onAuthStateChange(f) { listeners.add(f); setTimeout(() => f("INITIAL_SESSION", session()), 0); return { data: { subscription: { unsubscribe() { listeners.delete(f); } } } }; },
      async signInWithPassword({ email, password, options }) {
        if (!needCaptcha(options)) return { error: { message: "captcha verification process failed" } };
        const u = db().users.find((x) => x.email === email && x.password === password);
        if (!u) return { error: { message: "Invalid login credentials" } };
        const s = { user: { id: u.id, email, user_metadata: { display_name: u.name } } };
        localStorage.setItem("fake.session", JSON.stringify(s)); emit("SIGNED_IN", s); return { data: { session: s }, error: null };
      },
      async signUp({ email, password, options }) {
        if (!needCaptcha(options)) return { error: { message: "captcha verification process failed" } };
        const d = db(); const id = "u-" + Math.random().toString(36).slice(2, 8);
        d.users.push({ id, email, password, name: options?.data?.display_name }); d.profiles.push({ id, display_name: options?.data?.display_name }); put(d);
        const s = { user: { id, email, user_metadata: { display_name: options?.data?.display_name } } };
        localStorage.setItem("fake.session", JSON.stringify(s)); emit("SIGNED_IN", s); return { data: { session: s }, error: null };
      },
      async signInWithOtp() { return { error: null }; },
      async signOut() { localStorage.removeItem("fake.session"); emit("SIGNED_OUT", null); return { error: null }; },
    },
  };
}
