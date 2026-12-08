// Where the login token lives in the browser.
//  - "Remember me" ticked  -> localStorage   (survives closing the browser)
//  - not ticked            -> sessionStorage (cleared when the tab closes)
// Browser storage can be blocked, so every access is wrapped in try/catch.
const KEY = "jeevasync_token";

function safe(fn, fallback = null) {
  try {
    return fn();
  } catch {
    return fallback;
  }
}

export const tokenStore = {
  get() {
    return safe(() => localStorage.getItem(KEY) || sessionStorage.getItem(KEY));
  },
  set(token, remember) {
    safe(() => {
      localStorage.removeItem(KEY);
      sessionStorage.removeItem(KEY);
      (remember ? localStorage : sessionStorage).setItem(KEY, token);
    });
  },
  clear() {
    safe(() => {
      localStorage.removeItem(KEY);
      sessionStorage.removeItem(KEY);
    });
  },
};
