import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import './activities.css';

export default function Activities({ studentId }) {
  const frame = useRef(null);
  const init = useRef(null);
  useEffect(() => {
    const key = studentId == null ? null : 'wemath.activities.v1.' + studentId;
    let persist = Boolean(key);
    let value = null;
    if (key) {
      try { value = JSON.parse(localStorage.getItem(key)); } catch { persist = false; }
    }
    function restore() {
      frame.current?.contentWindow?.postMessage({ wmActivities: 'restore', persist, value }, '*');
    }
    function receive(event) {
      if (event.source !== frame.current?.contentWindow || event.origin !== 'null') return;
      if (event.data?.wmActivities === 'ready') return restore();
      if (event.data?.wmActivities !== 'save' || !persist) return;
      const data = event.data.value;
      if (!Number.isInteger(data?.stars) || !Number.isInteger(data?.scores)) return;
      try {
        const serialized = JSON.stringify(data);
        if (serialized.length > 20000) return;
        localStorage.setItem(key, serialized);
        value = data;
      } catch { persist = false; }
    }
    init.current = restore;
    window.addEventListener('message', receive);
    restore();
    return () => {
      window.removeEventListener('message', receive);
      init.current = null;
    };
  }, [studentId]);
  return <main className="wm-events" dir="rtl">
    <Link to="/student">→ العودة إلى صفّي</Link>
    <iframe ref={frame} title="فعاليات الرياضيات" onLoad={() => init.current?.()}
      referrerPolicy="no-referrer" sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
      src={import.meta.env.BASE_URL + 'WeMath-Activities.html'} />
  </main>;
}
