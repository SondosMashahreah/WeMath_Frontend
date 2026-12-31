import {requestApi,failure} from '../../shared/api/reliable.js';
const KEY = 'wemath.cms.session.v1';
export const getAdminToken = () => { try { return globalThis.sessionStorage?.getItem(KEY) || null; } catch { return null; } };
export const setAdminToken = value => value ? sessionStorage.setItem(KEY, value) : sessionStorage.removeItem(KEY);
export async function cmsRequest(path, { method = 'GET', body, token = getAdminToken(), signal } = {}) {
  const {response,data} = await requestApi(path, {method, signal, body, token});
  if (response.status === 204) return null;
  if (!response.ok) {
    if (response.status === 401 && token === getAdminToken()) { setAdminToken(null); window.dispatchEvent(new Event('cms-expired')); }
    throw Object.assign(new Error(failure(response.status,data)), {status:response.status});
  }
  return data;
}
export function download(name, text, type = 'text/csv;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const anchor = document.createElement('a'); anchor.href = url; anchor.download = name; anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
