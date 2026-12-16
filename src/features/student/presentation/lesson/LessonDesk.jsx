import { useCallback, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { FiHome, FiBookOpen, FiBarChart2, FiAward, FiBell, FiUser, FiLayers, FiCheckSquare,
  FiClock, FiStar, FiFilm, FiFileText, FiEdit3, FiActivity, FiPlayCircle, FiHeadphones, FiCheck } from 'react-icons/fi';
import { useRemote } from '../../../../shared/api/useRemote.js';
import { easternDigits as digits } from '../../../../shared/i18n/easternDigits.js';
import { studentPath } from '../../../../shared/routing/paths.js';
import ActivityWorkspace from '../activity/ActivityWorkspace.jsx';
import { lessonItems, lessonProgress, types } from './model.js';
import './desk.css';

const icons = {film:FiFilm, worksheet:FiFileText, class_activity:FiLayers, quiz:FiEdit3, activity:FiActivity, game:FiPlayCircle, story_video:FiHeadphones};

function Header({name,state,title}) {
  const {data}=useRemote('/api/insights/student');
  const unread=data?.notices?.filter(n=>!n.read).length;
  const units=studentPath({semester:state.semester});
  const lessons=studentPath({...state,lesson:null});
  return <>
    <header className="ld-top">
      <Link className="ld-brand" to="/" dir="ltr"><svg width="42" height="28" viewBox="0 0 44 28" aria-hidden="true"><path d="M5 7L15 21L22 9L29 21L39 7" fill="none" stroke="#fa821d" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round"/></svg>WE MATH</Link>
      <nav aria-label="تنقل الطالب">
        <Link to="/student"><FiHome/>الرئيسية</Link>
        <Link to="/student/curriculum" aria-current="page"><FiBookOpen/>دروسي</Link>
        <Link to="/student#sd-units"><FiBarChart2/>التقدم</Link>
        <Link to="/student#sd-achievements"><FiAward/>الإنجازات</Link>
      </nav>
      <div className="ld-user">
        <Link to="/student#sd-notices" aria-label={digits('الإشعارات'+(unread?' · '+unread:''))}><FiBell/>{!!unread&&<i/>}</Link>
        <Link to="/student/account"><span>{name}</span><b><FiUser/></b></Link>
      </div>
    </header>
    <nav className="ld-crumb" aria-label="مسار الدرس">
      <Link to="/student" aria-label="مساحة تعلّمي"><FiHome/></Link>‹
      <Link to={units}>وحداتي</Link>‹<Link to={lessons}>دروسي</Link>‹
      <h1>{digits(title)}</h1>
    </nav>
  </>;
}

function Stats({data,error,reload}) {
  const summary=data?.summary;
  const values=summary ? [
    data.units.filter(u=>u.lessons>0 && u.lessons_completed===u.lessons).length,
    summary.lessons_completed, Math.floor(summary.active_seconds/60), summary.completed
  ] : [];
  return <section className="ld-stats" aria-label="ملخص التعلّم">
    {[[FiLayers,'وحدات أنجزتها'],[FiCheckSquare,'دروس أكملتها'],[FiClock,'دقائق تفاعلت بها'],[FiStar,'موارد أكملتها']].map(([Icon,label],i)=>
      <div key={label}><Icon/><strong>{digits(values[i]??'—')}</strong>{label}</div>)}
    {error&&<button onClick={reload}>تعذّر تحميل الإحصائيات، حاول مجددًا</button>}
  </section>;
}

function Desk({lesson,state,activity,name,onVideoPlay,onComplete,saving}) {
  const navigate=useNavigate(), location=useLocation(), switchRef=useRef(null), panel=useRef(null);
  const dashboard=useRemote('/api/learning/activities/dashboard');
  const [lastStats,setLastStats]=useState(null);
  const [rows,setRows]=useState(lesson.attempts || []);
  const items=lessonItems(lesson.resources);
  const {entries,cells,percent,resume}=lessonProgress(items,rows);
  // Keep the viewed item stable when a save changes the recommendation.
  const [loaded]=useState(()=>lessonProgress(items,lesson.attempts || []));
  const initial=loaded.resume();
  const active=activity || initial?.activity || 'film';
  const requested=new URLSearchParams(location.search).get('resource');
  const options=entries.filter(e=>e.activity===active);
  const preferred=requested || loaded.resume(active)?.key;
  const selected=options.find(e=>e.key===preferred);
  const next=options.find(e=>!e.done && e!==selected) || entries.find(e=>!e.done && e!==selected);
  const data=dashboard.data || lastStats;
  const finished=data?.units.find(u=>u.id===state.unit)?.items.find(i=>i.id===state.lesson)?.status==='completed';
  const receipt=useCallback(row=>{
    const {activity,resource_key,status,updated_at,percent}=row;
    setRows(old=>[{activity,resource_key,status,updated_at,percent},...old.filter(r=>
      r.activity!==activity || String(r.resource_key)!==String(resource_key))]);
  },[]);
  const refresh=()=>{if(dashboard.data)setLastStats(dashboard.data);dashboard.reload();};
  const savedSlots=location.state?.lessonSlots;
  const slots=Array.isArray(savedSlots) && savedSlots.length===Object.keys(types).length-1 &&
    Object.keys(types).every(id=>id===active || savedSlots.includes(id))
    ? savedSlots : Object.keys(types).filter(id=>id!==active);
  function focusItem(){
    panel.current?.focus({preventScroll:true});
    panel.current?.scrollIntoView?.({block:'nearest'});
  }
  function open(id,entry){
    if(id===active && entry===selected){focusItem();return;}
    const path=studentPath({...state,activity:id});
    const search=entry ? '?resource='+encodeURIComponent(entry.key) : '';
    const go=()=>navigate(path+search,{state:{lessonSlots:slots.map(slot=>slot===id?active:slot)}});
    if(switchRef.current)switchRef.current(go);else go();
  }
  const target=selected && !selected.done ? selected : resume();
  const ActiveIcon=icons[active];
  const message=percent===100 ? 'أحسنت يا '+name+'، أكملت الموارد' :
    selected && !selected.done ? 'أحسنت يا '+name+'، أكمل '+types[active] :
    target ? types[active]+' · تابع '+types[target.activity] : types[active]+' · بانتظار النشر';
  const demo=lesson.resources.find(r=>r.id===active && r.demo);
  return <div className="ld-grid">
    <nav className="ld-hive" aria-label="موارد الدرس">
      {slots.map(id=>{
        const value=cells[id], Icon=value===100?FiCheck:icons[id];
        const hint=value===null?'غير منشور':digits(value+'٪');
        return <button key={id} className="ld-cell" data-empty={value===null} data-done={value===100}
          title={types[id]+' · '+hint} aria-label={types[id]+' · '+hint}
          style={{'--fill':(value||0)+'%'}} onClick={()=>open(id,resume(id))}>
          <Icon/><span>{types[id]}</span>
        </button>;
      })}
    </nav>
    <div className="ld-column">
      <Stats data={data} error={dashboard.error} reload={refresh}/>
      <button className="ld-bar" style={{'--fill':(percent||0)+'%'}}
        onClick={()=>!target || (percent===100 && selected) ? focusItem() : open(target.activity,target)}
        aria-label={digits(types[active]+'، تقدّم الدرس '+(percent===null?'غير متاح':percent+'٪')+'، '+message)}>
        <span>{percent===null?'—':digits(percent+'٪')}</span>
        <strong>{message}</strong><ActiveIcon/>
      </button>
      <section className="ld-panel" ref={panel} tabIndex={-1} aria-label={types[active]}>
        <div className="ld-caption"><strong>{types[active]}</strong>
          <span aria-live="polite">{cells[active]!==null && digits(cells[active]+'٪')}</span>
          {options.length>1&&<select aria-label="المادة داخل النشاط" value={selected?.key||''}
            onChange={e=>open(active,options.find(o=>o.key===e.target.value))}>
            {!selected&&<option value="">اختر مادة</option>}
            {options.map((o,i)=><option key={o.key} value={o.key}>{digits(i+1)} · {o.item.title}{o.done?' ✓':''}</option>)}
          </select>}
        </div>
        {selected ? <ActivityWorkspace inline switchRef={switchRef} key={active+':'+selected.key}
          onReceipt={receipt} onSaved={refresh} lessonId={state.lesson} activity={active} item={selected.item}
          onVideoPlay={()=>onVideoPlay(active)} onBack={()=>navigate(studentPath({...state,lesson:null}))}
          hasNext={!!next} onNext={()=>next&&open(next.activity,next)}/> :
          <div className="ld-empty" role="status"><ActiveIcon/>
            <h2>{requested?'هذه المادة غير متاحة حاليًا':'المحتوى المعتمد قادم'}</h2>
            <p>{demo?.text || 'اختر موردًا آخر من الخلايا أو ارجع إلى دروس الوحدة.'}</p>
            <Link to={studentPath({...state,lesson:null})}>العودة إلى دروسي</Link>
          </div>}
      </section>
      <footer className="ld-foot">
        <Link to={studentPath({...state,lesson:null})}>دروس الوحدة</Link>
        {finished ? <strong>أنهيت الدرس ✓</strong> :
          <button disabled={saving} onClick={async()=>{if(await onComplete())refresh();}}>أنهيت الدرس ✓</button>}
      </footer>
    </div>
  </div>;
}

export default function LessonDesk({profile,state,title,...props}){
  const name=(profile.full_name||profile.username||'طالب').trim().split(/\s+/)[0];
  const {data,error,reload}=useRemote('/api/learning/lessons/'+encodeURIComponent(state.lesson));
  return <main dir="rtl" className="lesson-desk">
    <Header name={name} state={state} title={data?.title||title}/>
    {error?<div className="ld-empty" role="alert">{error.message}<button onClick={reload}>إعادة المحاولة</button></div>:
      data?<Desk lesson={data} state={state} name={name} {...props}/>:<p role="status">جارٍ تحميل الدرس…</p>}
  </main>;
}
