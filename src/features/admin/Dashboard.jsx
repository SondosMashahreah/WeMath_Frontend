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

const roleColors=['#176653','#e28743','#4576ac','#98649e','#bd5266','#8a792d','#348793'];

function Roles({counts,users,labels}){
  const entries=Object.entries(counts).sort(([a],[b])=>a.localeCompare(b));
  const sum=entries.reduce((s,[,n])=>s+n,0);
  let offset=0;
  return <section className="cms-panel"><h2>الحسابات حسب الدور</h2>
    <div className="wm-ring">
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle cx="60" cy="60" r="51" fill="none" stroke="#edf1ef" strokeWidth="13"/>
        {entries.map(([role,n],i)=>{
          const start=offset, length=sum?100*n/sum:0;
          offset+=length;
          return n>0&&<circle key={role} cx="60" cy="60" r="51" pathLength="100" fill="none"
            stroke={roleColors[i%roleColors.length]} strokeWidth="13" transform="rotate(-90 60 60)"
            strokeDasharray={length+' '+(100-length)} strokeDashoffset={-start}/>;
        })}
      </svg>
      <div><strong>{users}</strong>إجمالي الحسابات</div>
    </div>
    <div className="wm-key">{entries.map(([role,n],i)=>
      <Link key={role} to={'/admin/accounts?role='+encodeURIComponent(role)}>
        <i style={{background:roleColors[i%roleColors.length]}}/>{labels[role]||role}<b>{n}</b>
      </Link>)}</div>
    <small>توزيع الأدوار يشمل كل أدوار الحساب الواحد.</small>
  </section>;
}

function Activity({data,days,setDays}){
  const [all,setAll]=useState(false);
  const entries=[...data.series].reverse();
  const rows=all?entries:entries.filter(d=>d.registrations||d.actions);
  const total=key=>entries.reduce((s,d)=>s+d[key],0);
  return <section className="cms-panel wm-daily">
    <div className="cms-row"><h2>نشاط المنصة</h2>
      <select aria-label="الفترة" value={days} onChange={e=>setDays(Number(e.target.value))}>
        <option value="7">آخر 7 أيام</option><option value="30">آخر 30 يومًا</option>
      </select>
    </div>
    <div className="wm-totals">
      <div>حسابات جديدة<b>{total('registrations')}</b></div>
      <div>عمليات مسجّلة<b>{total('actions')}</b></div>
    </div>
    <label><input type="checkbox" checked={all} onChange={e=>setAll(e.target.checked)}/> عرض الأيام بدون نشاط</label>
    <div className="wm-days">
      <table aria-label="النشاط اليومي من الأحدث إلى الأقدم">
        <thead><tr><th>التاريخ</th><th>حسابات جديدة</th><th>عمليات مسجّلة</th></tr></thead>
        <tbody>{rows.map(d=><tr key={d.day}>
          <td><time dateTime={d.day} dir="ltr">{d.day.split('-').reverse().join('/')}</time></td>
          <td>{d.registrations}</td><td>{d.actions}</td>
        </tr>)}</tbody>
      </table>
      {!rows.length&&<p>لا يوجد نشاط خلال الفترة المحددة.</p>}
    </div>
    <p>شارك {data.learners} من الطلاب في الأنشطة خلال الفترة، وأكمل الطلاب {data.completed} محاولة.</p>
  </section>;
}

export function Overview(){
  const [days,setDays]=useState(30);
  const {data,error}=useCmsData('/api/cms/overview?days='+days);
  if (!data && error) return <><Feedback message={error}/><p>تعذّر عرض المؤشرات.</p></>;
  if (!data) return <p role="status">جاري تحميل المؤشرات…</p>;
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
    <section className="cms-panel"><h2>تخزين المرفقات</h2>
      <b dir="ltr">{(data.media_bytes/1048576).toFixed(2)} MB</b> · وجهة الملفات الجديدة {data.storage==='supabase'?'Supabase Storage':'قاعدة البيانات'}</section>
  </>;
}
