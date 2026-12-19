import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCmsData } from './useCmsData.js';
import { cmsRequest } from './api.js';
import { Pager } from './Team.jsx';

export default function TeacherHistory(){
  const [q,setQ]=useState(''),[offset,setOffset]=useState(0),[version,refresh]=useState(0),[busy,setBusy]=useState(false),[failure,setFailure]=useState('');
  const {data,error,loading}=useCmsData('/api/cms/teacher-history?'+new URLSearchParams({q,offset}),version);
  async function change(row){
    if(!window.confirm((row.published?'سحب المادة من العرض':'إتاحة المادة للمعلّمين')+' · '+row.title+'؟'))return;
    setBusy(true);setFailure('');
    try{await cmsRequest('/api/cms/teacher-history',{method:'PATCH',body:{id:row.id,published:!row.published}});refresh(v=>v+1);}
    catch(e){setFailure(e.message);}finally{setBusy(false);}
  }
  return <section className="cms-panel"><Link to="/admin/mine?area=teachers">→ المعلّمون</Link><h1>محتوى المعلّمين السابق</h1>
    <p>المواد القديمة المشتركة مع المعلّمين. تبقى مستندات كل معلّم الشخصية في حسابه.</p>
    <input placeholder="بحث بالعنوان" aria-label="بحث بالعنوان" maxLength={100} value={q} onChange={e=>{setQ(e.target.value);setOffset(0);}}/>
    {(failure||error)&&<p role="alert">{failure||error}</p>}{loading&&<p>جاري التحميل…</p>}
    {data?.items.map(r=><div key={r.id} className="wm-line"><div><strong>{r.title}</strong><p>{r.summary}</p></div>
      <button disabled={busy} onClick={()=>change(r)}>{r.published?'سحب من العرض':'إتاحة للمعلّمين'}</button></div>)}
    {data&&<Pager offset={offset} total={data.total} setOffset={setOffset}/>}</section>;
}
