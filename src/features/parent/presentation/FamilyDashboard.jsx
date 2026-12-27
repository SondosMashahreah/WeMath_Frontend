import Insights from '../../insights/Insights.jsx';
import { FamilySignals, Presence } from '../../insights/Presence.jsx';
import Tasks from '../../studio/Tasks.jsx';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useRemote } from '../../../shared/api/useRemote.js';
import { childPath, studentPath } from '../../../shared/routing/paths.js';
import { easternDigits as n } from '../../../shared/i18n/easternDigits.js';
import './family-dashboard.css';

const eventNames = { lesson:'فتح درسًا', visit:'عاد إلى الدرس', lesson_done:'أكمل الدرس', start:'بدأ نشاطًا', retry:'بدأ محاولة جديدة', finish:'أكمل النشاط' };
const status = { new:'لم يبدأ', started:'بدأ التعلّم', completed:'مكتمل' };
const formatter = new Intl.DateTimeFormat('ar-PS-u-nu-arab', { dateStyle:'medium', timeStyle:'short', timeZone:'Asia/Jerusalem' });
const incomplete = c => !c.grade || ([11,12].includes(Number(c.grade)) && !c.track);
const grade = c => c.grade ? ['الصف '+n(c.grade),c.track].filter(Boolean).join(' · ') : 'الصف غير محدد';

function preview(id, row) {
  const path = studentPath({ semester:row.book_id, unit:row.unit_id, lesson:row.lesson_id, activity:row.activity },childPath(id,'curriculum'));
  return row.resource_key ? path+'?resource='+encodeURIComponent(row.resource_key) : path;
}

function FetchState({result}) {
  if (result.loading) return <p role="status">جارٍ تحميل التقدّم…</p>;
  if (result.error) return <div role="alert"><p>{result.error.message}</p><button onClick={result.reload}>إعادة المحاولة</button></div>;
  return null;
}

function Latest({event}) {
  if (!event) return <p>ستظهر الحركة الأولى هنا عند فتح درس أو بدء نشاط.</p>;
  return <div className="fd-last"><strong>{eventNames[event.kind]} · {event.title}</strong>
    <div>{event.unit}{event.activity && ' / '+event.lesson}</div>
    <time dateTime={event.at}>{formatter.format(new Date(event.at))}</time></div>;
}

function Metrics({data}) {
  const pct = data.published ? Math.round(data.completed*100/data.published) : null;
  return <div className="fd-metrics">
    <div><b>{pct===null?'—':n(pct)+'٪'}</b>من المواد المنشورة</div>
    <div><b>{n(data.completed)} / {n(data.published)}</b>مواد مكتملة</div>
    <div><b>{n(data.days)}</b>أيام مسجّلة خلال ٣٠ يومًا</div>
  </div>;
}

function ChildCard({child,signal}) {
  const result = useRemote(incomplete(child)?null:`/api/parents/children/${child.id}/learning?view=summary`);
  return <article className="fd-box">
    <small>{grade(child)}</small><Presence value={signal}/>
    <h2><Link aria-label={child.full_name} to={childPath(child.id)}>{child.full_name} ←</Link></h2>
    {incomplete(child)?<Link to={childPath(child.id,'edit')}>أكمل الصف والمسار لعرض التقرير</Link>:<>
      <FetchState result={result}/>
      {result.data && <><Latest event={result.data.last}/><Metrics data={result.data}/></>}
    </>}
    <Link className="fd-action" to={childPath(child.id)}>عرض رحلة التعلّم ←</Link>
  </article>;
}

function Comparison({periods}) {
  const [days,setDays] = useState('7');
  const {current, previous} = periods[days];
  const date = iso => n(iso.split('-').reverse().join('/'));
  return <section className="fd-box">
    <h2>تغيّر النشاط بمرور الوقت</h2>
    <div className="fd-links">{['7','30'].map(value=><button key={value} aria-pressed={days===value} onClick={()=>setDays(value)}>{value==='7'?'آخر ٧ أيام':'آخر ٣٠ يومًا'}</button>)}</div>
    <p>الفترة الحالية من <bdi>{date(current.start)}</bdi> إلى <bdi>{date(current.end)}</bdi> بتوقيت القدس، مقارنةً بالفترة السابقة من <bdi>{date(previous.start)}</bdi> إلى <bdi>{date(previous.end)}</bdi>.</p>
    {Object.entries({days:'أيام فيها أحداث مسجّلة',starts:'محاولات بدأت',completions:'محاولات اكتملت',lessons:'دروس اكتملت'}).map(([key,label])=>
      <div className="fd-compare" key={key}><strong>{label}</strong>
        {[current,previous].map((period,i)=><div key={i}><span>{i?'السابقة':'الحالية'}</span><progress aria-label={label+(i?' السابقة':' الحالية')} max={Math.max(1,current[key],previous[key])} value={period[key]}/><b>{n(period[key])}</b></div>)}
      </div>)}
    <small>تُحتسب المحاولات المتكررة هنا. في ملخص الإنجاز تُحتسب كل مادة مرة واحدة.</small>
  </section>;
}

function Support({id,data}) {
  const focus = data.review[0] || data.last;
  const tip = !focus ? 'ابدؤوا بدرس قصير من الكتاب، ثم اطلبوا من الطفل وصف فكرة واحدة تعلّمها.' :
    data.review.length ? 'اختاروا مسألة من «'+focus.title+'». اطلبوا من الطفل شرح الخطوة الأصعب وتجربة أعداد أصغر، ثم عودوا للمسألة الأصلية.' :
    focus.activity==='game' ? 'في «'+focus.title+'»، اطلبوا منه تغيير قيمة واحدة وتوقّع النتيجة قبل التجربة، ثم تفسير الفرق.' :
    'اطلبوا من الطفل شرح فكرة من «'+focus.lesson+'» بكلماته ورسم مثال من الحياة اليومية.';
  return <section className="fd-box fd-support"><h2>كيف نساعده في البيت؟</h2><p>{tip}</p>
    {focus && <Link className="fd-action" to={preview(id,focus)}>معاينة مع الطفل ←</Link>}
    <h3>نتائج تدريبية حديثة</h3>
    {!data.review.length && !data.successful.length && <p>لا تتوفر نتائج تدريبية مصحّحة حاليًا.</p>}
    {[...data.review,...data.successful].map(row=><p key={row.resource_key}>
      {row.score===row.maximum?'نتيجة كاملة':'فرصة للمراجعة'} · <Link to={preview(id,row)}>{row.title}</Link> · {n(row.score)} / {n(row.maximum)}</p>)}
    <small>نستخدم آخر محاولة مصحّحة لكل مادة. النتيجة مؤشر للتدريب ولا تكفي للحكم على إتقان المهارة.</small>
    {!!data.goals.length && <details><summary>أهداف التعلّم في المنهاج</summary>{data.goals.map((g,i)=><p key={i}>{g.lesson_title} · {g.goal} — اكتمل {n(g.completed)} من {n(g.total)}</p>)}</details>}
  </section>;
}

function ChildReport({child}) {
  const id = child.id;
  const result = useRemote(incomplete(child)?null:`/api/parents/children/${id}/learning`);
  const {data} = result;
  return <>
    <nav className="fd-links" aria-label="إدارة حساب الطفل">
      {Object.entries({progress:'تقدّمه',results:'نتائجه',curriculum:'منهجه',edit:'بياناته',password:'كلمة المرور'}).map(([action,label])=>
        <Link key={action} aria-label={label} to={childPath(id,action==='curriculum' && incomplete(child)?'edit':action)}>{label}</Link>)}
    </nav>
    {incomplete(child)?<Link to={childPath(id,'edit')}>أكمل بيانات الصف والمسار لعرض التقرير</Link>:<FetchState result={result}/>}
    {data && <>
      <Insights childId={id}/>
      <Tasks childId={id}/>
      <div className="fd-tools"><button onClick={result.reload}>تحديث التقرير</button> <button onClick={()=>window.print()}>طباعة التقرير</button></div>
      <section className="fd-box fd-summary"><div><small>آخر حدث تعليمي مسجّل</small><Latest event={data.last}/></div><Metrics data={data}/>
        <p>الدروس المكتملة {n(data.lessons_completed)} من {n(data.lessons)} · وقت التفاعل التقريبي {n(Math.floor(data.seconds/60))} د و{n(data.seconds%60)} ث</p>
      </section>
      <div className="fd-grid">
        <Comparison periods={data.periods}/>
        <Support id={id} data={data}/>
        <section className="fd-box"><h2>التقدّم في الوحدات</h2>
          {!data.units.length && <p>لا توجد وحدات متاحة لهذا الصف حاليًا.</p>}
          {data.units.map(unit=><details key={unit.id}><summary>{unit.title} · {n(unit.lessons_completed)} من {n(unit.lessons)} دروس</summary>
            <small>{unit.book_title} · {unit.period_label}</small>
            <p>{unit.published?'المواد المكتملة '+n(unit.completed)+' من '+n(unit.published):'لم تُنشر مواد بعد'}</p>
            {unit.items.map(l=><p key={l.id}><Link to={preview(id,{book_id:unit.book_id,unit_id:unit.id,lesson_id:l.id})}>{l.title}</Link> · {status[l.status]}</p>)}
          </details>)}
        </section>
        <section id="family-history" className="fd-box"><h2>سجل الأنشطة</h2>
          {!data.history.length && <p>لا توجد أحداث مسجّلة بعد.</p>}
          <ol>{data.history.map((event,i)=><li key={i}><Link to={preview(id,event)}>{eventNames[event.kind]} · {event.title}</Link><br/><time dateTime={event.at}>{formatter.format(new Date(event.at))}</time></li>)}</ol>
        </section>
      </div>
      <p>يعرض السجل آخر ٢٠ حدثًا من بدايات الدروس والزيارات المسجّلة والمحاولات وإكمالها للمواد الحالية. يشمل الوقت محاولات المواد المتاحة عبر نسخها المختلفة. المعاينة لا تغيّر تقدّم الطفل.</p>
    </>}
  </>;
}

export default function FamilyDashboard({childrenList,child,onBack}) {
  return <main className="family-dashboard" dir="rtl"><div className="fd-wrap">
    <header><b dir="ltr">WE MATH</b><nav className="fd-links">
      <Link to={child?"/parent/materials?child_id="+child.id:"/parent/materials"}>محتوى الأهل</Link>
      {child && <Link to={"/parent/materials?module=parent_weekly&child_id="+child.id}>خطة الأسبوع</Link>}
      <Link to={child?childPath(child.id,"menu"):"/parent/menu"}>عرض الخلايا</Link>
      <Link to="/parent/account">حسابي والخروج</Link>
      {!child && childrenList.length<5 && <Link to="/parent/children/add">+ إضافة طفل</Link>}
      <button onClick={onBack}>{child?'جميع الأبناء':'الرئيسية'} ←</button>
    </nav></header>
    <div className="fd-hero"><span>{child?grade(child):'مساحة وليّ الأمر'}</span>
      <h1>{child?child.full_name:'رحلة أبنائي التعليمية'}</h1>
      <p>{child?'تابع التقدّم واختر فكرة لتجربتها معًا.':'اختر اسمًا للاطّلاع على الدروس والتدريبات واقتراحات الدعم في البيت.'}</p>
    </div>
    {child && childrenList.length>1 && <nav className="fd-links fd-switch" aria-label="اختيار الطفل">
      {childrenList.map(c=><Link key={c.id} aria-current={child.id===c.id?'page':undefined} to={childPath(c.id)}>{c.full_name}</Link>)}
    </nav>}
    <FamilySignals>{signals=>child?<><Presence value={signals[child.id]}/><ChildReport key={child.id} child={child}/></>:<div className="fd-grid">
      {childrenList.map(c=><ChildCard key={c.id} child={c} signal={signals[c.id]}/>)}
      {!childrenList.length && <section className="fd-box"><h2>ابدأ بربط حساب طفلك</h2><p>يمكنك ربط حساب موجود أو إنشاء حساب جديد.</p><Link className="fd-action" to="/parent/children/add">إضافة طفل ←</Link></section>}
    </div>}</FamilySignals>
  </div></main>;
}
