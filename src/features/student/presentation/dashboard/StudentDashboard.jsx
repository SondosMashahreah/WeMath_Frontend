import PanelState from '../../../../shared/ux/PanelState.jsx';
import Insights from '../../../insights/Insights.jsx';
import Tasks from '../../../studio/Tasks.jsx';
import { Header } from '../lesson/LessonDesk.jsx';
import { Link, useLocation } from 'react-router-dom';
import { useRemote } from '../../../../shared/api/useRemote.js';
import { easternDigits } from '../../../../shared/i18n/easternDigits.js';

import './dashboard.css';
const labels={game:'مختبر ولعبة',quiz:'اختبار تدريبي',worksheet:'ورقة عمل',film:'فيديو',story_video:'قصة',activity:'نشاط'};
function activityLink(row){return `/student/books/${encodeURIComponent(row.book_id)}/units/${encodeURIComponent(row.unit_id)}/lessons/${encodeURIComponent(row.lesson_id)}/activities/${encodeURIComponent(row.activity)}?resource=${encodeURIComponent(row.resource_key)}`;}
function date(value){if(!value)return '';const d=new Date(value);return Number.isNaN(d.getTime())?'':new Intl.DateTimeFormat('ar-PS-u-nu-arab',{dateStyle:'medium',timeZone:'Asia/Jerusalem'}).format(d);}
function Card({row,completed=false}){return <article className="sd-resource"><span className="sd-tag">{labels[row.activity]||'نشاط'}</span><h3>{row.title}</h3><p>{row.lesson_title}</p>{row.status==='updated'&&<p>حدّث المعلم المادة؛ ستبدأ محاولة على النسخة الجديدة.</p>}{completed&&<><small>{date(row.updated_at)}</small>{row.activity!=='worksheet'&&row.result?.kind==='practice'&&<p>نتيجة تدريبية: {easternDigits(row.result.score)} / {easternDigits(row.result.max_score)}</p>}</>}<Link to={activityLink(row)}>{completed?'فتح النشاط':row.status==='new'?'ابدأ النشاط':'تابع من حيث توقفت'} ←</Link></article>;}
function Empty({children}){return <p className="sd-empty">{children}</p>;}
import {useState} from 'react';
function History(){
 const [offset,set]=useState(0);
 const {data,error,loading}=useRemote('/api/learning/activities/history?offset='+offset);
 return <details className="sd-section"><summary>سجل المحاولات والنتائج</summary>
 {loading?'جاري التحميل…':error?.message}
 {data?.items.map(r=><p key={r.id}><b>{r.title}</b> · {date(r.started_at)} · {new Date(r.started_at).toLocaleTimeString('ar-PS')}
  {' · '}{r.status==='completed'?'مكتملة':'قيد العمل'} {r.result?.max_score>0&&<bdi dir="ltr">{easternDigits(r.result.score)} / {easternDigits(r.result.max_score)}</bdi>}
  {!!r.result?.ungraded&&' · بانتظار التصحيح'}</p>)}
 {data&&!data.items.length&&'لا توجد محاولات بعد'}
 {offset>0&&<button onClick={()=>set(offset-30)}>الأحدث</button>}
 {data?.more&&<button onClick={()=>set(offset+30)}>الأقدم</button>}</details>
}
export default function StudentDashboard({profile,panel}){
 const location=useLocation();
 const topics=new URLSearchParams(location.search);
 topics.set('panel','topics');
 const stats=panel==='stats'||panel==='notices';
 const {data,loading,error,reload}=useRemote(stats?null:'/api/learning/activities/dashboard');
 const name=(profile.full_name||profile.username||'طالب').trim().split(/\s+/)[0];
 return <main className="lesson-desk" dir="rtl">
  <Header name={name} panel={panel}/>
  <div className="student-dashboard sd-tab">
   {panel!=='notices'&&<History/>}
   {stats&&<><Insights key={profile.id} showNotices={panel==='notices'}/><Tasks/></>}
   {loading&&<PanelState title="جارٍ تحميل تقدمك…"/>}
   {error&&<section className="sd-error" role="alert"><h2>تعذّر تحميل سجل التعلّم</h2><p>{error.message}</p><button onClick={reload}>إعادة المحاولة</button><Link to="/student/curriculum">افتح المنهاج والكتب</Link></section>}
   {data&&<>
    {panel==='lessons'&&<section className="sd-section">
      <header><h2>دروسي</h2></header>
      <div className="sd-grid">{data.units.map(unit=><article key={unit.id} className="sd-unit">
        <small>{unit.book_title} · {unit.period_label}</small><h3>{unit.title}</h3>
        {unit.items.map(row=><Link key={row.id} to={`/student/books/${encodeURIComponent(unit.book_id)}/units/${encodeURIComponent(unit.id)}/lessons/${encodeURIComponent(row.id)}`}>{row.title} ←</Link>)}
      </article>)}</div>
      {!data.units.length&&<Empty>لا توجد دروس منشورة بعد.</Empty>}
    </section>}
    {panel==='resume'&&<section id="sd-resume" className="sd-section"><header><span>٠١ / خطوتك التالية</span><h2>أكمل من حيث توقفت</h2></header>{data.resume.length?<div className="sd-grid">{data.resume.map(row=><Card key={`${row.activity}-${row.resource_key}`} row={row}/>)}</div>:<Empty>لا يوجد نشاط غير مكتمل حاليًا. اختر مادة من منهاجك وابدأ رحلتك.</Empty>}</section>}
    {panel==='units'&&<section id="sd-units" className="sd-section"><header><span>٠٢ / خريطة التعلّم</span><h2>تقدّمي في الوحدات</h2></header>{data.units.length?<div className="sd-grid">{data.units.map(unit=><article className="sd-unit" key={unit.id}><small>{unit.book_title} · {unit.period_label}</small><h3>{unit.title}</h3>{unit.published?<><progress aria-label={`المواد المكتملة في ${unit.title}`} max={unit.published} value={unit.completed}/><p>{easternDigits(unit.completed)} من {easternDigits(unit.published)} مادة منشورة مكتملة</p></>:<p>لم تُنشر مواد تفاعلية لهذه الوحدة بعد.</p>}<small>الدروس التي سجلت إكمالها: {easternDigits(unit.lessons_completed)} من {easternDigits(unit.lessons)}</small><Link to={`/student/books/${encodeURIComponent(unit.book_id)}/units/${encodeURIComponent(unit.id)}`}>افتح الوحدة ←</Link>
        <details><summary>تفاصيل الدروس</summary>{unit.items.map(lesson=><Link key={lesson.id} to={`/student/books/${encodeURIComponent(unit.book_id)}/units/${encodeURIComponent(unit.id)}/lessons/${encodeURIComponent(lesson.id)}`}>{lesson.title} · {{completed:'مكتمل',started:'بدأته',new:'لم تبدأه'}[lesson.status]}</Link>)}</details></article>)}</div>:<Empty>لا يوجد منهاج متاح لهذا الصف حاليًا.</Empty>}</section>}
    {panel==='achievements'&&<section id="sd-achievements" className="sd-section"><header><span>٠٣ / خطوات أنجزتها</span><h2>آخر إنجازاتي</h2></header>{data.achievements.length?<div className="sd-grid">{data.achievements.map(row=><Card key={`${row.activity}-${row.resource_key}`} row={row} completed/>)}</div>:<Empty>ستظهر هنا الأنشطة بعد تسجيل إكمالها. خذ وقتك في التجربة والفهم.</Empty>}</section>}
    {panel==='units'&&<Link className="sd-more" to={{search:topics.toString()}} state={location.state}>مهاراتي وأهداف التعلّم ←</Link>}
    {panel==='topics'&&<section id="sd-topics" className="sd-section"><header><span>٠٤ / أفهم وأتدرّب</span><h2>مهاراتي وأهداف التعلّم</h2></header><p className="sd-note">هذه أهداف كتبها المعلم، وليست تقييمًا لمهاراتك أو نسبة إتقان.</p>{data.topics.length?<ul className="sd-topics">{data.topics.map((topic,i)=><li key={i}><div><strong>{topic.goal}</strong><p>{topic.lesson_title}</p></div><span>{easternDigits(topic.completed)} / {easternDigits(topic.total)} مواد مكتملة</span></li>)}</ul>:<Empty>ستظهر أهداف التعلّم عندما يضيفها المعلم إلى الأنشطة المنشورة.</Empty>}</section>}
    {panel==='topics'&&<section className="sd-section"><header><span>٠٥ / جرّب شيئًا جديدًا</span><h2>أنشطتي القادمة · مقترحات من منهاجي</h2></header><p className="sd-note">مواد لم تبدأها بعد؛ ليست واجبات مسندة ولا تحمل مواعيد تسليم.</p>{data.suggested.length?<div className="sd-grid">{data.suggested.map(row=><Card key={`${row.activity}-${row.resource_key}`} row={row}/>)}</div>:<Empty>لا توجد مواد جديدة مقترحة الآن. يمكنك مراجعة نشاط سابق أو استكشاف الكتب.</Empty>}</section>}
   </>}
  </div>
 </main>;
}
