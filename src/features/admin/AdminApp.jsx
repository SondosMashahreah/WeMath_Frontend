import { lazy, Suspense } from 'react';
import CompactMenu from './CompactMenu.jsx';
import PanelState from '../../shared/ux/PanelState.jsx';
const Coverage = lazy(() => import('./Coverage.jsx'));
import { Feedback, ask } from '../../shared/feedback/ActionDialog.jsx';
import Accounts from './Accounts.jsx';
import { Overview, ContentHub, SideMenu } from './Dashboard.jsx';
const TeacherHistory = lazy(() => import('./TeacherHistory.jsx'));
const TeacherGamesReview = lazy(() => import('./TeacherGamesReview.jsx'));
const WorkshopCalendarPage = lazy(() => import('./WorkshopCalendarPage.jsx'));
const ExamBank = lazy(() => import('./ExamBank.jsx'));
import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import PrivacyRequests from '../privacy/PrivacyRequests.jsx';
import { cmsRequest, getAdminToken, setAdminToken } from './api.js';
import { useCmsData } from './useCmsData.js';
const ContentList = lazy(() => import('./ContentList.jsx'));
const ContentEditor = lazy(() => import('./ContentEditor.jsx'));
import Team, { Pager } from './Team.jsx';
const Legacy = lazy(() => import('./Legacy.jsx'));
import './admin.css';
import './dashboard.css';
function AuditLog() {
  const [offset,setOffset]=useState(0),[q,search]=useState(''),[group,setGroup]=useState('');
  const {data,error,loading}=useCmsData('/api/cms/audit?'+new URLSearchParams({offset,q,group}));
  const groups={privacy:'الخصوصية',account:'إدارة الحسابات',auth:'الدخول والحساب',family:'العائلة',class:'الشعب والواجبات',content:'المحتوى',staff:'الفريق',workspace:'اللوحات',media:'المرفقات',game:'الألعاب',exam_bank:'بنك الاختبارات',teacher:'المعلّمون',competition:'المسابقات'};
  return <><div className="cms-heading"><div><span className="cms-eyebrow">متابعة العمل</span><h1>سجل العمليات</h1><p>تتبّع الحسابات والروابط والنشر والعمليات التعليمية المسجّلة.</p></div></div><div className="cms-panel"><div className="cms-filters"><input aria-label="بحث السجل" placeholder="الاسم أو العملية أو رقم السجل" maxLength={100} value={q} onChange={e=>{search(e.target.value);setOffset(0);}}/><select aria-label="نوع العملية" value={group} onChange={e=>{setGroup(e.target.value);setOffset(0);}}><option value="">كل العمليات</option>{Object.entries(groups).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></div>{loading && <p>جاري التحميل…</p>}{error && <Feedback message={error}/>}<div className="cms-table-wrap"><table><thead><tr><th>الشخص</th><th>العملية</th><th>السجل</th><th>الوقت</th></tr></thead><tbody>{data?.items.map(row => <tr key={row.id}><td>{row.actor} #{row.actor_id}</td><td>{({ 'privacy.request':'طلب حذف الحساب','privacy.approved':'الموافقة على حذف الحساب','privacy.cancel':'إلغاء طلب الحذف','privacy.rejected':'رفض طلب الحذف','privacy.export':'تصدير بيانات الحساب','privacy.mail_on':'الاشتراك ببريد المسابقات','privacy.mail_off':'إلغاء بريد المسابقات','family.transfer':'تغيير ولي الأمر (الطالب، السابق ← الجديد)','family.link':'ربط طالب','family.create':'إنشاء حساب طالب','family.edit':'تعديل بيانات طالب','family.password':'تغيير كلمة مرور طالب','auth.login':'تسجيل الدخول','auth.logout':'تسجيل الخروج','auth.register':'تسجيل حساب','auth.teacher_login':'دخول معلّم','auth.teacher_logout':'خروج معلّم','auth.teacher_register':'تسجيل معلّم','auth.profile':'تحديث الملف','auth.password':'تغيير كلمة المرور','account.disable':'إيقاف حساب','account.enable':'تفعيل حساب','account.name':'تعديل الاسم','account.email':'تعديل البريد','media.upload':'رفع ملف','class.join':'طلب انضمام','class.create':'إنشاء شعبة','class.submit':'تسليم واجب','class.assign':'تعيين واجب','class.leave':'مغادرة شعبة','class.approve':'قبول طالب','class.remove':'إزالة طالب','class.cancel':'إلغاء واجب','teacher.save':'حفظ مستند معلم','teacher.archive':'تغيير أرشفة مستند','teacher.history':'تغيير إتاحة مادة سابقة','competition.save':'حفظ مسابقة','exam_bank.create': 'حفظ في بنك الاختبارات', 'exam_bank.archive': 'أرشفة عنصر من البنك', 'exam_bank.restore': 'استعادة عنصر من البنك', 'content.create': 'إضافة مادة', 'content.edit': 'تعديل مادة', 'content.review': 'إرسال للمراجعة', 'content.published': 'نشر مادة', 'content.archived': 'أرشفة مادة', 'content.draft': 'استعادة مسودة', 'workspace.save': 'حفظ لوحة', 'staff.create': 'إنشاء حساب', 'staff.update': 'تحديث حساب', 'content.adopt': 'إدارة محتوى سابق' })[row.action] || row.action}</td><td><bdi dir="ltr">{row.target}</bdi></td><td>{new Date(row.created_at).toLocaleString('ar-MA-u-nu-latn')}</td></tr>)}</tbody></table></div><Pager offset={offset} total={data?.total || 0} size={50} setOffset={setOffset} /></div></>;
}
function ContentRoute({ me }) { const location = useLocation(); return <ContentEditor key={location.pathname + location.search} me={me} />; }
export default function AdminApp() {
  const location=useLocation(), navigate=useNavigate();
  const [me, setMe] = useState(null), [loading, setLoading] = useState(() => Boolean(getAdminToken())), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const refresh = useCallback(async signal => {
    const token = getAdminToken();
    const profile = await cmsRequest('/api/cms/me', {signal, token});
    if (!signal?.aborted && token && token === getAdminToken()) setMe(profile);
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    if (getAdminToken()) cmsRequest('/api/cms/me', { signal: controller.signal }).then(setMe).catch(e => { if (!controller.signal.aborted) setError(e.message); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    const expired = () => { setMe(null); setError('انتهت الجلسة. سجّلي الدخول من جديد.'); };
    window.addEventListener('cms-expired', expired); document.title = 'WE MATH · إدارة المحتوى';
    return () => { controller.abort(); window.removeEventListener('cms-expired', expired); };
  }, []);
  async function login(e) {
    e.preventDefault(); setBusy(true); setError('');
    const body = Object.fromEntries(new FormData(e.currentTarget));
    try { const session = await cmsRequest('/api/auth/login', { method: 'POST', body, token: null }); const profile = await cmsRequest('/api/cms/me', { token: session.access_token }); setAdminToken(session.access_token); if (!/^\/admin\/content\/(new|[0-9]+)$/.test(location.pathname)) navigate("/admin",{replace:true}); setMe(profile); }
    catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  useEffect(()=>{
    if (!me || location.hash) return;
    const main=document.getElementById('cms-main');
    main?.scrollTo(0,0);
    document.querySelector('.cms-work')?.scrollTo(0,0);
    window.scrollTo(0,0);
    main?.focus({preventScroll:true});
  },[location.pathname,me?.id]);
  async function logout() {
    if (!await ask('هل تريدين إنهاء جلسة الإدارة؟','تسجيل الخروج')) return;
    const token = getAdminToken(); setAdminToken(null); setMe(null); setError('');
    try { await cmsRequest('/api/auth/logout', { method: 'POST', token, signal: AbortSignal.timeout(8000) }); } catch { /* The local dashboard session is already cleared. */ }
  }
  if (loading) return <main className="cms-root cms-login" dir="rtl"><PanelState title="جارٍ تحميل لوحة الإدارة…"/></main>;
  if (!me) return <main className="cms-root cms-login" dir="rtl"><div className="cms-login-art"><span className="cms-brand" dir="ltr">WE MATH<span>ADMIN</span></span><h1>المعرفة تبدأ<br />بمشاركة.</h1><p>مساحة واحدة لتنظيم محتوى المنصة،<br />وفريق كامل ليصنع أثرًا أكبر.</p><div className="cms-art-hex">W</div></div><form onSubmit={login} className="cms-login-form"><span className="cms-eyebrow">إدارة المنصة</span><h2>أهلًا بعودتك</h2><p>سجّلي الدخول بحساب الأدمن أو فريق إدخال البيانات.</p>{error && <Feedback message={error} clear={setError} tone="error"/>}<label>اسم المستخدم<input name="username" required autoComplete="username" dir="ltr" /></label><label>كلمة المرور<span className="cms-password-field">
      <input
        name="password"
        required
        type={showPassword ? "text" : "password"}
        autoComplete="current-password"
        dir="ltr"
      />
      <button
        type="button"
        className="cms-password-toggle"
        aria-label={showPassword ? "\u0625\u062e\u0641\u0627\u0621 \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631" : "\u0625\u0638\u0647\u0627\u0631 \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631"}
        aria-pressed={showPassword}
        onClick={() => setShowPassword(value => !value)}
      >
        {showPassword ? "\u0625\u062e\u0641\u0627\u0621" : "\u0625\u0638\u0647\u0627\u0631"}
      </button>
    </span></label><button className="cms-primary" disabled={busy}>{busy ? 'جاري الدخول…' : 'الدخول إلى لوحة العمل ←'}</button><Link to="/">العودة إلى المنصة</Link></form></main>;
  const path = location.pathname.replace(/\/+$/, '');
  const management = me.is_admin && ['/admin/team','/admin/workspaces'].includes(path);
  const canUse = key => me.is_admin || me.workspaces.some(w => w.active && w.modules.includes(key));

  return <div className="cms-root cms-shell" dir="rtl">
    <a className="wm-skip" href="#cms-main">تخطّي إلى المحتوى</a>
    <aside className="cms-sidebar">
      <Link className="cms-brand" dir="ltr" to="/admin">WE MATH<span>ADMIN</span></Link>
      <SideMenu me={me}/>
      <Link className="cms-back" to="/">↗ فتح المنصة</Link>
    </aside>
    <div className="cms-work">
      <header className="cms-topbar">
        <CompactMenu me={me}/>
        <Link to="/admin">إدارة المنصة</Link>
        <div className="cms-row"><span className="cms-avatar">{me.name?.slice(0, 1)}</span>
          <strong>{me.name}</strong><button className="cms-quiet" aria-label="تسجيل الخروج" onClick={logout}>تسجيل الخروج</button>
        </div>
      </header>
      <main className="cms-main" tabIndex={-1} id="cms-main">
        {management&&<div className="wm-links"><NavLink to="/admin/team">فريق إدخال البيانات</NavLink><NavLink to="/admin/workspaces">اللوحات الفرعية</NavLink></div>}
        {me.is_admin && ['/admin/teacher-games','/admin/teacher-history','/admin/workshops','/admin/legacy','/admin/exam-bank'].includes(path)&&<div className="wm-links"><Link to="/admin/manage">→ إدارة المحتوى</Link></div>}
        <Suspense fallback={<PanelState title="جارٍ فتح القسم…"/>}>
        <Routes>
        {me.is_admin ? <>
          <Route index element={<Overview/>}/>
          <Route path="accounts" element={<Accounts/>}/>
          <Route path="coverage" element={<Coverage me={me} refresh={refresh}/>}/>
          <Route path="manage" element={<ContentHub/>}/>
          <Route path="teacher-history" element={<TeacherHistory/>}/>
          <Route path="create" element={<Navigate to="/admin/workspaces" replace/>}/>
          <Route path="mine" element={<MainBoard me={me} refresh={refresh}/>}/>
          <Route path="team" element={<Team key="team" me={me} refresh={refresh}/>}/>
          <Route path="workspaces" element={<Team key="workspaces" me={me} refresh={refresh} workspaces/>}/>
          <Route path="teacher-games" element={<TeacherGamesReview/>}/>
          <Route path="audit" element={<><PrivacyRequests/><AuditLog/></>}/>
          <Route path="legacy" element={<Legacy me={me}/>}/>
        </> : <Route index element={<ContentList me={me}/>}/>}
        {canUse('workshops') && <Route path="workshops" element={<WorkshopCalendarPage me={me}/>}/>}
        {canUse('quiz') && <Route path="exam-bank" element={<ExamBank me={me}/>}/>}
        <Route path="content/new" element={<ContentRoute me={me}/>}/>
        <Route path="content/:id" element={<ContentRoute me={me}/>}/>
        <Route path="*" element={<Navigate to="/admin" replace/>}/>
      </Routes></Suspense></main>
    </div>
  </div>;
}

// Provision only the private CMS board, never a staff account or membership.
function MainBoard({ me, refresh }) {
  const exists = me.workspaces.some(w => w.team_type === 'admin');
  const [error, setError] = useState(''), [retry, setRetry] = useState(0);
  useEffect(() => {
    if (exists) return;
    const controller = new AbortController();
    cmsRequest('/api/cms/main-workspace', {method:'POST', signal:controller.signal})
      .then(() => { if (!controller.signal.aborted) return refresh(controller.signal); })
      .catch(e => { if (!controller.signal.aborted) setError(e.message); });
    return () => controller.abort();
  }, [exists, refresh, retry]);
  if (exists) return <ContentList me={me}/>;
  if (error) return <p><Feedback message={error}/> <button onClick={()=>{setError('');setRetry(n=>n+1);}}>إعادة المحاولة</button></p>;
  return <p role="status">جارٍ تجهيز لوحتي…</p>;
}
