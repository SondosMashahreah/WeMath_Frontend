import { useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { createRoot } from 'react-dom/client';
import './action-dialog.css';

const headings = { success: 'تم بنجاح', error: 'تعذّر إتمام الطلب', confirm: 'تأكيد الإجراء', info: 'تنبيه' };

export default function ActionDialog({ title, message, tone = 'confirm', onDismiss, children }) {
  const ref = useRef(null);
  const id = useId();
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return createPortal(
    <dialog className="wm-action" dir="rtl" ref={ref} data-tone={tone}
      aria-labelledby={id} aria-describedby={id+'-text'}
      role={tone === 'success' ? 'dialog' : 'alertdialog'}
      onCancel={e => { e.preventDefault(); onDismiss(); }}>
      <span className="wm-action-mark" aria-hidden="true">{tone === 'success' ? '✓' : tone === 'confirm' ? '؟' : '!'}</span>
      <h2 id={id}>{title || headings[tone]}</h2>
      <p id={id+'-text'}>{message}</p>
      <div className="wm-action-buttons">
        {children || <button type="button" data-primary="" onClick={onDismiss}>حسنًا</button>}
      </div>
    </dialog>, document.body
  );
}

// A mounted message disappears on acknowledgement. Clear the caller's state
// as well so an identical response to the next request opens a fresh dialog.
export function Feedback({ message, tone = 'error', clear }) {
  const [dismissed, setDismissed] = useState(null);
  if (!message || dismissed === message) return null;
  return <ActionDialog message={message} tone={tone} onDismiss={() => {
    setDismissed(message);
    clear?.('');
  }}/>;
}

// Operation results can outlive the editor when a new draft gets its URL.
const queue = [];
function present() {
  const { message, tone, label, resolve } = queue[0];
  const root = createRoot(document.createElement('div'));
  let finished = false;
  function finish(answer) {
    if (finished) return;
    finished = true;
    window.removeEventListener('popstate', cancel);
    root.unmount();
    queue.shift();
    resolve(answer);
    if (queue.length) present();
  }
  const cancel = () => finish(false);
  window.addEventListener('popstate', cancel);
  root.render(<ActionDialog message={message} tone={tone} onDismiss={cancel}>
    {label && <>
      <button type="button" onClick={cancel}>تراجع</button>
      <button type="button" data-primary="" onClick={() => finish(true)}>{label}</button>
    </>}
  </ActionDialog>);
}
function enqueue(message, tone, label) {
  return new Promise(resolve => {
    queue.push({ message, tone, label, resolve });
    if (queue.length === 1) present();
  });
}
export const ask = (message, label = 'متابعة') => enqueue(message, 'confirm', label);
export const notify = (message, tone = 'success') => enqueue(message, tone);
