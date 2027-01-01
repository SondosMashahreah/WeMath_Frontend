import {useEffect,useState} from 'react';
import {cmsRequest} from '../admin/api.js';
import './privacy.css';

export default function PrivacyRequests(){
  const [rows,setRows]=useState(null), [error,setError]=useState(''), [status,setStatus]=useState('');
  const [selected,select]=useState(null), [busy,setBusy]=useState(false), [refresh,reload]=useState(0);
  useEffect(()=>{
    const c=new AbortController();
    cmsRequest('/api/privacy/requests',{signal:c.signal}).then(setRows)
      .catch(e=>{if(!c.signal.aborted)setError(e.message);});
    return ()=>c.abort();
  },[refresh]);
  async function decide(e){
    e.preventDefault();
    if(busy)return;
    const body={decision:selected.decision,password:e.currentTarget.elements.password.value};
    e.currentTarget.reset(); setBusy(true); setError(''); setStatus('');
    try{
      await cmsRequest('/api/privacy/requests/'+selected.id,{method:'POST',body});
      setStatus(body.decision==='approve'?'تم إغلاق الحساب وإزالة بيانات الملف الأساسية.':'تم رفض الطلب.');
      setRows(rows.filter(r=>r.id!==selected.id));select(null);
    }catch(err){setError(err.message);}
    finally{setBusy(false);}
  }
  return <section className="wm-rights" dir="rtl">
    <h2>طلبات حذف الحسابات</h2>
    <button disabled={busy} onClick={()=>{select(null);setError('');setRows(null);reload(refresh+1);}}>تحديث القائمة</button>
    <div role="status">{busy?'جاري التنفيذ…':status}</div>
    {error && <p role="alert">{error}</p>}
    {!rows && !error && <p>جاري التحميل…</p>}
    {rows?.length===0 && <p>لا توجد طلبات معلّقة.</p>}
    {rows?.map(row=><article key={row.id}>
      <strong><bdi>@{row.username}</bdi></strong> · {new Date(row.created_at).toLocaleString('ar-PS')}
      {selected?.id===row.id?<form onSubmit={decide}>
        <p>{selected.decision==='approve'?'ستُغلق الجلسات ويُزال الملف الشخصي وتُفصل الروابط العائلية نهائيًا. تبقى المعرّفات الداخلية والنتائج والمحتويات المشتركة والسجلات.':'سيبقى الحساب متاحًا.'}</p>
        <label>كلمة مرور المسؤول <input type="password" name="password" autoComplete="current-password" required maxLength={128}/></label>
        <div className="wm-actions"><button disabled={busy}>{selected.decision==='approve'?'تأكيد حذف الحساب':'تأكيد الرفض'}</button>
        <button type="button" disabled={busy} onClick={()=>select(null)}>تراجع</button></div>
      </form>:<div className="wm-actions"><button disabled={busy} className="wm-danger" onClick={()=>select({...row,decision:'approve'})}>موافقة على الحذف</button>
      <button disabled={busy} onClick={()=>select({...row,decision:'reject'})}>رفض الطلب</button></div>}
    </article>)}
  </section>;
}
