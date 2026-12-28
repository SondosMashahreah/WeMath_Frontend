import { Feedback } from '../../shared/feedback/ActionDialog.jsx';
import { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { FiActivity, FiBookOpen, FiCalendar, FiCheckCircle, FiFolder, FiGrid, FiHeart, FiLayers, FiMessageCircle, FiStar, FiUsers, FiAward, FiUserCheck, FiArrowLeft, FiClipboard } from 'react-icons/fi';
import { useCmsData } from './useCmsData.js';

const areas = {
  students:['الطلاب','الدروس وأوراق العمل والأنشطة والألعاب',FiBookOpen],
  teachers:['المعلّمون','دفتر التحضير والأنشطة والألعاب والمحتوى السابق',FiUserCheck],
  parents:['الأهل','الأنشطة والألعاب وشرح الدروس وخطط المتابعة والأدلة والاختبارات',FiHeart],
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
    <div className="wm-links"><Link to="/admin/coverage">خريطة اكتمال المحتوى</Link><Link to="/admin/community/home">إدارة المنصة والمجتمع ← الرئيسية والإعلانات والأخبار والوسائط والفعاليات والمزيد</Link></div>
    <div className="cms-heading"><h1>إدارة المحتوى</h1><Link to="/admin/mine">جميع المواد ←</Link></div>
    <div className="wm-areas">{Object.entries(areas).map(([id,[name,description,Icon]])=>
      <Link key={id} to={'/admin/mine?area='+id}><Icon/><h2>{name}</h2><span>{description}</span><FiArrowLeft/></Link>)}</div>
  </>;
}

export function SectionLinks({area}) {
  return <><div className="wm-links">
    <Link to="/admin/manage">→ إدارة المحتوى</Link>
    {['parents','teachers','students'].includes(area)&&<Link to={'/admin/exam-bank?area='+area}>بنك الاختبارات</Link>}
    {area==='teachers'&&<><Link to="/admin/teacher-games">ألعاب المعلّمين</Link><Link to="/admin/teacher-history">المحتوى السابق</Link></>}
    {area==='workshops'&&<Link to="/admin/workshops">تقويم الورشات</Link>}
    {['workshops','competitions','initiatives'].includes(area)&&<Link to={'/admin/legacy?section='+area}>المحتوى السابق</Link>}
    {!area&&<Link to="/admin/legacy">المحتوى السابق للأقسام العامة</Link>}
    </div><h1>{areas[area]?.[0] || 'جميع المواد'}</h1></>;
}

export function Overview(){
  const [days,setDays]=useState(30);
  const {data,error}=useCmsData('/api/cms/overview?days='+days);
  const [metric,setMetric]=useState('registrations');
  if (!data && error) return <><Feedback message={error}/><p>تعذّر عرض المؤشرات.</p></>;
  if (!data) return <p role="status">جاري تحميل المؤشرات…</p>;
  const total=data.series.reduce((n,d)=>n+d[metric],0),max=Math.max(1,...data.series.map(d=>d[metric]));
  const stats=[['الحسابات',data.users,FiUsers,data.enabled+' حساب مفعّل','/admin/accounts'],
    ['طلاب مرتبطون بالأهل',data.links,FiHeart,'إدارة الروابط','/admin/accounts?role=student'],
    ['مواد بانتظار المراجعة',data.content.review||0,FiClipboard,'فتح قائمة المراجعة','/admin/mine?status=review'],
    ['مواد منشورة',data.content.published||0,FiCheckCircle,(data.content.draft||0)+' مسودة','/admin/mine?status=published']];
  const roles={student:'الطلاب',parent:'الأهل',teacher:'المعلّمون',content_editor:'فريق الإدخال',admin:'الإدارة',supervisor:'المشرفون'};
  return <>
    <div className="cms-heading"><div><span className="cms-eyebrow">إدارة المنصة</span><h1>نظرة عامة</h1></div><Link className="wm-go" to="/admin/manage">إدارة المحتوى ←</Link></div>
    <div className="wm-stats">{stats.map(([label,count,Icon,info,url])=><Link key={label} to={url}><Icon/>{label}<strong>{count}</strong><small>{info}</small></Link>)}</div>
    <div className="wm-panels"><section className="cms-panel">
      <div className="cms-row"><h2>نشاط المنصة</h2><select aria-label="الفترة" value={days} onChange={e=>setDays(+e.target.value)}>{[7,30].map(d=><option key={d} value={d}>{d===7?'آخر 7 أيام':'آخر 30 يومًا'}</option>)}</select></div>
      <div className="wm-links">{[['registrations','حسابات جديدة'],['actions','عمليات مسجّلة']].map(([key,label])=><button key={key} aria-pressed={metric===key} onClick={()=>setMetric(key)}>{label}</button>)}<b>المجموع {total}</b></div>
      <div className="wm-chart" dir="ltr">{data.series.map(d=><span key={d.day} tabIndex={0} aria-label={d.day+' · '+d[metric]} data-value={d.day.slice(5)+' · '+d[metric]} style={{height:100*d[metric]/max+'%'}}/>)}</div>
      <div className="wm-axis" dir="ltr"><span>{data.series[0].day}</span><span>{data.series.at(-1).day}</span></div>
      <p>شارك {data.learners} من الطلاب في الأنشطة خلال الفترة، وأكمل الطلاب {data.completed} محاولة.</p>
    </section><section className="cms-panel"><h2>الحسابات حسب الدور</h2>
      {Object.entries(data.roles).map(([r,n])=><Link className="wm-role" key={r} to={'/admin/accounts?role='+r}><span>{roles[r]||r}</span><b>{n}</b><progress value={n} max={data.users||1}/></Link>)}
      <small>قد يظهر الحساب ضمن أكثر من دور.</small></section></div>
    <section className="cms-panel"><h2>تخزين المرفقات</h2>
      <b dir="ltr">{(data.media_bytes/1048576).toFixed(2)} MB</b> · وجهة الملفات الجديدة {data.storage==='supabase'?'Supabase Storage':'قاعدة البيانات'}</section>
  </>;
}
