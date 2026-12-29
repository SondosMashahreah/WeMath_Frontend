import {useEffect, useState} from 'react';
import {cmsRequest} from './api.js';
import '../../shared/security/recovery.css';

export default function IssueRecovery({row}) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!code) return;
    const timer = setTimeout(() => setCode(''), 60000);
    return () => clearTimeout(timer);
  }, [code]);

  async function issue(event) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const password = new FormData(form).get('password');
    form.reset();
    setBusy(true);
    setError('');
    try {
      const result = await cmsRequest('/api/cms/accounts/'+row.id+'/recovery',
        {method:'POST', body:{password, version:row.version}});
      if (form.closest('details')?.open) setCode(result.code);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return <details className="wm-recovery" onToggle={e => {if (!e.currentTarget.open) setCode('');}}>
    <summary>استعادة الحساب</summary>
    {code ? <div role="status">
      <p>سلّمي الرمز لصاحب الحساب عبر قناة خاصة. يختفي هنا بعد دقيقة، ويصلح مرة واحدة خلال 10 دقائق.</p>
      <code dir="ltr">{code}</code>
      <button type="button" onClick={() => setCode('')}>إخفاء الرمز</button>
    </div> : <form onSubmit={issue}>
      <p>إصدار رمز جديد يلغي السابق. لا ترسليه إلى جهة اتصال لم تتحققي منها.</p>
      <label><input type="checkbox" required/> تحققت من هوية صاحب حساب <bdi>{row.username}</bdi></label>
      <label>كلمة مرورك كمسؤولة<input type="password" name="password" autoComplete="current-password" required maxLength={128}/></label>
      {error && <p role="alert">{error}</p>}
      <button className="cms-primary" disabled={busy}>إصدار رمز مؤقت</button>
    </form>}
  </details>;
}
