import { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../../shared/api/client.js';
import { request } from '../platform/infrastructure/client.js';
import { easternDigits as digits } from '../../shared/i18n/easternDigits.js';
import './insights.css';

const labels={assigned:'واجب مسند',tomorrow:'موعده غدًا',today:'موعده اليوم',overdue:'تجاوز الموعد',closed:'مادة غير متاحة',requests:'طلبات انضمام',submitted:'تسليمات هذا الأسبوع',finish:'اكتمل النشاط'};
const metrics={days:'أيام النشاط',starts:'محاولات بدأت',completions:'محاولات اكتملت',lessons:'دروس مكتملة',submitted:'تسليمات',assigned:'واجبات أُسندت',late:'تسليمات متأخرة'};
const date=iso=>digits(iso.split('-').reverse().join('/'));
function Week({weekly,teacher}){
  const {current,previous}=weekly;
  return <div>
    <p>من <bdi>{date(current.start)}</bdi> إلى <bdi>{date(current.end)}</bdi> بتوقيت القدس</p>
    <div className="wi-grid">{Object.entries(metrics).filter(([key])=>key in current).map(([key,label])=>
      <div key={key}><span>{label}</span><b>{digits(current[key])}</b>
        <small>السابقة {digits(previous[key])}</small>
      </div>)}</div>
    <small>المقارنة مع الأيام السبعة السابقة من <bdi>{date(previous.start)}</bdi> إلى <bdi>{date(previous.end)}</bdi>. {teacher?'يشمل التقرير الواجبات غير الملغاة في الشعب النشطة والتسليمات الفعلية فقط.':'تُحتسب أيام الأحداث التعليمية المحفوظة للمواد الحالية، ولا يدخل وقت الاتصال في الحساب.'}</small>
  </div>;
}

export default function Insights({teacher=false,childId,showNotices=false}){
  const path='/api/insights/'+(teacher?'teacher':childId?'children/'+childId:'student');
  const [data,setData]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  const [filter,setFilter]=useState(false),[limit,setLimit]=useState(6);
  const action=useRef(null);
  useEffect(()=>{
    let controller,writing=false;
    async function load(keys,manual=false){
      if(writing||(!manual&&document.visibilityState!=='visible'))return;
      controller?.abort();
      controller=new AbortController();
      const signal=controller.signal;
      const options=keys?{method:'POST',body:{keys},signal}:{signal};
      const url=keys?path+'/read':path;
      writing=Boolean(keys);
      if(manual)setBusy(true);
      try {
        const payload=await (teacher?request(url,{...options,teacher:true}):apiRequest(url,options));
        if(!signal.aborted){setData(payload);setError('');}
      } catch(e){
        if(!signal.aborted){setError(e.message);if(!keys)setData(null);}
      } finally {
        if(!signal.aborted){writing=false;setBusy(false);}
      }
    }
    action.current=keys=>load(keys,true);
    const refresh=()=>load();
    refresh();
    const timer=setInterval(refresh,300000);
    document.addEventListener('visibilitychange',refresh);
    window.addEventListener('online',refresh);
    window.addEventListener('wemath:studio-change',refresh);
    return ()=>{
      clearInterval(timer);controller?.abort();
      document.removeEventListener('visibilitychange',refresh);
      window.removeEventListener('online',refresh);
      window.removeEventListener('wemath:studio-change',refresh);
    };
  },[teacher,path]);
  const all=data?.notices||[],unread=all.filter(n=>!n.read);
  const visible=filter?unread:all;
  function jump(event,target) {
    if(!target.startsWith('#task-'))return;
    const task=document.getElementById(target.slice(1));
    event.preventDefault();
    if(task)task.scrollIntoView?.({block:'center'});
    else window.dispatchEvent(new CustomEvent('wemath:find-task',{detail:target.slice(1)}));
  }
  return <section className="wm-insights" aria-label="ملخص الأسبوع والتنبيهات">
    <div className="wi-heading"><h2>آخر ٧ أيام</h2><button disabled={busy} onClick={()=>action.current()}>تحديث الملخص</button></div>
    {error&&<p role="alert">{error}</p>}
    {!data&&!error&&<p role="status">جارٍ تحميل الملخص…</p>}
    {data&&<>
      <Week weekly={data.weekly} teacher={teacher}/>
      {data.tips.length>0&&<div className="wi-tips"><strong>خطوة مقترحة</strong>{data.tips.slice(0,3).map((tip,i)=><p key={i}>{tip}</p>)}</div>}
      <details open={showNotices || undefined}>
        <summary>التنبيهات <b>{digits(unread.length)} غير مقروءة</b></summary>
        <div className="wi-heading"><button aria-pressed={filter} onClick={()=>setFilter(!filter)}>{filter?'عرض الكل':'غير المقروء فقط'}</button>
          {unread.length>0&&<button disabled={busy} onClick={()=>action.current(unread.slice(0,200).map(n=>n.key))}>{unread.length>200?'تعليم أول ٢٠٠ كمقروءة':'تعليم الكل كمقروء'}</button>}</div>
        {!visible.length&&<p>لا توجد تنبيهات هنا حاليًا.</p>}
        {visible.slice(0,limit).map(n=><article className={'wi-event '+n.kind} key={n.key}>
          <div><strong>{labels[n.kind]} · {n.read?'مقروء':'جديد'}</strong>
            {n.target.startsWith('#')?<a href={n.target} onClick={e=>jump(e,n.target)}>{n.text}</a>:<Link to={n.target}>{n.text}</Link>}</div>
          {!n.read&&<button disabled={busy} onClick={()=>action.current([n.key])}>تمّت القراءة</button>}
        </article>)}
        {visible.length>limit&&<button onClick={()=>setLimit(limit+10)}>عرض المزيد</button>}
      </details>
    </>}
  </section>;
}
