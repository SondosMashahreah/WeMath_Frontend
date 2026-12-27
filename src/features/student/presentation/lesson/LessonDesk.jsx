import { useCallback, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { FiPieChart, FiRotateCcw, FiHome, FiBookOpen, FiBarChart2, FiAward, FiBell, FiUser, FiLayers, FiCheckSquare,
  FiClock, FiStar, FiFilm, FiFileText, FiEdit3, FiActivity, FiPlayCircle, FiHeadphones } from 'react-icons/fi';
import { useRemote } from '../../../../shared/api/useRemote.js';
import { easternDigits as digits } from '../../../../shared/i18n/easternDigits.js';
import { studentPath } from '../../../../shared/routing/paths.js';
import ActivityWorkspace from '../activity/ActivityWorkspace.jsx';
import { lessonItems, lessonProgress, lessonTiles as order, types } from './model.js';
import './desk.css';

const icons = {film:FiFilm, worksheet:FiFileText, class_activity:FiLayers, quiz:FiEdit3, activity:FiActivity, game:FiPlayCircle, story_video:FiHeadphones};

export function Header({name,state,title,panel}) {
  const {data}=useRemote('/api/insights/student');
  const unread=data?.notices?.filter(n=>!n.read).length;
  const location=useLocation();
  const {lessonId}=useParams();
  const tab=(id)=>{
    const params=new URLSearchParams(location.search);
    if(id) params.set('panel',id); else params.delete('panel');
    return {pathname:location.pathname,search:params.toString()};
  };
  const current=panel==='notices'?'stats':panel==='topics'?'units':panel||'lessons';
  const links=[
    ['home','الرئيسية',FiHome],['lessons','دروسي',FiBookOpen],
    ['units','التقدم',FiBarChart2],['achievements','الإنجازات',FiAward],
    ['resume','أكمل من حيث توقفت',FiRotateCcw],['stats','الإحصائيات',FiPieChart],
  ];
  return <>
    <header className="ld-top">
      <Link className="ld-brand" to="/" dir="ltr"><svg width="42" height="28" viewBox="0 0 44 28" aria-hidden="true"><path d="M5 7L15 21L22 9L29 21L39 7" fill="none" stroke="#fa821d" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round"/></svg>WE MATH</Link>
      <nav aria-label="تنقل الطالب">
        {links.map(([id,label,Icon])=><Link key={id}
          to={id==='home'?'/student':tab(id==='lessons'&&lessonId?null:id)}
          state={id==='home'?null:location.state}
          aria-current={current===id?'page':undefined}><Icon/>{label}</Link>)}
      </nav>
      <div className="ld-user">
        <Link to={tab("notices")} state={location.state} aria-label={digits('الإشعارات'+(unread?' · '+unread:''))}><FiBell/>{!!unread&&<i/>}</Link>
        <Link to="/student/account" state={{from:location.pathname+location.search}}><span>{name}</span><b><FiUser/></b></Link>
      </div>
    </header>
    {state&&<nav className="ld-crumb" aria-label="مسار الدرس">
      <Link to="/student" aria-label="الرئيسية"><FiHome/></Link>‹
      <Link to={studentPath({semester:state.semester})}>وحداتي</Link>‹<Link to={studentPath({...state,lesson:null})}>دروسي</Link>‹
      <Link to={studentPath(state)}>موارد الدرس</Link>‹<h1>{digits(title)}</h1>
    </nav>}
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

// Keep both API activity IDs and their independent attempt records in one tile.
const tile=id=>id==='class_activity'?'activity':id;

function Desk({lesson,state,activity,onVideoPlay,onComplete,saving}) {
  const navigate=useNavigate(), location=useLocation(), panel=useRef(null);
  const dashboard=useRemote('/api/learning/activities/dashboard');
  const [lastStats,setLastStats]=useState(null);
  const [rows,setRows]=useState(lesson.attempts || []);
  const items=lessonItems(lesson.resources);
  const {entries,cells,resume}=lessonProgress(items,rows);
  // Keep the viewed item stable when a save changes the recommendation.
  const [loaded]=useState(()=>lessonProgress(items,lesson.attempts || []));
  const active=activity || 'story_video';
  const current=tile(active);
  const requested=new URLSearchParams(location.search).get('resource');
  const options=entries.filter(e=>tile(e.activity)===current);
  const preferred=requested || loaded.resume(active)?.key;
  const selected=options.find(e=>e.activity===active && e.key===preferred);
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
  const defaults=order.slice(0,5).map(id=>id===current?"story_video":id);
  const slots=Array.isArray(savedSlots) && savedSlots.length===5 &&
    order.every(id=>id===current || savedSlots.includes(id))
    ? savedSlots : defaults;
  const activities=entries.filter(e=>tile(e.activity)==='activity');
  const mean=activities.length?Math.floor(activities.reduce((sum,e)=>sum+e.percent,0)/activities.length):null;
  function focusItem(){
    panel.current?.focus({preventScroll:true});
    panel.current?.scrollIntoView?.({block:'nearest'});
  }
  function open(id,entry){
    if(id===active && entry===selected){focusItem();return;}
    const path=studentPath({...state,activity:id});
    const search=entry ? '?resource='+encodeURIComponent(entry.key) : '';
    navigate(path+search,{state:{lessonSlots:slots.map(slot=>slot===tile(id)?current:slot)}});
  }
  const ActiveIcon=icons[active];
  const demo=lesson.resources.find(r=>r.id===active && r.demo);
  // Keep the URL and the progress record on the real classroom activity.
  if (active==='activity' && !requested && !resume('activity') && resume('class_activity')) {
    return <Navigate replace state={location.state} to={studentPath({...state,activity:'class_activity'})}/>;
  }
  return <div className="ld-grid">
    <nav className="ld-hive" aria-label="موارد الدرس">
      {slots.map(id=>{
        const value=id==='activity'?mean:cells[id], Icon=icons[id];
        const entry=resume(id) || (id==='activity'?resume('class_activity'):null);
        const hint=value===null?'غير منشور':digits(value+'٪');
        return <button key={id} className="ld-cell" data-empty={value===null} data-done={value===100}
          title={types[id]+' · '+hint} aria-label={types[id]+' · '+hint}
          style={{'--fill':(value||0)+'%'}} onClick={()=>open(entry?.activity||id,entry)}>
          <Icon/><span>{types[id]}</span>
        </button>;
      })}
    </nav>
    <div className="ld-column">
      <Stats data={data} error={dashboard.error} reload={refresh}/>
      <div className="ld-bar" aria-live="polite">
        <ActiveIcon/><strong>{types[active]}</strong>
        {cells[active]!==null && <span>{digits(cells[active]+'٪')}</span>}
      </div>
      <section className="ld-panel" ref={panel} tabIndex={-1} aria-label={types[active]}>
        {(options.length>1 || (!selected && options.length>0)) &&
          <div className="ld-caption"><label htmlFor="ld-resource">اختر المادة</label>
            <select id="ld-resource" value={selected?options.indexOf(selected):''}
              onChange={e=>{const entry=options[Number(e.target.value)];if(entry)open(entry.activity,entry);}}>
              {!selected&&<option disabled value="">اختر مادة</option>}
              {options.map((o,i)=><option key={o.activity+':'+o.key} value={i}>
                {current==='activity'?types[o.activity]:digits(i+1)} · {o.item.title}{o.done?' ✓':''}
              </option>)}
            </select>
          </div>}
        {selected ? <ActivityWorkspace inline key={active+':'+selected.key}
          onReceipt={receipt} onSaved={refresh} lessonId={state.lesson} activity={active} item={selected.item}
          onVideoPlay={()=>onVideoPlay(active)} onBack={()=>navigate(studentPath({...state,lesson:null}))}
          hasNext={!!next} onNext={()=>next&&open(next.activity,next)}/> :
          <div className="ld-empty" role="status"><ActiveIcon/>
            <h2>{requested?'هذه المادة غير متاحة حاليًا':'المحتوى المعتمد قادم'}</h2>
            <p>{demo?.text || 'اختر موردًا آخر من الخلايا أو ارجع إلى دروس الوحدة.'}</p>
            <Link to={studentPath(state)}>العودة إلى موارد الدرس</Link>
          </div>}
      </section>
      <footer className="ld-foot">
        <Link to={studentPath(state)}>موارد الدرس</Link>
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
      data?<Desk lesson={data} state={state} {...props}/>:<p role="status">جارٍ تحميل الدرس…</p>}
  </main>;
}
