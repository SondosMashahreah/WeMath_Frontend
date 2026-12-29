import {FiAlertCircle, FiCheckCircle, FiInbox, FiRefreshCw} from 'react-icons/fi';

export default function PanelState({kind='loading', title, children, retry, fullscreen=false}) {
  const loading=kind==='loading';
  const Icon=kind==='error'?FiAlertCircle:kind==='success'?FiCheckCircle:FiInbox;
  return <section className={'wm-state'+(fullscreen?' wm-state-page':'')} data-kind={kind}
    role={kind==='error'?'alert':'status'} aria-atomic="true">
    {loading ? <div className="wm-skeleton" aria-hidden="true"><i/><i/><i/></div> : <Icon aria-hidden="true"/>}
    <strong>{title}</strong>
    {children && <div>{children}</div>}
    {retry && <button type="button" onClick={retry}><FiRefreshCw aria-hidden="true"/> إعادة المحاولة</button>}
  </section>;
}
