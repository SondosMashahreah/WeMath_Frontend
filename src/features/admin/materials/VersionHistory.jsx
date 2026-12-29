import {useState} from 'react';
import {Link} from 'react-router-dom';
import {copyToLesson, readVersion, schedule, useTimeline} from './materialsApi.js';

export default function VersionHistory({form,restore,canPublish,locked,books}){
 const [rev,set]=useState(0),[target,choose]=useState(''),[date,when]=useState(''),[error,fail]=useState(''),[copy,created]=useState(null);
 const {data,error:loadError}=useTimeline(form,rev);
 const due=data?.items[0]?.due;
 async function run(fn){
   fail('');
   try{await fn();set(v=>v+1)}catch(e){fail(e.message)}
 }
 function release(due){return run(()=>schedule(form,due))}
 const names={baseline:'نسخة سابقة',create:'إنشاء',edit:'تعديل',published:'نشر',archived:'نقل للسلة',draft:'استعادة',review:'طلب مراجعة'};
 return <section>
 <p>أضاف المادة · {data?.author||'—'}</p>
 {(error||loadError)&&<p role="alert">{error||loadError}</p>}
 {form.status!=='archived'&&<>
 {canPublish&&['draft','review'].includes(form.status)&&<div>
 {due?<><p>النشر في {new Date(due).toLocaleString('ar')} · تعديل النسخة يلغي الجدولة</p>
 <button disabled={locked} onClick={()=>release(null)}>إلغاء الجدولة</button></>:<>
 <label>النشر بتوقيت جهازك<input type="datetime-local" value={date} onChange={e=>when(e.target.value)}/></label>
 <button disabled={!date||locked} onClick={()=>release(new Date(date).toISOString())}>جدولة النشر</button>
 {data?.items[0]?.error&&<p>{data.items[0].error}</p>}</>}</div>}
 {form.payload.lesson_id&&<div><label>نسخ المسودة إلى درس آخر<select value={target} onChange={e=>{choose(e.target.value);created(null)}}>
 <option value="">اختاري الدرس</option>
 {books.map(b=><optgroup key={b.id} label={b.title+' · '+(b.period_label||'')}>{b.units?.flatMap(u=>u.lessons?.filter(l=>l.id!==form.payload.lesson_id).map(l=><option value={l.id} key={l.id}>{u.title} · {l.title}</option>))}</optgroup>)}</select></label>
 <button disabled={locked||!target||!!copy} onClick={()=>run(async()=>created(await copyToLesson(form,target)))}> إنشاء نسخة مستقلة</button>{copy&&<Link to={'/admin/content/'+copy.id}>فتح النسخة ←</Link>}</div>}
 </>}
 <h3>سجل النسخ</h3>
 <div className="mt-log">{data?.items.map(r=><p key={r.version}>#{r.version} · {names[r.action]} · {r.full_name||'—'} · {new Date(r.stamp).toLocaleString('ar')}
 {r.version!==form.version&&form.status!=='archived'&&<button disabled={locked} onClick={()=>run(async()=>restore(await readVersion(form.id,r.version)))}>استعادة كمسودة</button>}</p>)}</div></section>
}
