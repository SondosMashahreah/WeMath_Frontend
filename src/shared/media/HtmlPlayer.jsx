import { useEffect, useRef, useState } from 'react';

import './player.css';

// Keep the policy before any uploaded markup. Never grant allow-same-origin.
const prefix = `<!doctype html><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' blob:; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data: blob:; base-uri 'none'; form-action 'none'">
<meta name="referrer" content="no-referrer">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>img,video{max-width:100%;object-fit:contain}html{scrollbar-width:thin}</style>
<script>
(() => {
  // Measure inside the opaque iframe. No document data or credentials cross the boundary.
  let automatic = true, timer;
  function fit() {
    const root = document.documentElement;
    root.style.removeProperty('zoom');
    if (!automatic || !document.body) return;
    const width = root.clientWidth, height = root.clientHeight;
    if (!width || !height) return;
    const ratio = Math.min(width / root.scrollWidth, height / root.scrollHeight);
    // Preserve a readable text size on long, article-like pages.
    const minScale = width < 600 ? .85 : .60;
    if (ratio < .99) root.style.zoom = ratio < minScale ? Math.max(minScale, Math.min(.85, width / root.scrollWidth)) : ratio - .005;
  }
  function schedule() { clearTimeout(timer); timer = setTimeout(fit, 90); }
  addEventListener('load', schedule);
  addEventListener('resize', schedule);
  addEventListener('click', () => { if (automatic) schedule(); });
  addEventListener('message', event => {
    if (event.source !== parent || typeof event.data?.wmFit !== 'boolean') return;
    automatic = event.data.wmFit;
    fit();
  });
})();
</script>`;

export default function HtmlPlayer({ src, token, title = 'محتوى تفاعلي', preview = false }) {
  const container = useRef(null);
  const frame = useRef(null);
  const [fit, setFit] = useState(true);
  const [fullscreenError, setFullscreenError] = useState(false);
  const [started, setStarted] = useState(!preview);
  const [page, setPage] = useState(null);
  const [version, retry] = useState(0);
  useEffect(() => {
    if (!started) return;
    const controller = new AbortController();
    setPage(null);
    setFit(true);
    setFullscreenError(false);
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
  return <div ref={container} className={'wm-player'+(preview?' wm-preview':'')}>
    <div className="wm-tools">
      <button type="button" onClick={() => { setFit(true); retry(v => v + 1); }}>إعادة التشغيل</button>
      <button type="button" onClick={() => {
        frame.current?.contentWindow?.postMessage({wmFit:!fit}, '*');
        setFit(!fit);
      }}>{fit ? 'الحجم الأصلي' : 'ملاءمة الشاشة'}</button>
      {document.fullscreenEnabled && <button type="button" onClick={() => {
        const node = container.current;
        if (document.fullscreenElement === node) document.exitFullscreen();
        else node.requestFullscreen().catch(() => setFullscreenError(true));
      }}>تبديل ملء الشاشة</button>}
      {fullscreenError && <span role="status">تعذّر فتح ملء الشاشة في هذا المتصفح.</span>}
    </div>
    <iframe ref={frame} title={title} sandbox="allow-scripts" referrerPolicy="no-referrer"
      allow="camera 'none'; microphone 'none'; geolocation 'none'; clipboard-read 'none'; clipboard-write 'none'"

      srcDoc={page.html} />
  </div>;
}
