/**
 * Browser API client. Attaches the stored JWT and normalizes errors so
 * callers can show the server's message directly.
 */
const TOKEN_KEY = "hm-auth-token";

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* storage unavailable */
  }
}

export class ApiClientError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/**
 * Identical GETs already in flight share one request (e.g. several
 * components asking for the same list on one page). Mutations always
 * run fresh and clear the in-flight map so nothing stale is reused.
 */
const inFlight = new Map();

export function apiFetch(path, { method = "GET", body } = {}) {
  const token = getToken();
  if (method !== "GET") inFlight.clear();
  const dedupeKey = method === "GET" ? `${path}|${token || ""}` : null;
  if (dedupeKey && inFlight.has(dedupeKey)) return inFlight.get(dedupeKey);

  const promise = (async () => {
    let res;
    try {
      res = await fetch(path, {
        method,
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw new ApiClientError(0, "Cannot reach the server. Is the backend running?");
    }
    let data = null;
    try {
      data = await res.json();
    } catch {
      /* non-JSON response */
    }
    if (!res.ok) {
      throw new ApiClientError(res.status, data?.error || `Request failed (${res.status}).`);
    }
    return data;
  })();

  if (dedupeKey) {
    inFlight.set(dedupeKey, promise);
    const done = () => { if (inFlight.get(dedupeKey) === promise) inFlight.delete(dedupeKey); };
    promise.then(done, done);
  }
  return promise;
}
