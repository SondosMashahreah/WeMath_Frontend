import {API_BASE_URL} from '../api/reliable.js';
import {policy, isolatedLesson, readLesson, lessonUrl} from './isolation.js';
import { useEffect, useRef, useState } from 'react';

import { useCheckpointStore } from '../activity/checkpoint.js';
import './player.css';

// Accept only small, fixed puzzle fields. Never share the activity store,
// credentials, or another file's progress with the sandbox.
function orbitState(value) {
  if (!value || typeof value !== 'object') return null;
  const { seed, level, seen, solved, hints } = value;
  const within = (v,min,max)=>Number.isInteger(v) && v>=min && v<=max;
  if (!within(seed,10000,99999) || !within(level,0,4) || !within(seen,0,3) ||
      !within(hints,0,15) || typeof solved !== 'boolean' || (solved && seen!==3)) return null;
  return {seed,level,seen,solved,hints};
}

function useOrbit(frame, src, preview) {
  const store = useCheckpointStore();
  useEffect(() => {
    if (preview || !store) return;
    const asset = src.split('/').pop();
    if (!/^[a-f0-9-]{36}$/i.test(asset)) return;
    const key = "orbit." + asset;
    let initialized = false;
    function message(event) {
      const target = frame.current?.contentWindow;
      if (!target || event.source !== target || event.origin !== 'null') return;
      if (event.data?.wmOrbit === 'ready') {
        initialized = true;
        const value = orbitState(store.read(key, null));
        target.postMessage({wmOrbit:'init', tracked:true, value}, '*');
      } else if (initialized && event.data?.wmOrbit === 'save') {
        const value = orbitState(event.data.value);
        if (!value) return;
        const previous = orbitState(store.read(key,null));
        if (JSON.stringify(value) === JSON.stringify(previous)) return;
        store.write(key, value);
        if (value.seen || value.level) store.engage();
      }
    }
    window.addEventListener('message',message);
    return () => window.removeEventListener('message',message);
  }, [frame, src, store, preview]);
}

// Keep the policy before any uploaded markup. Never grant allow-same-origin.
const prefix = `<!doctype html><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${policy}">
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
  useOrbit(frame, src, preview);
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
    const timeout = setTimeout(()=>controller.abort(), 60000);
    let active = true;
    Promise.resolve().then(()=>fetch(lessonUrl(src,API_BASE_URL), {
      cache:'no-store', referrerPolicy:'no-referrer',
      signal: controller.signal, credentials: 'omit', redirect: 'error',
      headers: token ? { Authorization: 'Bearer ' + token } : {},
    })).then(readLesson).then(text => {
      if (active) setPage({ src, token, html: isolatedLesson(prefix + text) });
    }).catch(() => {
      if (active) setPage({ src, token, error: true });
    }).finally(()=>clearTimeout(timeout));
    return () => { active=false; clearTimeout(timeout); controller.abort(); };
  }, [src, token, started, version]);
  if (!started) return <button type="button" onClick={() => setStarted(true)}>معاينة ملف HTML</button>;
  if (!page || page.src !== src || page.token !== token) return <p role="status">تحميل المحتوى التفاعلي…</p>;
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
      allow="camera 'none'; microphone 'none'; geolocation 'none'; clipboard-read 'none'; clipboard-write 'none'; payment 'none'; usb 'none'; display-capture 'none'; fullscreen 'none'"

      srcDoc={page.html} />
  </div>;
}
