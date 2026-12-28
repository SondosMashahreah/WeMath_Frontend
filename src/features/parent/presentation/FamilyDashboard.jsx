import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useRemote } from '../../../shared/api/useRemote.js';
import { childPath } from '../../../shared/routing/paths.js';
import { easternDigits as n } from '../../../shared/i18n/easternDigits.js';
import './family-dashboard.css';

const incomplete = c => !c.grade || ([11,12].includes(Number(c.grade)) && !c.track);
const grade = c => c.grade ? ['الصف '+n(c.grade),c.track].filter(Boolean).join(' · ') : 'الصف غير محدد';

function FetchState({result}) {
  if (result.loading) return <p role="status">جارٍ تحميل التقدّم…</p>;
  if (result.error) return <div role="alert"><p>{result.error.message}</p><button onClick={result.reload}>إعادة المحاولة</button></div>;
  return null;
}

function percentage(row){
 return row.published?n(Math.round(100*row.completed/row.published))+'٪':'لا مواد منشورة';
}
function Trend({rows}){
 const values=rows.filter(r=>r.max_score>0&&!r.ungraded).slice(0,12).reverse();
 if(!values.length)return null;
 const points=values.map((r,i)=>[values.length===1?170:36+i*286/(values.length-1),Math.round(100*r.score/r.max_score)]);
 const date=r=>new Date(r.recorded_at).toLocaleDateString('ar-PS');
 return <figure style={{margin:'1rem 0'}}><figcaption>تطوّر العلامات · آخر {n(values.length)} نتائج مكتملة التصحيح</figcaption>
 <svg viewBox="0 0 354 156" width="100%" style={{maxHeight:265}} dir="ltr" role="img" aria-label="العلامات بالنسبة المئوية من الأقدم إلى الأحدث">
 {[0,50,100].map(y=><g key={y}><text x="1" y={121-y} fontSize="10">{n(y)}٪</text><path stroke="#ddd5ca" d={'M30 '+(118-y)+'h308'}/></g>)}
 <polyline fill="none" stroke="#166356" strokeWidth="2" points={points.map(([x,y])=>x+','+(118-y)).join(' ')}/>
 {points.map(([x,y],i)=><g key={i}><circle fill="#ce6327" cx={x} cy={118-y} r="4"><title>{values[i].title} · {date(values[i])}</title></circle><text x={x} y={109-y} textAnchor="middle" fontSize="10">{n(y)}</text></g>)}
 <text x="30" y="145" fontSize="10">{date(values[0])}</text><text x="338" y="145" textAnchor="end" fontSize="10">{date(values.at(-1))}</text></svg></figure>
}
function Metrics({data}) {
  const pct = data.published ? Math.round(data.completed*100/data.published) : null;
  return <div className="fd-metrics">
    <div><b>{pct===null?'—':n(pct)+'٪'}</b>من المواد المنشورة</div>
    <div><b>{n(data.completed)} / {n(data.published)}</b>مواد مكتملة</div>
    <div><b>{n(data.days)}</b>أيام مسجّلة خلال ٣٠ يومًا</div>
  </div>;
}

function ChildCard({child}) {
  const result = useRemote(incomplete(child)?null:`/api/parents/children/${child.id}/learning?view=summary`);
  return <article className="fd-box">
    <small>{grade(child)}</small>
    <h2><Link aria-label={child.full_name} to={childPath(child.id)}>{child.full_name} ←</Link></h2>
    {incomplete(child)?<Link to={childPath(child.id,'edit')}>أكمل الصف والمسار لعرض التقرير</Link>:<>
      <FetchState result={result}/>
      {result.data && <><Metrics data={result.data}/></>}
    </>}
    <Link className="fd-action" to={childPath(child.id)}>الإحصائيات والنتائج ←</Link>
  </article>;
}

function Comparison({periods,rows=[]}) {
  const [days,setDays] = useState('7');
  const {current, previous} = periods[days];
  const date = iso => n(iso.split('-').reverse().join('/'));
  const average=period=>{
    const scores=rows.filter(r=>{
      const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Jerusalem'}).format(new Date(r.recorded_at));
      return r.max_score>0&&!r.ungraded&&day>=period.start&&day<=period.end;
    });
    return scores.length?n(Math.round(scores.reduce((sum,r)=>sum+100*r.score/r.max_score,0)/scores.length))+'٪':'لا نتائج مكتملة';
  };
  return <section className="fd-box">
    <h2>تغيّر النشاط بمرور الوقت</h2>
    <div className="fd-links">{['7','30'].map(value=><button key={value} aria-pressed={days===value} onClick={()=>setDays(value)}>{value==='7'?'آخر ٧ أيام':'آخر ٣٠ يومًا'}</button>)}</div>
    <p>الفترة الحالية من <bdi>{date(current.start)}</bdi> إلى <bdi>{date(current.end)}</bdi> بتوقيت القدس، مقارنةً بالفترة السابقة من <bdi>{date(previous.start)}</bdi> إلى <bdi>{date(previous.end)}</bdi>.</p>
    {Object.entries({days:'أيام فيها أحداث مسجّلة',starts:'محاولات بدأت',completions:'محاولات اكتملت',lessons:'دروس اكتملت'}).map(([key,label])=>
      <div className="fd-compare" key={key}><strong>{label}</strong>
        {[current,previous].map((period,i)=><div key={i}><span>{i?'السابقة':'الحالية'}</span><progress aria-label={label+(i?' السابقة':' الحالية')} max={Math.max(1,current[key],previous[key])} value={period[key]}/><b>{n(period[key])}</b></div>)}
      </div>)}
    <p>متوسط نتائج الاختبارات · الحالية {average(current)} · السابقة {average(previous)}</p>
    <small>تُحتسب المحاولات المتكررة هنا. في ملخص الإنجاز تُحتسب كل مادة مرة واحدة.</small>
  </section>;
}

function QuizHistory({rows}){
  const [count,show]=useState(5);
  return <>
    {rows.slice(0,count).map(r=><article key={r.id} className="fd-attempt">
      <strong>{r.title}</strong>
      {r.max_score>0?<bdi dir="ltr">{n(r.score)} / {n(r.max_score)}</bdi>:<span>دون علامة آلية</span>}
      <small>{new Date(r.recorded_at).toLocaleString('ar-PS',{timeZone:'Asia/Jerusalem',
        year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})}</small>
      {r.kind==='lesson_quiz'&&<small>{!r.max_score?'بانتظار التصحيح':
        r.ungraded===0?'اختبار درس · اكتمل التصحيح':'علامة جزئية · بانتظار التصحيح'}</small>}
    </article>)}
    {count<rows.length&&<button type="button" onClick={()=>show(count+5)}>عرض محاولات أقدم</button>}
  </>;
}

function ChildReport({child}){
  const base='/api/parents/children/'+child.id;
  const report=useRemote(incomplete(child)?null:base+'/learning');
  const results=useRemote(base+'/results');
  const data=report.data;
  const practice=data?[...data.review,...data.successful].filter(r=>!['worksheet','quiz'].includes(r.activity)).sort((a,b)=>b.at.localeCompare(a.at)):[];
  return <>
    <div className="fd-tools"><button onClick={()=>{report.reload();results.reload()}}>تحديث الإحصائيات</button>
      <button onClick={()=>window.print()}>طباعة التقرير</button></div>
    {incomplete(child)?<p>تظهر إحصائيات الدروس بعد تحديد الصف والمسار.</p>:<FetchState result={report}/>}
    {data&&<section className="fd-box fd-summary">
      <h2>إحصائيات التعلّم</h2><Metrics data={data}/>
      <p>الدروس المكتملة {n(data.lessons_completed)} من {n(data.lessons)} · وقت التفاعل التقريبي {n(Math.floor(data.seconds/60))} د و{n(data.seconds%60)} ث</p>
    </section>}
    <div className="fd-grid">
      <section className="fd-box"><h2>نتائج الاختبارات</h2>
        <FetchState result={results}/>
        {results.data&&!results.data.results.length&&<p>لا توجد نتائج مسجّلة بعد.</p>}
        {results.data&&<><Trend rows={results.data.results}/><QuizHistory rows={results.data.results}/></>}
      </section>
      {data&&<>
        <section className="fd-box"><h2>نتائج التدريبات</h2>
          {!practice.length&&<p>لا توجد تدريبات مصحّحة خارج الاختبارات.</p>}
          {practice.map((r,i)=><p key={i}>{r.title} · <bdi dir="ltr">{n(r.score)} / {n(r.maximum)}</bdi>
            <br/><small>{new Date(r.at).toLocaleDateString('ar-PS',{timeZone:'Asia/Jerusalem'})}</small></p>)}
        </section>
        <Comparison rows={results.data?.results} periods={data.periods}/>
        <section className="fd-box"><h2>الإنجاز حسب الوحدة</h2>
          {!data.units.length&&<p>لا توجد وحدات متاحة لهذا الصف.</p>}
          {data.units.map(unit=><details key={unit.id}><summary><strong>{unit.title}</strong> · {percentage(unit)}</summary> · {unit.period_label}
            <br/>{n(unit.lessons_completed)} من {n(unit.lessons)} دروس · {n(unit.completed)} من {n(unit.published)} مواد
            {unit.items?.map(l=><p key={l.id}>{l.title} · {percentage(l)}</p>)}</details>)}
        </section>
      </>}
    </div>
  </>;
}

export default function FamilyDashboard({childrenList,child,onBack}) {
  return <main className="family-dashboard" dir="rtl"><div className="fd-wrap">
    <header><b dir="ltr">WE MATH</b><nav className="fd-links">
      <Link to="/parent/account">حسابي والخروج</Link>
      {!child && childrenList.length<5 && <Link to="/parent/children/add">+ إضافة طفل</Link>}
      <button onClick={onBack}>{child?'جميع الأبناء':'الرئيسية'} ←</button>
    </nav></header>
    <div className="fd-hero"><span>{child?grade(child):'مساحة وليّ الأمر'}</span>
      <h1>{child?child.full_name:'رحلة أبنائي التعليمية'}</h1>
      <p>{child?'إحصائيات التعلّم ونتائج الاختبارات والتدريبات':'اختر اسم الطفل لعرض إحصائياته ونتائجه.'}</p>
    </div>
    {child && childrenList.length>1 && <nav className="fd-links fd-switch" aria-label="اختيار الطفل">
      {childrenList.map(c=><Link key={c.id} aria-current={child.id===c.id?'page':undefined} to={childPath(c.id)}>{c.full_name}</Link>)}
    </nav>}
    {child?<ChildReport key={child.id} child={child}/>:<div className="fd-grid">
      {childrenList.map(c=><ChildCard key={c.id} child={c}/>)}
      {!childrenList.length&&<section className="fd-box"><h2>إضافة طفل</h2><p>اربط حساب طفلك لعرض إحصائياته ونتائجه.</p></section>}
    </div>}
  </div></main>;
}
