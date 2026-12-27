import { useEffect, useRef, useState } from 'react';

// Keep the policy before any uploaded markup. Never grant allow-same-origin.
const prefix = `<!doctype html><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' blob:; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data: blob:; base-uri 'none'; form-action 'none'">
<meta name="referrer" content="no-referrer">`;

export default function HtmlPlayer({ src, token, title = 'محتوى تفاعلي', preview = false }) {
  const container = useRef(null);
  const [started, setStarted] = useState(!preview);
  const [page, setPage] = useState(null);
  const [version, retry] = useState(0);
  useEffect(() => {
    if (!started) return;
    const controller = new AbortController();
    setPage(null);
    fetch(src, {
      signal: controller.signal, credentials: 'omit', redirect: 'error',
      headers: token ? { Authorization: 'Bearer ' + token } : {},
    }).then(response => {
      if (!response.ok) throw new Error();
      return response.text();
    }).then(text => {
      if (!controller.signal.aborted) setPage({ src, html: prefix + text });
    }).catch(() => {
      if (!controller.signal.aborted) setPage({ src, error: true });
    });
    return () => controller.abort();
  }, [src, token, started, version]);
  if (!started) return <button type="button" onClick={() => setStarted(true)}>معاينة ملف HTML</button>;
  if (page?.src !== src) return <p role="status">تحميل المحتوى التفاعلي…</p>;
  if (page.error) return <p role="alert">تعذّر تحميل المحتوى. <button type="button" onClick={() => retry(v => v + 1)}>إعادة المحاولة</button></p>;
  return <div ref={container} style={{width:'100%', background:'#fff', display:'flex', flexDirection:'column'}}>
    <div>
      <button type="button" onClick={() => retry(v => v + 1)}>إعادة التشغيل</button>
      {document.fullscreenEnabled && <button type="button" onClick={() => {
        const action = document.fullscreenElement ? document.exitFullscreen() : container.current.requestFullscreen();
        action.catch(() => {});
      }}>تبديل ملء الشاشة</button>}
    </div>
    <iframe title={title} sandbox="allow-scripts" referrerPolicy="no-referrer"
      allow="camera 'none'; microphone 'none'; geolocation 'none'; clipboard-read 'none'; clipboard-write 'none'"
      style={{width:'100%', height:preview?'48vh':'70vh', flex:'1 0 auto', border:0}}
      srcDoc={page.html} />
  </div>;
}
