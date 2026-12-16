import Insights from '../../../insights/Insights.jsx';
import Tasks from '../../../studio/Tasks.jsx';
import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useRemote } from '../../../../shared/api/useRemote.js';
import { easternDigits } from '../../../../shared/i18n/easternDigits.js';
import ContentWorkspace from '../../../../shared/presentation/ContentWorkspace.jsx';
import './dashboard.css';
const labels={game:'مختبر ولعبة',quiz:'اختبار تدريبي',class_activity:'نشاط صفي',worksheet:'ورقة عمل',film:'فيديو',story_video:'قصة',activity:'نشاط'};
function activityLink(row){return `/student/books/${encodeURIComponent(row.book_id)}/units/${encodeURIComponent(row.unit_id)}/lessons/${encodeURIComponent(row.lesson_id)}/activities/${encodeURIComponent(row.activity)}?resource=${encodeURIComponent(row.resource_key)}`;}
function date(value){if(!value)return '';const d=new Date(value);return Number.isNaN(d.getTime())?'':new Intl.DateTimeFormat('ar-PS-u-nu-arab',{dateStyle:'medium',timeZone:'Asia/Jerusalem'}).format(d);}
function Card({row,completed=false}){return <article className="sd-resource"><span className="sd-tag">{labels[row.activity]||'نشاط'}</span><h3>{row.title}</h3><p>{row.lesson_title}</p>{row.status==='updated'&&<p>حدّث المعلم المادة؛ ستبدأ محاولة على النسخة الجديدة.</p>}{completed&&<><small>{date(row.updated_at)}</small>{row.result?.kind==='practice'&&<p>نتيجة تدريبية: {easternDigits(row.result.score)} / {easternDigits(row.result.max_score)}</p>}</>}<Link to={activityLink(row)}>{completed?'فتح النشاط':row.status==='new'?'ابدأ النشاط':'تابع من حيث توقفت'} ←</Link></article>;}
function Empty({children}){return <p className="sd-empty">{children}</p>;}
export default function StudentDashboard({profile,onHome}){
 const {data,loading,error,reload}=useRemote('/api/learning/activities/dashboard');
 const {hash}=useLocation();
 useEffect(()=>{
   if(!data || !['#sd-units','#sd-achievements','#sd-notices'].includes(hash))return;
   const section=document.getElementById(hash.slice(1));
   if(!section)return;
   const reveal=()=>{
     const details=section.querySelector('details');
     if(details && hash==='#sd-notices')details.open=true;
     (hash==='#sd-notices' && details || section).scrollIntoView?.({block:'start'});
     return details;
   };
   if(!reveal() && hash==='#sd-notices'){
     const observer=new MutationObserver(()=>{if(reveal())observer.disconnect();});
     observer.observe(section,{childList:true,subtree:true});
     return ()=>observer.disconnect();
   }
 },[hash,data]);
 return <ContentWorkspace role="مساحة تعلّمي" title={`أهلًا ${profile.full_name || profile.username}`} subtitle="خطوة صغيرة اليوم، وفهم أعمق كل يوم." onBack={onHome} note="إنجازك يعكس ما أكملته من الأنشطة، ولا يعني وحده إتقان المهارة." navigation={<nav className="sd-nav" aria-label="روابط لوحة الطالب"><Link to="/student/curriculum">المنهاج والكتب ↗</Link><a href="#sd-resume">أكمل تعلّمي</a><a href="#sd-units">تقدّمي في المنهاج</a><a href="#sd-achievements">إنجازاتي</a><a href="#sd-topics">مهاراتي وأهداف التعلّم</a><Link to="/student/account">حسابي</Link></nav>}>
  <div className="student-dashboard">
   <nav className="sd-mobile" aria-label="اختصارات الطالب"><Link to="/student/curriculum">المنهاج والكتب</Link><Link to="/student/account">حسابي والخروج</Link></nav>
   {loading&&<p role="status">جارٍ تحميل تقدمك…</p>}
   {error&&<section className="sd-error" role="alert"><h2>تعذّر تحميل سجل التعلّم</h2><p>{error.message}</p><button onClick={reload}>إعادة المحاولة</button><Link to="/student/curriculum">افتح المنهاج والكتب</Link></section>}
   {data&&<>
    <section className="sd-hero"><div><span>WE MATH / رحلتي التعليمية</span><h2>جاهز للاكتشاف التالي؟</h2><p>الصف {easternDigits(data.grade)}{data.track?` · ${data.track}`:''}</p><Link to={data.resume[0]?activityLink(data.resume[0]):'/student/curriculum'}>{data.resume.length?'أكمل نشاطك الأخير ←':'استكشف منهاجك ←'}</Link></div><div className="sd-orbit" aria-hidden="true"><span>π</span><span>×</span><span>½</span><b>✦</b></div></section>
    <section className="sd-stats" aria-label="ملخص تقدمي">{[[data.summary.completed,'مواد أكملتها'],[data.summary.in_progress,'مواد أتابعها'],[data.summary.lessons_completed,'دروس سجلت إكمالها'],[Math.floor(data.summary.active_seconds/60),'دقائق تفاعل تقريبية']].map(([value,label])=><div key={label}><strong>{easternDigits(value)}</strong><span>{label}</span></div>)}</section>
    <p className="sd-note">الإحصاءات تخص المحتوى المنشور المتاح في صفك ومسارك الحالي. إعادة المحاولة لا تُضاعف عدد المواد المكتملة. الوقت يشمل محاولاتك لهذه المواد.</p>
    <div id="sd-notices"><Insights key={profile.id}/></div>
    <Tasks/>
    <section id="sd-resume" className="sd-section"><header><span>٠١ / خطوتك التالية</span><h2>أكمل من حيث توقفت</h2></header>{data.resume.length?<div className="sd-grid">{data.resume.map(row=><Card key={`${row.activity}-${row.resource_key}`} row={row}/>)}</div>:<Empty>لا يوجد نشاط غير مكتمل حاليًا. اختر مادة من منهاجك وابدأ رحلتك.</Empty>}</section>
    <section id="sd-units" className="sd-section"><header><span>٠٢ / خريطة التعلّم</span><h2>تقدّمي في الوحدات</h2></header>{data.units.length?<div className="sd-grid">{data.units.map(unit=><article className="sd-unit" key={unit.id}><small>{unit.book_title} · {unit.period_label}</small><h3>{unit.title}</h3>{unit.published?<><progress aria-label={`المواد المكتملة في ${unit.title}`} max={unit.published} value={unit.completed}/><p>{easternDigits(unit.completed)} من {easternDigits(unit.published)} مادة منشورة مكتملة</p></>:<p>لم تُنشر مواد تفاعلية لهذه الوحدة بعد.</p>}<small>الدروس التي سجلت إكمالها: {easternDigits(unit.lessons_completed)} من {easternDigits(unit.lessons)}</small><Link to={`/student/books/${encodeURIComponent(unit.book_id)}/units/${encodeURIComponent(unit.id)}`}>افتح الوحدة ←</Link>
        <details><summary>تفاصيل الدروس</summary>{unit.items.map(lesson=><Link key={lesson.id} to={`/student/books/${encodeURIComponent(unit.book_id)}/units/${encodeURIComponent(unit.id)}/lessons/${encodeURIComponent(lesson.id)}`}>{lesson.title} · {{completed:'مكتمل',started:'بدأته',new:'لم تبدأه'}[lesson.status]}</Link>)}</details></article>)}</div>:<Empty>لا يوجد منهاج متاح لهذا الصف حاليًا.</Empty>}</section>
    <section id="sd-achievements" className="sd-section"><header><span>٠٣ / خطوات أنجزتها</span><h2>آخر إنجازاتي</h2></header>{data.achievements.length?<div className="sd-grid">{data.achievements.map(row=><Card key={`${row.activity}-${row.resource_key}`} row={row} completed/>)}</div>:<Empty>ستظهر هنا الأنشطة بعد تسجيل إكمالها. خذ وقتك في التجربة والفهم.</Empty>}</section>
    <section id="sd-topics" className="sd-section"><header><span>٠٤ / أفهم وأتدرّب</span><h2>مهاراتي وأهداف التعلّم</h2></header><p className="sd-note">هذه أهداف كتبها المعلم، وليست تقييمًا لمهاراتك أو نسبة إتقان.</p>{data.topics.length?<ul className="sd-topics">{data.topics.map((topic,i)=><li key={i}><div><strong>{topic.goal}</strong><p>{topic.lesson_title}</p></div><span>{easternDigits(topic.completed)} / {easternDigits(topic.total)} مواد مكتملة</span></li>)}</ul>:<Empty>ستظهر أهداف التعلّم عندما يضيفها المعلم إلى الأنشطة المنشورة.</Empty>}</section>
    <section className="sd-section"><header><span>٠٥ / جرّب شيئًا جديدًا</span><h2>أنشطتي القادمة · مقترحات من منهاجي</h2></header><p className="sd-note">مواد لم تبدأها بعد؛ ليست واجبات مسندة ولا تحمل مواعيد تسليم.</p>{data.suggested.length?<div className="sd-grid">{data.suggested.map(row=><Card key={`${row.activity}-${row.resource_key}`} row={row}/>)}</div>:<Empty>لا توجد مواد جديدة مقترحة الآن. يمكنك مراجعة نشاط سابق أو استكشاف الكتب.</Empty>}</section>
   </>}
  </div>
 </ContentWorkspace>;
}
