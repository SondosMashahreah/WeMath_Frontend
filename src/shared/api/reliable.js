import {reportSignal} from './signals.js';
const defaultOrigin = import.meta.env?.PROD ? globalThis.location?.origin || '' : 'http://127.0.0.1:8100';
export const API_BASE_URL = (import.meta.env?.VITE_API_BASE_URL?.trim() || defaultOrigin).replace(/\/$/, '');

// Clients supply their own identity. Public requests never inherit a session.
export function requestApi(path, {method, signal, keepalive = false, body, token}) {
  if (!path.startsWith('/') || path.startsWith('//') || path.includes('\\')) {
    throw new Error('مسار الطلب غير صالح.');
  }
  const headers = {};
  if (token) headers.Authorization = 'Bearer ' + token;
  const init = {method, signal, keepalive, headers};
  if (body !== undefined && body !== null) {
    headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(body);
  }
  return requestJSON(API_BASE_URL + path, init);
}

// Only repeat safe reads. Never replay progress, account changes or chat messages.
export async function requestJSON(url, init) {
  const read = (init.method || 'GET') === 'GET';
  for (let attempt = 0; ; attempt++) {
    const controller = new AbortController();
    const cancel = () => controller.abort();
    if (init.signal?.aborted) throw new DOMException('Aborted','AbortError');
    init.signal?.addEventListener('abort', cancel, {once:true});
    const timer = setTimeout(cancel, url.includes('/api/ai/') ? 135000 : 90000);
    try {
      const response = await fetch(url, {...init, signal:controller.signal, credentials:'omit',
        redirect:'error', referrerPolicy:'no-referrer', cache:'no-store'});
      if (read && !attempt && [502,503,504].includes(response.status)) {
        await response.body?.cancel().catch(()=>{});
        await new Promise(resolve=>setTimeout(resolve,1200));
        continue;
      }
      let data = null;
      if (response.status !== 204) {
        try { data = await response.json(); }
        catch (err) {
          if (controller.signal.aborted) throw err;
          if (response.ok) throw new SyntaxError();
        }
      }
      return {response, data};
    } catch (error) {
      if (init.signal?.aborted) throw new DOMException('Aborted','AbortError');
      if (!(error instanceof SyntaxError)) reportSignal("network");
      const message = controller.signal.aborted ? 'تأخر الخادم في الرد. راجعي حالة الطلب قبل إعادة المحاولة.'
        : error instanceof SyntaxError ? 'وصل رد غير متوقع من الخادم. أعيدي المحاولة بعد قليل.'
        : 'تعذّر الاتصال بالمنصة. تحققي من الإنترنت وحاولي مجددًا.';
      throw new Error(message,{cause:error});
    } finally {
      clearTimeout(timer);
      init.signal?.removeEventListener('abort',cancel);
    }
  }
}

export function failure(status, data) {
  const detail = data?.detail;
  if (status>=500 && /^[0-9a-f]{32}$/.test(data?.request_id || "")) return "تعذّر إتمام الطلب. رقم التتبع " + data.request_id;
  if (typeof detail==='string' && /[ء-ي]/.test(detail) && status!==500) return detail;
  return ({
    401:'انتهت الجلسة أو بيانات الدخول غير صحيحة. سجّلي الدخول مجددًا.',
    403:'حسابك لا يملك صلاحية تنفيذ هذا الإجراء.',
    404:'العنصر المطلوب غير متاح.',
    409:'تغيّرت البيانات. راجعي أحدث نسخة قبل الحفظ.',
    413:'الملف أكبر من الحجم المسموح.',
    422:'راجعي الحقول المطلوبة وصحة القيم.',
    429:'طلبات كثيرة خلال وقت قصير. انتظري قليلًا ثم حاولي مجددًا.',
    504:'تأخر رد الخادم. حاولي بعد قليل.'
  })[status] || (status>=500?'الخادم غير متاح مؤقتًا. قد يستغرق تشغيله بعض الوقت. حاولي بعد قليل.':'تعذّر إتمام الطلب. راجعي البيانات وحاولي مجددًا.');
}
