import {useState} from 'react';
import {apiRequest} from '../api/client.js';
import './recovery.css';

export default function RecoverAccess() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  async function redeem(event) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const password = fields.get('password');
    if (password !== fields.get('confirm')) {
      setError('كلمتا المرور غير متطابقتين.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await apiRequest('/api/auth/recover', {method:'POST', auth:false,
        body:{code:fields.get('code').trim(), password}});
      form.reset();
      setDone(true);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return <details className="wm-recovery">
    <summary>نسيت كلمة المرور؟</summary>
    {done ? <p role="status">تغيّرت كلمة المرور. سجّل الدخول بكلمة المرور الجديدة.</p> :
      <form onSubmit={redeem}>
        <p>اطلب رمز الاستعادة من إدارة المنصة بعد تأكيد هويتك. استخدمه خلال ١٠ دقائق ولا تشاركه مع أحد.</p>
        <label>رمز الاستعادة<input name="code" type="password" dir="ltr" autoComplete="one-time-code" required minLength={32} maxLength={32}/></label>
        <label>كلمة مرور جديدة (١٢ حرفًا على الأقل)<input name="password" type="password" autoComplete="new-password" required minLength={12} maxLength={128}/></label>
        <label>أعد كتابة كلمة المرور<input name="confirm" type="password" autoComplete="new-password" required minLength={12} maxLength={128}/></label>
        {error && <p role="alert">{error}</p>}
        <button className="student-primary-button" disabled={busy}>تغيير كلمة المرور</button>
      </form>}
  </details>;
}
