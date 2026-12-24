// Bot check on the sign-in / sign-up / magic-link forms: Cloudflare Turnstile, verified by Supabase Auth.
// Off when TURNSTILE_SITE_KEY in config.js is empty (local profiles, forks without a key): every call is a no-op.
// Turnstile usually decides without asking anything; it shows a checkbox only when it is unsure.
import { TURNSTILE_SITE_KEY } from "./config.js";

const API = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let loading = null;
export const captchaOn = () => !!TURNSTILE_SITE_KEY;

function load() {
  loading ||= new Promise((res, rej) => {
    if (window.turnstile) return res(window.turnstile);
    const s = document.createElement("script");
    s.src = API; s.async = true;
    s.onload = () => (window.turnstile ? res(window.turnstile) : rej(new Error("The bot check didn't load.")));
    s.onerror = () => { loading = null; rej(new Error("Can't reach the bot check. Check your connection and try again.")); };
    document.head.appendChild(s);
  });
  return loading;
}

// Mount a widget in el. Returns { token(): Promise<string|undefined>, reset() }.
// token() waits for the check to finish (up to 30 s); each token works once, so call reset() after every attempt.
export function mountCaptcha(el) {
  if (!captchaOn() || !el) return { token: async () => undefined, reset() {} };
  let id = null, current = null, waiters = [], failed = null;
  const settle = () => { const w = waiters; waiters = []; w.forEach((f) => f()); };
  const ready = load().then((ts) => {
    if (!el.isConnected) return;
    id = ts.render(el, {
      sitekey: TURNSTILE_SITE_KEY,
      appearance: "interaction-only",
      theme: document.documentElement.dataset.theme === "dark" ? "dark" : document.documentElement.dataset.theme === "light" ? "light" : "auto",
      callback: (t) => { current = t; failed = null; settle(); },
      "expired-callback": () => { current = null; },
      "error-callback": () => { failed = "The bot check failed. Reload the page and try again."; settle(); return true; },
    });
  }).catch((e) => { failed = e.message; });
  return {
    async token() {
      await ready;
      if (current) return current;
      if (failed) throw new Error(failed);
      await new Promise((res) => { waiters.push(res); setTimeout(res, 30000); });
      if (current) return current;
      throw new Error(failed || "Still checking that you're not a bot. Try again in a moment.");
    },
    reset() { current = null; if (id !== null && window.turnstile) window.turnstile.reset(id); },
  };
}
