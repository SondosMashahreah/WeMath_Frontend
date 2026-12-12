
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../../shared/api/client.js';
import { useRemote } from '../../shared/api/useRemote.js';
import { studentPath,childPath } from '../../shared/routing/paths.js';
import { westernDigits } from '../../shared/i18n/easternDigits.js';
import './studio.css';

const labels={done:'تم التسليم',late:'تسليم متأخر',pending:'بانتظار التسليم',overdue:'تأخّر التسليم',closed:'تغيّرت المادة أو سُحبت'};
export function Status({task}){
  return <span className={'st-status '+task.status}>{labels[task.status]}
    {task.result?.max_score?' · '+task.result.score+' / '+task.result.max_score:''}
    {task.submitted&&' · '+new Date(task.submitted).toLocaleString('ar-PS',{timeZone:'Asia/Jerusalem',dateStyle:'short',timeStyle:'short'})}</span>;
}

export default function Tasks({childId}) {
  const {data,error,reload}=useRemote('/api/studio/'+(childId?'children/'+childId:'mine'));
  const [invite,setInvite]=useState(null),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
  const pendingLink=useRef(null);
  useEffect(()=>{
    const find=e=>{pendingLink.current=e.detail;reload();};
    window.addEventListener('wemath:find-task',find);
    return ()=>window.removeEventListener('wemath:find-task',find);
  },[reload]);
  useEffect(()=>{
    if(!data||!pendingLink.current)return;
    const node=document.getElementById(pendingLink.current)||document.querySelector('.st-tasks');
    pendingLink.current=null;
    node?.scrollIntoView?.({block:'center'});
  },[data]);
  async function send(path,body,notice) {
    if(busy)return;
    setBusy(true);setMessage('');
    try {
      const result=await apiRequest('/api/studio/'+path,{method:'POST',body});
      if(path==='join/preview')setInvite({...result,code:body.code});
      else {window.dispatchEvent(new Event("wemath:studio-change"));setInvite(null);setMessage(notice);reload();}
    } catch(e){setMessage(e.message);}
    finally {setBusy(false);}
  }
  return <section className="studio st-tasks">
    <div className="st-row"><h2>{childId?'واجبات الطفل':'صفوفي وواجباتي'}</h2><button disabled={busy} onClick={reload}>تحديث</button></div>
    {error&&<p role="alert">{error.message}</p>}
    {message&&<p role="status">{message}</p>}
    {!data&&!error&&<p>تحميل الواجبات…</p>}
    {data&&<fieldset className="st-body" disabled={busy}>
      {!childId&&(!invite?<form className="st-row" onSubmit={e=>{
        e.preventDefault();send('join/preview',{code:westernDigits(e.currentTarget.elements.code.value.trim())});
      }}><label>رمز الشعبة<input dir="ltr" autoComplete="off" required name="code" maxLength={16} minLength={16}/></label><button>تحقّق من الرمز</button></form>:
      <div><h3>{invite.name} · {invite.teacher}</h3><p>{invite.book} · {invite.period}</p>
        <p>سيظهر اسمك واسم المستخدم للمعلّم. تصله نتائج الواجبات التي تختار تسليمها.</p>
        <button onClick={()=>send('join/request',{code:invite.code},'تم إرسال الطلب. حدّث الصفحة بعد موافقة المعلّم.')}>طلب الانضمام</button> <button onClick={()=>setInvite(null)}>إلغاء</button></div>)}
      {!childId&&data.rooms.map(r=><div className="st-row st-line" key={r.id}><strong>{r.name} · {r.teacher}</strong>
        <span>{r.archived?'مؤرشفة':!r.approved?'بانتظار الموافقة':r.active?'عضو':'راجع صفك ومسارك'}</span>
        <button onClick={()=>window.confirm('المغادرة تزيل تسليماتك من سجل هذه الشعبة. متابعة؟')&&send('leave/'+r.id,{},'تمت المغادرة')}>{r.approved?'مغادرة الشعبة':'سحب الطلب'}</button></div>)}
      {!data.tasks.length?<p>لا توجد واجبات مسندة حاليًا.</p>:<p>الموعد حتى نهاية اليوم بتوقيت القدس. يُسمح بالتسليم المتأخر.</p>}
      {data.tasks.map(t=>{
        const path=studentPath({semester:t.book_id,unit:t.unit_id,lesson:t.lesson,activity:t.activity},childId?childPath(childId,'curriculum'):'/student');
        return <article id={'task-'+t.id} key={t.id} className="st-line"><small>{t.room} · {t.teacher} · {t.due}</small><h3>{t.title}</h3>
          <Status task={t}/><p>{t.goal}</p><p>{t.instructions}</p>
          {t.available&&<Link to={path+'?resource='+encodeURIComponent(t.resource_key)}>{childId?'معاينة الواجب':'فتح النشاط'} ←</Link>}
          {!childId&&t.available&&!t.submitted&&(t.candidate?<div>
            <p>سترسل آخر محاولة مكتملة للمعلّم {t.candidate.max_score?'بنتيجة '+t.candidate.score+' / '+t.candidate.max_score:'كتسجيل مشاركة'}. التسليم نهائي.</p>
            <button onClick={()=>send('submit/'+t.id,{attempt:t.attempt},'تم تسليم الواجب')}>تسليم الواجب للمعلّم</button>
          </div>:<p>أكمل النشاط ثم ارجع لهذه اللوحة للتسليم. إذا أكملته قبل الإسناد، ابدأ محاولة جديدة.</p>)}
        </article>;
      })}
    </fieldset>}
  </section>;
}
