import {useEffect, useState} from 'react';
import {Link, useLocation} from 'react-router-dom';
import {apiRequest, getToken} from '../../shared/api/client.js';
import {request, teacherToken} from '../platform/infrastructure/client.js';
import './privacy.css';

const documents = {
  privacy: [
    ['بيانات الحساب', 'نستخدم اسمك وبيانات الدخول لتشغيل حسابك، والصف والمسار لاختيار المنهاج. قد يتضمن ملفك الهوية والهاتف والمدرسة والمديرية للتعريف بك وتنظيم حسابك التعليمي. لا تكتب هذه التفاصيل في الأسئلة أو المحادثات.',
     'Account information', 'We use your name and login details to operate your account and your grade and track to select the curriculum. Your profile may include ID, phone, school and directorate for identification and educational administration. Keep these details out of questions and chat.'],
    ['التعلّم وخصوصية الطالب', 'نسجّل التقدّم والمحاولات والوقت والنتائج لاستئناف الدروس وإعداد التقارير. تستطيع التسجيل دون ربط حساب ولي أمر. يرى ولي الأمر المرتبط الإحصائيات والنتائج. يطّلع المعلّم على أعمال صفّه، ويصل فريق المنصة إلى البيانات بحسب الصلاحيات.',
     'Learning and student privacy', 'We record progress, attempts, time and results to resume lessons and provide reports. Students may register independently. Linked parents see statistics and results. Teachers access class submissions. Platform staff have role-based access.'],
    ['المساعد Algo', 'قد تُرسل رسالتك وسياق الدرس ومقتطفات من المحادثة إلى خدمة الذكاء الاصطناعي المهيّأة مثل OpenAI أو عبر n8n. لا تشارك أسرارًا أو بيانات شخصية. تتوقف المساعدة أثناء الاختبار النشط على حسابك.',
     'Algo', 'Your message, lesson context and recent conversation may be sent to the configured AI service such as OpenAI or through n8n. Avoid personal details and secrets. Help is paused during an active account quiz.'],
    ['التخزين والخدمات', 'نستخدم Render للاستضافة وSupabase للبيانات والملفات وCloudflare R2 للفيديو. قد تُعالَج البيانات خارج فلسطين. يحفظ المتصفح الجلسة وبعض التقدّم محليًا. تُستخدم سجلات التشغيل لمتابعة الأعطال والأمان. سجّل الخروج على الأجهزة المشتركة.',
     'Storage and services', 'Render hosts the platform, Supabase stores data and files, and Cloudflare R2 stores videos. Processing may occur outside Palestine. Sessions and some progress are stored in your browser. Operational logs support reliability and security. Sign out on shared devices.'],
    ['حقوقك ومدة الاحتفاظ', 'يمكنك تنزيل ملخّص بياناتك وطلب تصحيحها أو حذف حسابك. بعد موافقة الإدارة تُزال بيانات الملف الأساسية وتُفصل الروابط العائلية. قد تبقى نتائج وسجلات ومواد مشتركة مرتبطة بمعرّف داخلي ونسخ احتياطية حتى مراجعتها وإتلافها. لم تُعتمد مدد الاحتفاظ النهائية بعد.',
     'Your rights and retention', 'You can download a summary and request correction or account deletion. Approval removes core profile details and family links. Results, logs and shared material tied to an internal ID and backups may remain pending review and disposal. Final retention periods are pending approval.']
  ],
  terms: [
    ['حسابك', 'هذه الخدمة التعليمية مخصّصة لفلسطين. استخدم حسابك فقط، وحافظ على سرية كلمة المرور. أبلغ الإدارة عن أي دخول غير مألوف. لا تربط حساب طفل دون إذن.',
     'Your account', 'This educational service is intended for Palestine. Use only your account, protect your password and report unexpected access. Do not link a child’s account without permission.'],
    ['التعلّم والنزاهة', 'حلّ الاختبار بنفسك. لا تستخدم أدوات خارجية للحصول على الإجابات. قد يخطئ Algo، فراجع المعلومات مع معلّمك. عند وجود خطأ في النتيجة اطلب مراجعتها.',
     'Academic integrity', 'Complete assessments independently without external answer tools. Algo may be wrong. Check with your teacher and request review of incorrect results.'],
    ['المحتوى والسلوك', 'ارفع فقط ما تملك حق مشاركته. احترم خصوصية الآخرين وحقوقهم. يُمنع نشر محتوى ضار أو محاولة الوصول إلى حسابات الغير. قد تقيّد الإدارة الوصول عند إساءة الاستخدام.',
     'Content and conduct', 'Share only material you are entitled to use. Respect privacy and ownership. Harmful content and unauthorized access are prohibited. Misuse may lead to access restrictions.']
  ]
};

function Centre({teacher}) {
  const [info,setInfo] = useState(null);
  const [message,setMessage] = useState('');
  const [error,setError] = useState('');
  const [busy,setBusy] = useState(false);
  const [mode,setMode] = useState('');
  const [retry,setRetry] = useState(0);
  useEffect(()=>{
    const c = new AbortController();
    (teacher ? request : apiRequest)('/api/privacy/me',{teacher,signal:c.signal})
      .then(setInfo).catch(e=>{if(!c.signal.aborted)setError(e.message);});
    return ()=>c.abort();
  },[teacher,retry]);
  async function act(action,body) {
    if (busy) return;
    setBusy(true); setError(''); setMessage('');
    try {
      const data = await (teacher ? request : apiRequest)('/api/privacy/'+action,
        {teacher,method:action==='mail'?'PUT':'POST',body});
      if(action==='export'){
        const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
        const a=document.createElement('a');
        a.href=url; a.download='WeMath-data.json'; a.click();
        setTimeout(()=>URL.revokeObjectURL(url),30000);
        setMessage('بدأ تنزيل الملف. احتفظ به في مكان خاص.');
      } else {
        setInfo({...info,...data});
        setMessage(action==='mail'?'تم تحديث تفضيلاتك.':action==='cancel'?'ألغيت طلب الحذف.':'وصل الطلب إلى الإدارة.');
      }
      setMode('');
    } catch(e) {setError(e.message);}
    finally {setBusy(false);}
  }
  const pending=info?.state==='privacy.request';
  return <section className="wm-rights" dir="rtl" lang="ar">
    <h2>الخصوصية والبيانات {info && <bdi>@{info.username}</bdi>}</h2>
    {!info && (error?<button onClick={()=>{setError('');setRetry(retry+1);}}>إعادة المحاولة</button>:<p role="status">جاري تحميل حسابك…</p>)}
    {info && <>
      {info.mail_available && <label><input type="checkbox" checked={info.subscribed} disabled={busy}
        onChange={e=>act('mail',{enabled:e.target.checked})}/> أريد تلقّي أخبار المسابقات بالبريد الإلكتروني</label>}
      {pending && <p>طلب حذف حسابك بانتظار موافقة الإدارة. يمكنك إلغاؤه قبل اتخاذ القرار.</p>}
      {info.state==='privacy.rejected' && <p>رفضت الإدارة طلب الحذف. حسابك ما زال متاحًا.</p>}
      {!mode ? <div className="wm-actions">
        <button disabled={busy} onClick={()=>setMode('export')}>تنزيل بياناتي</button>
        {pending?<button disabled={busy} onClick={()=>act('cancel')}>إلغاء طلب الحذف</button>
          :info.can_request && <button className="wm-danger" disabled={busy} onClick={()=>setMode('deletion')}>طلب حذف الحساب</button>}
      </div>:<form onSubmit={e=>{e.preventDefault(); const f=e.currentTarget; act(mode,{password:f.elements.password.value});f.reset();}}>
        <p>{mode==='export'?'الملف يشمل بيانات ملفك الشخصي وملخّص تعلّمك. لا تنزّله على جهاز مشترك.':'بعد الموافقة يتوقف الحساب نهائيًا وتُزال بيانات الملف الأساسية وتُفصل الروابط العائلية. لا تُحذف حسابات الأبناء. قد تبقى النتائج والسجلات والمحتويات المشتركة والنسخ الاحتياطية.'}</p>
        <label>كلمة المرور الحالية <input name="password" type="password" required maxLength={128} autoComplete="current-password"/></label>
        <div className="wm-actions"><button disabled={busy}>{mode==='export'?'تنزيل ملف JSON':'إرسال الطلب للإدارة'}</button>
        <button type="button" disabled={busy} onClick={()=>{setMode('');setError('');}}>تراجع</button></div>
      </form>}
    </>}
    {error && <p role="alert">{error}</p>}
    <div role="status">{busy?'جاري التنفيذ…':message}</div>
  </section>;
}

export default function PrivacyPage(){
  const {pathname,search}=useLocation();
  const params=new URLSearchParams(search);
  const en=params.get('lang')==='en', teacher=params.get('portal')==='teacher';
  const doc=pathname.replace(/\/$/, '')==='/terms'?'terms':'privacy';
  const [policy,setPolicy]=useState(null);
  const [failed,setFailed]=useState(false);
  const title=doc==='terms'?(en?'Terms of use':'شروط الاستخدام'):(en?'Privacy policy':'سياسة الخصوصية');
  useEffect(()=>{
    document.title=title+' · WE MATH';
    window.scrollTo(0,0);
  },[title]);
  useEffect(()=>{
    const c=new AbortController();
    apiRequest('/api/privacy/policy',{auth:false,signal:c.signal}).then(setPolicy)
      .catch(()=>{if(!c.signal.aborted)setFailed(true);});
    return ()=>c.abort();
  },[]);
  const lang=new URLSearchParams(search);
  lang.set('lang',en?'ar':'en');
  return <main className="wm-policy" dir={en?'ltr':'rtl'} lang={en?'en':'ar'}><div>
    <nav><Link to="/">WE MATH</Link>
      <Link to={'/privacy'+search}>{en?'Privacy':'الخصوصية'}</Link>
      <Link to={'/terms'+search}>{en?'Terms':'شروط الاستخدام'}</Link>
      <Link to={pathname+'?'+lang}>{en?'العربية':'English'}</Link></nav>
    <header><small>{en?'Palestine':'فلسطين'} {policy?.draft!==false && (en?'· Draft for review':'· مسوّدة للمراجعة')}</small>
      <h1>{title}</h1>
      {policy?.operator && <span>{policy.operator} </span>}
      {policy?.email && <a data-ascii-digits="" href={'mailto:'+policy.email}>{policy.email}</a>}
      {failed && <p role="alert">{en?'Contact information unavailable.':'تعذّر تحميل بيانات التواصل.'}</p>}
    </header>
    {doc==='privacy' && (teacher?teacherToken():getToken()) && <Centre key={String(teacher)} teacher={teacher}/>}
    {documents[doc].map(([heading,body,h,b])=><section key={h}><h2>{en?h:heading}</h2><p>{en?b:body}</p></section>)}
  </div></main>;
}
