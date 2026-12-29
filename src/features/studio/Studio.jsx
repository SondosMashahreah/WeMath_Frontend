import {ask} from '../../shared/feedback/ActionDialog.jsx';
import PanelState from '../../shared/ux/PanelState.jsx';
import {teacherKinds,teacherPath} from "../platform/domain/teacherKinds.js";
import Insights from '../insights/Insights.jsx';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTeacher } from '../platform/application/teacherContext.js';
import { usePlatformData } from '../platform/application/usePlatformData.js';
import { request } from '../platform/infrastructure/client.js';
import { useCurriculum } from '../student/application/curriculumContext.js';
import PublishedItem from '../student/presentation/activity/PublishedItem.jsx';
import { Status } from './Tasks.jsx';
import './studio.css';

const kinds=teacherKinds;


function Overview({rooms,run}) {
  const {catalog,error,retry}=useCurriculum();
  const active=rooms.filter(r=>!r.archived);
  return <>
    <div className="st-stats">{[['شعب نشطة',active.length],['عضويات مقبولة',active.reduce((s,r)=>s+r.students,0)],['واجبات',active.reduce((s,r)=>s+r.tasks,0)],['طلبات انضمام',active.reduce((s,r)=>s+r.waiting,0)]].map(([label,count])=><div key={label}><b>{count}</b>{label}</div>)}</div>
    <section><h2>صفوفي</h2>
      <div className="st-grid">{rooms.map(r=><Link className="st-card" key={r.id} to={'/teachers/classes/'+r.id}>
        <small>{r.archived?'مؤرشفة · ':''}الصف {r.grade} {r.track} · {r.period}</small><h3>{r.name}</h3>{r.book}
        <p>{r.students} طلاب · {r.waiting} طلبات · {r.tasks} واجبات</p><strong>فتح الشعبة ←</strong>
      </Link>)}</div>
      {!rooms.length&&<p>أنشئ شعبة لكتاب محدد ثم شارك رمزها مع طلابك.</p>}
    </section>
    <section><h2>إنشاء شعبة</h2>
      {catalog?<form className="st-row" onSubmit={e=>{e.preventDefault();run('',Object.fromEntries(new FormData(e.currentTarget)),true);}}>
        <label>اسم الشعبة<input name="name" required minLength={2} maxLength={100} placeholder="مثال — السابع أ"/></label>
        <label>الصف والكتاب<select name="book_id" required defaultValue=""><option value="">اختر الكتاب</option>{catalog.books.map(b=><option key={b.id} value={b.id}>{b.grade} · {b.classification_label} {b.period_label} · {b.title}</option>)}</select></label>
        <button>إنشاء الشعبة</button></form>:error?<button onClick={retry}>إعادة تحميل المنهاج</button>:<p>تحميل الكتب…</p>}
    </section>
  </>;
}

function Roster({room,manage}) {
  return <section><h2>الطلاب والمجموعات</h2>
    <p>شارك هذا الرمز مع طلاب الشعبة. يرسل الطالب طلبه من «صفوفي وواجباتي» في لوحة الطالب.</p>
    <div className="st-row"><input aria-label="رمز الشعبة" readOnly dir="ltr" value={room.code} onFocus={e=>e.target.select()}/>
      <button onClick={async()=>await ask('تغيير الرمز يلغي الطلبات المعلّقة. متابعة؟')&&manage('rotate')}>تغيير الرمز</button></div>
    {!room.members.length&&<p>لا يوجد طلاب بعد.</p>}
    {room.members.map(m=><div key={m.id} className="st-row st-line">
      <strong>{m.name} <bdi>@{m.username}</bdi></strong>
      {!m.eligible?<span>تحقّق من الصف والمسار وحالة الحساب</span>:!m.approved?<button onClick={()=>manage('approve',{learner:m.id})}>قبول الطلب</button>:
        <form className="st-row" onSubmit={e=>{e.preventDefault();manage('group',{learner:m.id,team:e.currentTarget.elements.team.value});}}>
          <input name="team" aria-label={'مجموعة '+m.name} maxLength={60} defaultValue={m.team} placeholder="اسم المجموعة"/><button>حفظ المجموعة</button>
        </form>}
      <button onClick={async()=>await ask('إزالة الطالب تحذف تسليماته من هذه الشعبة. متابعة؟')&&manage('remove',{learner:m.id})}>{m.approved?'إزالة':'رفض'}</button>
    </div>)}
  </section>;
}

function Preview({room,lesson,item}) {
  const [open,setOpen]=useState(false);
  const query=new URLSearchParams({lesson,activity:item.activity,resource_key:item.resource_key,revision:item.revision});
  const {data,error,retry}=usePlatformData(open?'/api/studio/classes/'+room+'/preview?'+query:null,true);
  return <div>
    <button type="button" aria-expanded={open} onClick={()=>setOpen(!open)}>{open?'إغلاق المعاينة':'معاينة تجربة الطالب'}</button>
    {open&&(data?<PublishedItem worksheet={item.activity==='worksheet'} item={data} media={['film','story_video'].includes(item.activity)}/>:error?<p role="alert">{error.message}<button onClick={retry}>إعادة المحاولة</button></p>:<p>تحميل المعاينة…</p>)}
  </div>;
}

function Assign({room,run,manage}) {
  const [unit,setUnit]=useState(room.lessons[0]?.unit||''),[lessonId,setLesson]=useState(''),[index,setIndex]=useState(''),[ids,setIds]=useState([]);
  const lessons=room.lessons.filter(l=>l.unit===unit);
  const lesson=lessons.find(l=>l.id===lessonId)||lessons[0];
  const available=lesson?.items.filter(v=>Object.hasOwn(kinds,v.activity))||[];
  const item=available[index];
  const members=room.members.filter(m=>m.approved&&m.eligible);
  const teams=[...new Set(members.map(m=>m.team).filter(Boolean))];
  if(!lesson)return <section>لا توجد دروس في هذا الكتاب.</section>;
  const taught=room.taught.includes(lesson.id);
  const query=new URLSearchParams({grade:room.grade,book:room.book_id,lesson:lesson.id});
  function assign(e){
    e.preventDefault();
    const data=Object.fromEntries(new FormData(e.currentTarget));
    run('/tasks',{...data,learners:ids,lesson:lesson.id,activity:item.activity,revision:item.revision,resource_key:item.resource_key});
  }
  return <section><h2>دروسي وإسناد الأنشطة</h2>
    <div className="st-row">
      <label>الوحدة<select value={unit} onChange={e=>{setUnit(e.target.value);setLesson('');setIndex('');}}>{[...new Set(room.lessons.map(l=>l.unit))].map(u=><option key={u}>{u}</option>)}</select></label>
      <label>الدرس<select value={lesson.id} onChange={e=>{setLesson(e.target.value);setIndex('');}}>{lessons.map(l=><option value={l.id} key={l.id}>{room.taught.includes(l.id)?'✓ ':''}{l.title}</option>)}</select></label>
      <button onClick={()=>manage(taught?'undo':'taught',{lesson:lesson.id})}>{taught?'✓ تم التدريس · تراجع':'تحديد كدرس تم تدريسه'}</button>
    </div>
    <nav><Link to={'/teachers/plans/new?'+query}>تحضير الدرس</Link><Link to={'/teachers/assessments/new?'+query}>إنشاء اختبار</Link></nav>
    {!available.length?<p>لا توجد مادة منشورة هنا بعد. تظهر الأنشطة بعد اعتمادها ونشرها لهذا الدرس.</p>:
      <label>المادة المنشورة<select value={index} onChange={e=>setIndex(e.target.value)}><option value="">اختر النشاط</option>{available.map((v,i)=><option key={v.resource_key} value={i}>{kinds[v.activity]} · {v.title}</option>)}</select></label>}
    {item&&<div key={item.revision}>
      <Preview room={room.id} lesson={lesson.id} item={item}/>
      {!members.length?<p>اقبل طلبات الطلاب قبل الإسناد.</p>:<form onSubmit={assign}>
        <label>هدف التعلّم أو المهارة<input name="goal" required maxLength={500} defaultValue={item.goal}/></label>
        <label>تعليمات للطلاب<textarea name="instructions" maxLength={1000}/></label>
        <label>آخر يوم للتسليم بتوقيت القدس<input type="date" required name="due"/></label>
        <h3>المستلمون</h3>
        <div className="st-row"><button type="button" onClick={()=>setIds(members.map(m=>m.id))}>كل الشعبة</button>
          {teams.map(t=><button type="button" key={t} onClick={()=>setIds(members.filter(m=>m.team===t).map(m=>m.id))}>{t}</button>)}
          <button type="button" onClick={()=>setIds([])}>مسح الاختيار</button></div>
        <div className="st-row">{members.map(m=><label key={m.id}><input type="checkbox" checked={ids.includes(m.id)} onChange={e=>setIds(e.target.checked?[...ids,m.id]:ids.filter(i=>i!==m.id))}/>{m.name} <bdi>@{m.username}</bdi></label>)}</div>
        <button disabled={!ids.length}>إسناد النشاط إلى {ids.length} طلاب</button>
      </form>}
    </div>}
  </section>;
}

function Reports({room,run}) {
  return <>
    <section><h2>الواجبات والنتائج</h2>
      {!room.tasks.length&&<p>ستظهر التسليمات هنا بعد إسناد أول واجب.</p>}
      {room.tasks.map(task=>{
        const count=task.results.filter(r=>r.submitted).length;
        return <details key={task.id}><summary>{task.title} · {task.cancelled?'ملغى':!task.available?'تغيّرت المادة أو سُحبت':task.due} · سلّم {count} من {task.results.length}</summary>
          <p>{task.goal} · {task.instructions}</p>
          {task.results.length>0&&<progress aria-label="التسليم" value={count} max={task.results.length}/>}
          {task.results.map(r=><div key={r.learner} className="st-row st-line"><strong>{r.name}</strong><Status task={r}/></div>)}
          {!room.archived&&!task.cancelled&&<button onClick={async()=>await ask('سيتوقف التسليم ويختفي الواجب من لوحتَي الطالب والأهل. متابعة؟')&&run('/cancel/'+task.id,{})}>إلغاء الواجب</button>}
        </details>;
      })}
    </section>
    <section><h2>تقرير المهارات</h2><p>نسبة النقاط هي مجموع النقاط المحصّلة مقسومًا على النقاط الممكنة في التدريبات المصحّحة والمسلّمة فقط. إكمال الألعاب يُحتسب ضمن التسليم. تُستبعد الواجبات الملغاة.</p>
      {room.goals.map(g=><article key={g.goal} className="st-line"><h3>{g.goal}</h3>
        <p>{g.submitted} من {g.total} تسليمات · {g.maximum?Math.round(100*g.points/g.maximum)+'٪ من النقاط ('+g.points+' / '+g.maximum+')':'لا توجد درجات مصحّحة بعد'}</p>
        {g.maximum>0&&g.points<g.maximum&&<p>فرصة للمراجعة · ناقشوا مثالًا على «{g.goal}» ثم أسند تدريبًا إضافيًا للمجموعة التي تحتاجه.</p>}
      </article>)}
    </section>
  </>;
}

export default function Studio() {
  const {roomId}=useParams(),navigate=useNavigate(),{user}=useTeacher();
  const path='/api/studio/classes'+(roomId?'/'+encodeURIComponent(roomId):'');
  const {data,error,retry}=usePlatformData(path,true);
  const [busy,setBusy]=useState(false),[message,setMessage]=useState('');
  async function run(suffix,body,creating=false) {
    if(busy)return;
    setBusy(true);setMessage('');
    try {
      const result=await request(path+suffix,{teacher:true,method:'POST',body});
      if(creating)navigate('/teachers/classes/'+result.id);
      else {setMessage(suffix==='/tasks'?'تم إسناد الواجب':'تم حفظ التغيير');retry();}
    } catch(e){setMessage(e.message);}
    finally{setBusy(false);}
  }
  const manage=(action,values={})=>run('/manage',{action,...values});
  return <main className="st-page" dir="rtl"><div className="st-shell studio">
    <header><span>WE MATH · استوديو المعلّم</span><h1>{roomId?data?.name:'أهلًا '+user.full_name}</h1>
      <Link to="/teachers/account">حسابي والخروج</Link><Link to={roomId?'/teachers':'/'}>{roomId?'جميع الشعب':'الرئيسية'} ←</Link></header>
    <nav aria-label="مواد المعلّم">{Object.entries(teacherKinds).map(([id,label])=><Link key={id} to={teacherPath(id)}>{label}</Link>)}</nav>
    {error?<p role="alert">{error.message} <button onClick={retry}>إعادة المحاولة</button></p>:!data?<PanelState title="تحميل الاستوديو…"/>:null}
    {message&&<p className="st-message" role="status">{message}</p>}
    {!roomId&&<Insights teacher key={user.id}/>}
    {data&&<fieldset className="st-body" disabled={busy}>
      {!roomId?<Overview rooms={data.rooms} run={run}/>:<>
        <div className="st-row"><strong>الصف {data.grade} · {data.book} · {data.period} {data.track}</strong><button onClick={retry}>تحديث</button>
          <button onClick={async()=>await ask('يتغيّر رمز الشعبة وتُلغى الطلبات المعلّقة. الأرشفة توقف التسليم. متابعة؟')&&manage(data.archived?'restore':'archive')}>{data.archived?'استعادة الشعبة':'أرشفة الشعبة'}</button></div>
        {!data.archived&&<><Roster room={data} manage={manage}/><Assign room={data} run={run} manage={manage}/></>}
        <Reports room={data} run={run}/>
      </>}
    </fieldset>}
  </div></main>;
}
