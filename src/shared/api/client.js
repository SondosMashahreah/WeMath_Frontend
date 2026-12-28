import {requestJSON,failure} from './reliable.js';
export const API_BASE_URL = (import.meta.env?.VITE_API_BASE_URL || "http://127.0.0.1:8100").replace(/\/$/, "");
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
  const {response,data} = await requestJSON(`${API_BASE_URL}${path}`, { method, signal, keepalive,
      headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(auth && token ? { Authorization: `Bearer ${token}` } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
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
