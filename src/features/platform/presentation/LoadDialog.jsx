import PanelState from '../../../shared/ux/PanelState.jsx';
import PlatformDialog from "./PlatformDialog.jsx";
export default function LoadDialog({ state, onClose }) {
  return <PlatformDialog title={state.error ? "تعذّر تحميل المحتوى" : "جاري التحميل…"} onClose={onClose}>
    {state.error ? <p role="alert">{state.error.message}</p> : <PanelState title="جارٍ تجهيز المحتوى…"/>}
    {state.error && <button className="student-primary-button" onClick={state.retry}>إعادة المحاولة</button>}
  </PlatformDialog>;
}
