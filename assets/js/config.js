// Site configuration. Nothing in here is secret.

// ---------- accounts (optional) ----------
// Fill these two values from your Supabase project: Dashboard -> Project settings -> API -> "Project URL" and the
// "anon public" key. The anon key is meant to be public: row-level security in docs/supabase.sql keeps every
// learner's rows private. NEVER put the service_role key here (or anywhere in this repo).
// Empty: the app runs fully offline with local profiles ("Who's learning?") saved in this browser only.
// Filled: the app opens on a sign-in screen and each account's progress is saved to its own rows.
export const SUPABASE_URL = "https://jcptyvztkmrpkwudajtf.supabase.co";
export const SUPABASE_ANON_KEY = "sb_publishable_xDUNZO-ixNVIazcBwsxajw_i-k_E9aY";

// ---------- bot check (optional) ----------
// Cloudflare Turnstile site key (public by design). Its secret key goes only into Supabase: Authentication ->
// Attack Protection -> Enable Captcha protection -> Turnstile. Empty: no bot check (and it must then be off in Supabase).
export const TURNSTILE_SITE_KEY = "0x4AAAAAAG_-7LveRrlOO0nG";

// ---------- lesson videos ----------
// One video per lesson, <lesson-id>.mp4. On the live site they stream from a GitHub release; local development
// (localhost / 127.0.0.1) uses the copies tools/build_catalog.py puts in videos/lessons/ (not in git), and falls back
// to the release when a local copy is missing.
export const RELEASE_VIDEO_BASE = "https://github.com/ManasNikte/interviewmax/releases/download/lessons-v3/";
const host = typeof location === "undefined" ? "" : location.hostname;
export const IS_LOCAL = /^(localhost|127\.0\.0\.1|\[::1\]|::1)$/.test(host);
export const VIDEO_BASE = IS_LOCAL ? "videos/lessons/" : RELEASE_VIDEO_BASE;
