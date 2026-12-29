import {requestApi,failure} from './reliable.js';
export {API_BASE_URL} from './reliable.js';
const SESSION_KEY = "wemath.session.v1";
let memoryToken = null;
export function getToken() {
  if (memoryToken) return memoryToken;
  try { return globalThis.sessionStorage?.getItem(SESSION_KEY) || null; } catch { return null; }
}
export function setToken(token) {
  memoryToken = token;
  try { if (token) globalThis.sessionStorage?.setItem(SESSION_KEY, token); else globalThis.sessionStorage?.removeItem(SESSION_KEY); } catch { /* In-memory session still works when storage is blocked. */ }
}
export async function apiRequest(path, { method = "GET", body, signal, keepalive = false, token = getToken(), auth = true } = {}) {
  const started = globalThis.performance?.now?.() ?? Date.now();
  const {response,data} = await requestApi(path, {method, signal, body, keepalive, token: auth ? token : null});
  const elapsed = (globalThis.performance?.now?.() ?? Date.now()) - started;
  if (import.meta.env?.DEV && (/^\/api\/(auth|parents)/.test(path))) {
    const serverTiming = response.headers.get("Server-Timing") || "";
    console.debug(`[WE MATH API] ${method} ${path} ${response.status} ${elapsed.toFixed(1)}ms${serverTiming ? ` · ${serverTiming}` : ""}`);
  }
  if (!response.ok) {
    if (response.status === 401 && auth && token === getToken()) {
      setToken(null);
      globalThis.window?.dispatchEvent(new Event("wemath:session-expired"));
    }
    const error = new Error(failure(response.status,data));
    error.status = response.status; throw error;
  }
  return data;
}
export function safeExternalUrl(value) {
  try { const url = new URL(value); return url.protocol === "https:" ? url.href : null; } catch { return null; }
}
