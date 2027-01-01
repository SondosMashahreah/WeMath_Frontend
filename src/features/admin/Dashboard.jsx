import HealthPanel from "./HealthPanel.jsx";
import PanelState from '../../shared/ux/PanelState.jsx';
import { useState, useId } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { FiActivity, FiBookOpen, FiCalendar, FiCheckCircle, FiFolder, FiGrid, FiHeart, FiLayers, FiMessageCircle, FiStar, FiUsers, FiAward, FiUserCheck, FiArrowLeft, FiClipboard } from 'react-icons/fi';
import { useCmsData } from './useCmsData.js';

const areas = {
  students:['الطلاب','الدروس وأوراق العمل والأنشطة والألعاب',FiBookOpen],
  teachers:['المعلّمون','دفتر التحضير وأوراق العمل والاختبارات ومواد الدروس',FiUserCheck],
  workshops:['الورشات','المواعيد والتقويم والتسجيل',FiCalendar],
  competitions:['المسابقات','المسابقات المحلية والعالمية والنتائج',FiAward],
  initiatives:['المبادرات وقصص النجاح','مبادرات المدارس والمعلمين والطلاب',FiStar],
  assistant:['المساعد الذكي','إرشادات استخدام Algo والأسئلة الشائعة',FiMessageCircle],
};
export function SideMenu({me}) {
  const path=useLocation().pathname.replace(/\/+$/,'').split('/')[2]||'';
  const active=!me.is_admin?path:path==='workspaces'?'team':['','team','accounts','audit','coverage'].includes(path)?path:'manage';
  const links=me.is_admin ? [['','نظرة عامة',FiGrid],['accounts','المستخدمون والحسابات',FiUsers],['manage','إدارة المحتوى',FiFolder],['coverage','خريطة اكتمال المحتوى',FiCheckCircle],['team','الفِرق والصلاحيات',FiLayers],['audit','سجل العمليات',FiActivity]]
    : [['','محتوى المنصة',FiFolder],...(me.workspaces.some(w=>w.modules.includes('workshops')) ? [['workshops','إدارة الورشات',FiCalendar]] : []),...(me.workspaces.some(w=>w.modules.includes('quiz')) ? [['exam-bank','بنك الاختبارات',FiClipboard]] : [])];
  return <nav aria-label="إدارة المنصة">{links.map(([path,label,Icon])=>
    <NavLink className={active===path?'active':''} key={path} end={!path} to={path?'/admin/'+path:'/admin'}>
      <Icon aria-hidden="true"/>{label}</NavLink>)}</nav>;
}

export function ContentHub(){
  return <>
    <div className="cms-heading"><h1>إدارة المحتوى</h1><Link to="/admin/mine">جميع المواد ←</Link></div>
    <div className="wm-areas">{Object.entries(areas).map(([id,[name,description,Icon]])=>
      <Link key={id} to={'/admin/mine?area='+id}><Icon/><h2>{name}</h2><span>{description}</span><FiArrowLeft/></Link>)}</div>
  </>;
}

export function SectionLinks({area}) {
  return <><div className="wm-links">
    <Link to="/admin/manage">→ إدارة المحتوى</Link>
    {['students'].includes(area)&&<Link to={'/admin/exam-bank?area='+area}>بنك الاختبارات</Link>}
    {area==='workshops'&&<Link to="/admin/workshops">تقويم الورشات</Link>}
    {['workshops','competitions','initiatives'].includes(area)&&<Link to={'/admin/legacy?section='+area}>المحتوى السابق</Link>}
    {!area&&<Link to="/admin/legacy">المحتوى السابق للأقسام العامة</Link>}
    </div><h1>{areas[area]?.[0] || 'جميع المواد'}</h1></>;
}

const roleColors={
  admin:'#153e35',content_editor:'#e88845',parent:'#7fb7a0',
  student:'#167966',supervisor:'#824932',teacher:'#d4ac66'
};

function Roles({counts,users,labels}){
  const entries=Object.entries(counts).sort(([a],[b])=>a.localeCompare(b));
  const sum=entries.reduce((s,[,n])=>s+n,0);
  const divided=entries.filter(([,n])=>n>0).length>1;
  let offset=0;
  return <section className="cms-panel wm-roles"><h2>الحسابات حسب الدور</h2>
    <div className="wm-ring">
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle cx="60" cy="60" r="51" fill="none" stroke={sum?"transparent":"#eee9e1"} strokeWidth="15"/>
        {entries.map(([role,n])=>{
          const start=offset, length=sum?100*n/sum:0;
          offset+=length;
          const gap=divided?Math.min(.7,length/4):0;
          return n>0&&<circle key={role} cx="60" cy="60" r="51" pathLength="100" fill="none"
            stroke={roleColors[role]||'#9c7662'} strokeWidth="15" transform="rotate(-90 60 60)"
            strokeDasharray={(length-gap)+' '+(100-length+gap)} strokeDashoffset={-start-gap/2}/>;
        })}
      </svg>
      <div><strong>{users}</strong>إجمالي الحسابات</div>
    </div>
    <div className="wm-key">{entries.map(([role,n])=>
      <Link key={role} to={'/admin/accounts?role='+encodeURIComponent(role)}>
        <i style={{background:roleColors[role]||'#9c7662'}}/>{labels[role]||role}<b>{n}</b>
      </Link>)}</div>
    <small>توزيع الأدوار يشمل كل أدوار الحساب الواحد.</small>
  </section>;
}

const shortDate=day=>day.slice(5).split('-').reverse().join('/');
const fullDate=day=>day.split('-').reverse().join('/');

function DailyLine({series,metric,title,Icon}){
  const [point,setPoint]=useState(null);
  const id=useId();
  const counts=series.map(d=>d[metric]);
  const total=counts.reduce((a,b)=>a+b,0);
  const peak=Math.max(0,...counts);
  const last=counts.length-1;
  const highest=counts.lastIndexOf(peak);
  const selected=point??highest;
  const intervals=peak<=4?Math.max(1,peak):4;
  const step=Math.max(1,Math.ceil(peak/intervals));
  const ceiling=step*intervals;
  const x=i=>last?100*i/last:50;
  const y=n=>100-100*n/ceiling;
  const line=counts.map((n,i)=>x(i)+','+y(n)).join(' ');
  const dates=[...new Set(Array.from({length:7},(_,i)=>Math.round(i*last/6)))];
  function inspect(event){
    const box=event.currentTarget.getBoundingClientRect();
    setPoint(Math.max(0,Math.min(last,Math.round(last*(event.clientX-box.left)/box.width))));
  }
  return <section className="wm-series" data-metric={metric} aria-label={title}>
    <div className="wm-series-head">
      <h3><Icon aria-hidden="true"/>{title}</h3>
      <strong>{total}</strong>
    </div>
    {!total?<p className="wm-no-data">لا توجد {title} خلال هذه الفترة.</p>:<>
      <div className="wm-readout">
        {point===null?'أعلى عدد يومي':'العدد اليومي'} <b>{counts[selected]}</b>
        <span>·</span> <time dir="ltr">{fullDate(series[selected].day)}</time>
      </div>
      <div className="wm-plot" dir="ltr" role="slider" tabIndex={0} aria-label={title+' حسب اليوم'}
        aria-valuemin={1} aria-valuemax={last+1} aria-valuenow={selected+1}
        aria-valuetext={fullDate(series[selected].day)+'، '+counts[selected]}
        onPointerMove={inspect} onPointerDown={inspect}
        onPointerLeave={e=>{if(e.pointerType==='mouse')setPoint(null)}}
        onBlur={()=>setPoint(null)} onKeyDown={e=>{
          const next={Home:0,End:last,ArrowLeft:selected-1,ArrowDown:selected-1,ArrowRight:selected+1,ArrowUp:selected+1};
          if(Object.hasOwn(next,e.key)){e.preventDefault();setPoint(Math.min(last,Math.max(0,next[e.key])))}
        }}>
        {Array.from({length:intervals+1},(_,i)=>
          <div className="wm-gridline" key={i} style={{top:y(i*step)+'%'}}><span>{i*step}</span></div>)}
        {dates.map(i=><div key={i} className="wm-date-tick" style={{left:x(i)+'%'}}>
          <span>{shortDate(series[i].day)}</span></div>)}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <defs><linearGradient id={id} x2="0" y2="1">
            <stop stopColor="currentColor" stopOpacity=".22"/><stop offset="1" stopColor="currentColor" stopOpacity=".02"/>
          </linearGradient></defs>
          <polygon points={'0,100 '+line+' 100,100'} fill={'url(#'+id+')'}/>
          <polyline points={line} stroke="currentColor" strokeWidth="2.5" vectorEffect="non-scaling-stroke"
            strokeLinejoin="round" strokeLinecap="round" fill="none"/>
        </svg>
        {point!==null&&<i className="wm-cursor" style={{left:x(point)+'%'}}/>}
        {counts.map((n,i)=>(n||i===selected||last<8)?<i className="wm-node" key={i}
          data-selected={selected===i} style={{left:x(i)+'%',top:y(n)+'%'}}/>:null)}
      </div>
    </>}
  </section>;
}

function Activity({data,days,setDays}){
  return <section className="cms-panel wm-daily">
    <div className="cms-row"><h2>نشاط المنصة</h2>
      <select aria-label="الفترة" value={days} onChange={e=>setDays(Number(e.target.value))}>
        <option value="7">آخر 7 أيام</option><option value="30">آخر 30 يومًا</option>
      </select>
    </div>
    <DailyLine series={data.series} metric="registrations" title="حسابات جديدة" Icon={FiUsers}/>
    <DailyLine series={data.series} metric="actions" title="عمليات مسجّلة" Icon={FiActivity}/>
    <p>شارك {data.learners} من الطلاب في الأنشطة خلال الفترة، وأكمل الطلاب {data.completed} محاولة.</p>
  </section>;
}

export function Overview(){
  const [days,setDays]=useState(30);
  const [retry,refresh]=useState(0);
  const {data,error}=useCmsData('/api/cms/overview?days='+days,retry);
  if (!data && error) return <PanelState kind="error" title="تعذّر عرض المؤشرات" retry={()=>refresh(n=>n+1)}>{error}</PanelState>;
  if (!data) return <PanelState title="جاري تحميل المؤشرات…"/>;
  const stats=[['الحسابات',data.users,FiUsers,data.enabled+' حساب مفعّل','/admin/accounts'],
    ['طلاب مرتبطون بالأهل',data.links,FiHeart,'إدارة الروابط','/admin/accounts?role=student'],
    ['مواد بانتظار المراجعة',data.content.review||0,FiClipboard,'فتح قائمة المراجعة','/admin/mine?status=review'],
    ['مواد منشورة',data.content.published||0,FiCheckCircle,(data.content.draft||0)+' مسودة','/admin/mine?status=published']];
  const roles={student:'الطلاب',parent:'الأهل',teacher:'المعلّمون',content_editor:'فريق الإدخال',admin:'الإدارة',supervisor:'المشرفون'};
  return <>
    <div className="cms-heading"><div><span className="cms-eyebrow">إدارة المنصة</span><h1>نظرة عامة</h1></div></div>
    <div className="wm-stats">{stats.map(([label,count,Icon,info,url])=><Link key={label} to={url}><Icon/>{label}<strong>{count}</strong><small>{info}</small></Link>)}</div>
    <div className="wm-panels">
      <Activity data={data} days={days} setDays={setDays}/>
      <Roles counts={data.roles} users={data.users} labels={roles}/>
    </div>
    <HealthPanel/>
    <section className="cms-panel"><h2>تخزين المرفقات</h2>
      <b dir="ltr">{(data.media_bytes/1048576).toFixed(2)} MB</b> · وجهة الملفات الجديدة {data.storage==='supabase'?'Supabase Storage':'قاعدة البيانات'}</section>
  </>;
}
