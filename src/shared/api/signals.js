// Anonymous categories only. Never forward messages, stack traces, URLs or session data.
const sent = new Set();
const allowed = new Set(['script','promise','network','render']);
let origin;
export function reportSignal(kind) {
  if (!origin || !allowed.has(kind) || sent.has(kind)) return;
  sent.add(kind);
  try {
    void fetch(origin+'/api/ops/client/'+kind, {
      method:'POST', credentials:'omit', referrerPolicy:'no-referrer',
      redirect:'error', keepalive:true, cache:'no-store'
    }).catch(()=>{});
  } catch { /* best effort */ }
}

export function observeBrowser(base) {
  if (origin || !base || typeof window==='undefined') return;
  origin=base;
  window.addEventListener('error',()=>reportSignal('script'));
  window.addEventListener('unhandledrejection',()=>reportSignal('promise'));
}
