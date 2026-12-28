import {useCallback,useState,useEffect,useRef} from 'react';
import {createPortal} from 'react-dom';
import {NavLink,useParams} from 'react-router-dom';
import {API_BASE_URL,getToken} from '../shared/api/client.js';
import {teacherToken} from './platform/infrastructure/client.js';
import {cmsRequest,getAdminToken} from './admin/api.js';
import './community.css';

const names={home:'الصفحة الرئيسية',ad:'الإعلانات',news:'الأخبار',media:'مكتبة الوسائط',award:'الإنجازات',notice:'الإشعارات',faq:'الأسئلة الشائعة',partner:'الشركاء',work:'المشاركات',event:'الفعاليات',ticket:'الاقتراحات والشكاوى'};
const roles={all:'الجميع',student:'الطلاب',teacher:'المعلّمون',parent:'الأهل'};
const states={pending:'بانتظار المراجعة',published:'منشور',draft:'مسودة',rejected:'مرفوض',answered:'تم الرد',archived:'مؤرشف'};
const rules={attendance:'فعاليات حضرتها',works:'مشاركات منشورة',activities:'محاولات نشاط مكتملة',lessons:'دروس مكتملة'};
const labels={banner:'بنر',text:'نص',image:'صورة',platform:'المنصة',schools:'المدارس',events:'الفعاليات',workshops:'ورشات',competitions:'مسابقات',complaint:'شكوى',suggestion:'اقتراح'};
const options=obj=>Object.entries(obj).map(([k,v])=><option key={k} value={k}>{v}</option>);
const base='/api/community';
const auth=role=>role==='guest'?null:role==='teacher'?teacherToken():role?getToken():getAdminToken();
const headers=role=>auth(role)?{Authorization:'Bearer '+auth(role)}:{};
const send=(path,body,role)=>cmsRequest(base+path,{method:'POST',body,token:auth(role)});
function useLoad(path,role){
  const [rev,set]=useState(0),[res,put]=useState({});
  const token=auth(role);
  useEffect(()=>{
    const c=new AbortController();
    cmsRequest(base+path,{token,signal:c.signal}).then(data=>{if(!c.signal.aborted)put({path,data})})
      .catch(e=>{if(!c.signal.aborted)put({path,error:e.message})});
    return ()=>c.abort();
  },[path,rev,token]);
  return {...(res.path===path?res:{}),reload:useCallback(()=>set(n=>n+1),[])};
}
function useAction(){
  const [busy,set]=useState(false),[msg,say]=useState('');
  async function run(fn,success='تم الحفظ'){
    set(true);say('');
    try{await fn();say(success)}catch(e){say(e.message)}finally{set(false)}
  }
  return {busy,run,status:<span role="status">{busy?'جارٍ التنفيذ…':msg}</span>};
}
function FileView({file,id,role}){
  const [src,set]=useState(''),[load,open]=useState(false);
  const path=role?base+'/file/'+id+'?role='+role:'/api/cms/media/'+file.id;
  useEffect(()=>{
    if(!load&&file.kind!=='image')return;
    const c=new AbortController();let url;
    set('');
    fetch(API_BASE_URL+path,{headers:headers(role),signal:c.signal}).then(r=>{
      if(!r.ok)throw Error();return r.blob()
    }).then(blob=>{if(!c.signal.aborted){url=URL.createObjectURL(blob);set(url)}})
      .catch(()=>{if(!c.signal.aborted)set('error')});
    return ()=>{c.abort();if(url)URL.revokeObjectURL(url)}
  },[load,path,role,file.kind]);
  if(src==='error')return <small>تعذّر التحميل</small>;
  if(!src)return load||file.kind==='image'?'جارٍ التحميل…':<button type="button" onClick={()=>open(true)}>عرض {file.filename}</button>;
  if(file.kind==='image')return <img src={src} alt={file.filename}/>;
  if(file.kind==='video')return <video controls src={src}/>;
  if(file.kind==='audio')return <audio controls src={src}/>;
  return <a href={src} download={file.kind==='html'?'activity.txt':file.filename}>تنزيل {file.filename}</a>
}
function Upload({role,done}){
  const a=useAction();
  return <label>رفع ملف {role?'صورة أو PDF حتى ٨ ميغابايت':'حتى ٢٥ ميغابايت، والصور حتى ٨'}
    <input type="file" disabled={a.busy} accept={role?'.jpg,.jpeg,.png,.webp,.pdf':'.jpg,.jpeg,.png,.webp,.pdf,.docx,.xlsx,.pptx,.mp3,.mp4,.webm,.html'} onChange={e=>{
      const f=e.target.files[0];e.target.value='';
      if(f)a.run(async()=>{
        const url=role?'/work-file?role='+role+'&':'/admin/media?';
        const r=await fetch(API_BASE_URL+base+url+'filename='+encodeURIComponent(f.name),{method:'POST',body:f,headers:headers(role)});
        const d=await r.json();
        if(!r.ok)throw Error(typeof d.detail==='string'?d.detail:'تعذّر الرفع');
        done(d)
      },'تم الرفع');
    }}/>{a.status}</label>
}
function Library({choose}){
  const [q,search]=useState(''),[n,page]=useState(0);
  const {data,error,reload}=useLoad('/admin/media?q='+encodeURIComponent(q)+'&offset='+n);
  return <section className="wc-box">
    <Upload done={f=>{search('');page(0);reload();choose?.(f)}}/>
    <label>بحث بالاسم<input type="search" maxLength={120} value={q} onChange={e=>{page(0);search(e.target.value)}}/></label>
    {data?<><div className="wc-row"><button type="button" disabled={!n} onClick={()=>page(n-24)}>السابق</button>
      <button type="button" disabled={data.length<=24} onClick={()=>page(n+24)}>التالي</button></div>
      <div className="wc-grid">{data.slice(0,24).map(f=><div className="wc-box" key={f.id}>
        <FileView file={f}/><b dir="auto">{f.filename}</b><small>{Math.ceil(f.size/1024)} KB</small>
        {choose&&<button type="button" onClick={()=>choose(f)}>استخدام الملف</button>}
      </div>)}</div></>:error||'جارٍ التحميل…'}
  </section>
}
function Editor({kind,p,close,role}){
  const [file,select]=useState(p.file),[picker,toggle]=useState(false);
  const [rule,setRule]=useState(p.category||'attendance');
  const fixed=kind==='award'&&['lessons','activities'].includes(rule);
  const categories={home:['banner','text','image'],news:['platform','schools','events'],ticket:['suggestion','complaint']};
  const a=useAction();
  const field=(key,label,type='text',required=false)=><label>{label}
    <input type={type} name={key} required={required} defaultValue={p[key]??''} maxLength={key==='title'?180:1200}/></label>;
  return <form className="wc-box" onSubmit={e=>{
    e.preventDefault();
    const d=Object.fromEntries(new FormData(e.currentTarget));
    d.kind=kind;d.asset=file?.id||null;
    if(!role){
      for(const k of ['starts','ends','event_date'])if(!d[k])d[k]=null;
      if(fixed)d.audience='student';
      d.version=p.version||0;
    }
    a.run(async()=>{await send(role?'/send?role='+role:'/admin/posts'+(p.id?'?pid='+p.id:''),d,role);close(true)});
  }}>
    <h3>{role?(kind==='work'?'أرسل عملك للمراجعة دون بيانات شخصية. سيظهر للجميع بعد الموافقة.':'راسل الإدارة بخصوصية'):names[kind]}</h3>
    {field('title',kind==='faq'?'السؤال':kind==='partner'?'اسم المؤسسة':'العنوان','text',true)}
    <label>{kind==='faq'?'الإجابة':'التفاصيل'}<textarea name="body" maxLength={10000} required={['faq','news','notice','ticket'].includes(kind)} defaultValue={p.body}/></label>
    <div className="wc-grid">
      {categories[kind]&&<label>التصنيف<select name="category" defaultValue={p.category}>{categories[kind].map(k=><option key={k} value={k}>{labels[k]}</option>)}</select></label>}
      {kind==='award'&&<><label>شرط الاستحقاق<select name="category" value={rule} onChange={e=>setRule(e.target.value)}>{options(rules)}</select></label>
        <label>العدد المطلوب<input type="number" required min="1" max="100000" name="threshold" defaultValue={p.threshold||1}/></label></>}
      {['ad','notice','award','event'].includes(kind)&&<label>الفئة<select name="audience" key={String(fixed)} disabled={fixed} defaultValue={fixed?'student':p.audience}>{options(roles)}</select></label>}
      {kind==='event'&&field('event_date','يوم الفعالية','date',true)}
      {!role&&<>{field('starts','بداية العرض','date',kind==='ad')}{field('ends','آخر يوم للعرض','date',kind==='ad')}
        {field('url','رابط اختياري https','url')}
        <label>الحالة<select name="state" defaultValue={p.state||'draft'}>{options({draft:'مسودة',published:'نشر',archived:'أرشفة'})}</select></label></>}
    </div>
    {!role&&<small>توقيت فلسطين · عند النشر يصبح المرفق متاحًا للفئة المختارة. استخدمي صورة للشعار والوسام والرئيسية.</small>}
    {file&&<div className="wc-row">{role?file.filename:<FileView key={file.id} file={file}/>}
      <button type="button" onClick={()=>select(null)}>إزالة المرفق</button></div>}
    {!role&&<button type="button" onClick={()=>toggle(!picker)}>{picker?'إغلاق المكتبة':'رفع أو اختيار من مكتبة الوسائط'}</button>}
    {picker&&<Library choose={f=>{select(f);toggle(false)}}/>}
    {kind==='work'&&!file&&<Upload role={role} done={select}/>}
    <div className="wc-row"><button className="wc-go" disabled={a.busy||picker}>{role?'إرسال':'حفظ التغييرات'}</button>
      <button type="button" onClick={()=>close(false)}>إلغاء</button>{a.status}</div>
  </form>
}
function Roster({code}){
  const {data,error,reload}=useLoad('/admin/roster?ref='+encodeURIComponent(code));
  const a=useAction();
  if(!data)return error||'جارٍ التحميل…';
  return <><b>المسجلون · {data.length}</b>{a.status}
    {data.map(r=><form key={r.member+r.role} className="wc-row" onSubmit={e=>{
      e.preventDefault();const f=e.currentTarget.elements;
      a.run(async()=>{
        await send('/admin/mark?ref='+encodeURIComponent(code)+'&role='+r.role+'&member='+r.member,
          {version:r.version,result:f.result.value,attended:f.attended.checked});
        reload();
      });
    }}>
      <b>{r.name} · {roles[r.role]} #{r.member}</b>
      <label>حضر<input type="checkbox" name="attended" defaultChecked={r.attended}/></label>
      <label>نتيجة خاصة<input name="result" maxLength={600} defaultValue={r.result}/></label>
      <button disabled={a.busy}>حفظ النتيجة</button>
    </form>)}</>
}
function Card({p,role,reload,edit,today}){
  const [show,toggle]=useState(false),a=useAction();
  const action=path=>a.run(async()=>{await send(path+'&role='+role,null,role);reload()},'');
  const content=<><p dir="auto">{p.body}</p>
    {p.file&&<FileView file={p.file} id={p.id} role={role}/>}
    {p.url&&<a href={p.url} target="_blank" rel="noopener noreferrer">فتح الرابط ↗</a>}</>;
  if(role&&p.kind==='faq')return <details className="wc-box"><summary>{p.title}</summary>{content}</details>;
  return <article className="wc-box">
    <div className="wc-row"><strong>{states[p.state]} {labels[p.category]} {p.event_date}</strong>
      {p.author} {roles[p.role]} {!role&&roles[p.audience]} {p.starts&&' من '+p.starts} {p.ends&&' حتى '+p.ends}</div>
    <h3 dir="auto">{p.title}</h3>{content}
    {p.kind==='award'&&<b>{p.earned&&'★ حصلت على الوسام · '}{rules[p.category]} <bdi>{role?p.count+' / ':''}{p.threshold}</bdi></b>}
    {role?<>
      {p.reply&&<p>رد الإدارة · {p.reply}</p>}
      {p.kind==='notice'&&(p.read?<small>مقروء</small>:<button disabled={a.busy} onClick={()=>action('/read/'+p.id+'?version='+p.version)}>تحديد كمقروء</button>)}
      {p.kind==='event'&&(p.registered?<b>تم التسجيل {p.attended&&' · حضرت الفعالية'} {p.result&&' · نتيجتك '+p.result}</b>:
        p.event_date<today?'انتهى التسجيل':role==='guest'?'سجّل الدخول للمشاركة من حسابك':
          <button disabled={a.busy} onClick={()=>action('/register?ref='+encodeURIComponent(p.ref))}>سجّل في الفعالية</button>)}
    </>:['work','ticket'].includes(p.kind)?<form onSubmit={e=>{
      e.preventDefault();const state=e.nativeEvent.submitter.value,reply=e.currentTarget.elements.reply.value;
      a.run(async()=>{await send('/admin/review/'+p.id,{state,reply,version:p.version});reload()});
    }}>
      <label>رد خاص<textarea name="reply" defaultValue={p.reply} maxLength={4000} required={p.kind==='ticket'}/></label>
      <div className="wc-row">{(p.kind==='ticket'?['answered']:['published','rejected','archived']).map(k=>
        <button key={k} value={k} disabled={a.busy}>{({answered:'إرسال الرد',published:'موافقة ونشر للجميع',rejected:'رفض مع السبب',archived:'أرشفة'})[k]}</button>)}</div>
    </form>:<>
      <div className="wc-row">{p.external?<small>التعديل من قسم {labels[p.category]}</small>:<button onClick={()=>edit(p)}>تعديل أو أرشفة</button>}
        {p.kind==='event'&&<button onClick={()=>toggle(!show)}>التسجيل والحضور والنتائج</button>}</div>
      {show&&<Roster code={p.ref}/>}
    </>}
    {a.status}
  </article>
}
function Calendar({items,today,card}){
  const [month,change]=useState(today.slice(0,7)),[filter,pick]=useState('');
  const [y,m]=month.split('-').map(Number);
  function move(n){change(new Date(Date.UTC(y,m-1+n,1)).toISOString().slice(0,7));pick('')}
  const list=items.filter(p=>p.event_date.startsWith(filter==='*'?'':filter||month)).sort((a,b)=>a.event_date.localeCompare(b.event_date));
  return <>
    <section className="wc-box">
      <div className="wc-row"><button onClick={()=>move(-1)}>السابق</button><b>{month}</b>
        <button onClick={()=>move(1)}>التالي</button><button onClick={()=>pick('')}>كل الشهر</button>
        <button onClick={()=>pick('*')}>كل المواعيد ({items.length})</button></div>
      <div className="wc-days">{'أحد إثن ثلا أرب خمي جمع سبت'.split(' ').map(s=><small key={s}>{s}</small>)}
        {Array.from({length:new Date(y,m,0).getDate()},(_,i)=>{
          const day=month+'-'+String(i+1).padStart(2,'0'),count=items.filter(p=>p.event_date===day).length;
          return <button key={day} style={i?{}:{gridColumnStart:new Date(y,m-1,1).getDay()+1}} disabled={!count}
            aria-pressed={filter===day} onClick={()=>pick(day)}>{i+1}{count>0&&' · '+count}</button>
        })}
      </div>
    </section>
    {list.length?list.map(card):<p>لا توجد فعاليات في هذه الفترة.</p>}
  </>
}
function Panel({kind,role,data,reload,error}){
  const [item,edit]=useState(null),[q,search]=useState(''),[msg,say]=useState('');
  const canAdd=role?kind==='ticket'||(kind==='work'&&['student','teacher'].includes(role)):!['work','ticket'].includes(kind);
  if(!data)return error||'جارٍ التحميل…';
  if(item)return <Editor kind={kind} p={item} role={role} close={saved=>{
    edit(null);say(saved?(role?'تم الإرسال للإدارة':'تم الحفظ'):'');
    if(saved){search('');reload()}
  }}/>;
  const items=data.items.filter(p=>p.kind===kind&&[p.title,p.author,states[p.state],labels[p.category]].join(' ').includes(q.trim()));
  const mine=data.mine?.filter(p=>p.kind===kind)||[];
  const card=p=><Card key={p.ref} {...{p,role,reload,edit}} today={data.today}/>;
  return <>
    <div className="wc-row">{canAdd&&<button className="wc-go" onClick={()=>edit({})}>{role?(kind==='ticket'?'طلب جديد':'شارك عملك'):'＋ إضافة'}</button>}
      {!role&&<input type="search" aria-label="بحث" placeholder="بحث بالعنوان أو الحالة" value={q} onChange={e=>search(e.target.value)}/>}
      <span role="status">{msg}</span></div>
    {role&&canAdd&&<><h3>{kind==='ticket'?'طلباتي وردود الإدارة':'متابعة مشاركاتي'}</h3>
      {mine.length?mine.map(card):'لم ترسل شيئًا بعد.'}</>}
    {role&&kind==='work'&&<h3>أعمال منشورة</h3>}
    {kind==='event'?<Calendar items={items} today={data.today} card={card}/>:!(role&&kind==='ticket')&&
      (items.length?items.map(card):<p>لا توجد عناصر حاليًا.</p>)}
  </>
}
function Manage({kind}){
  const res=useLoad('/admin/posts?kind='+kind);
  return <><button onClick={res.reload}>تحديث</button><Panel kind={kind} {...res}/></>
}
export function AdminCommunity(){
  const {kind}=useParams();
  return <section className="wc" dir="rtl">
    <NavLink to="/admin/manage">→ إدارة المحتوى</NavLink><h1>{names[kind]}</h1>
    <div className="wc-row">{Object.entries(names).map(([k,v])=><NavLink key={k} to={'/admin/community/'+k}>{v}</NavLink>)}</div>
    {kind==='media'?<Library/>:Object.hasOwn(names,kind)&&<Manage key={kind} kind={kind}/>}
  </section>
}
function Window({close,initial,role,res}){
  const ref=useRef(null),[tab,select]=useState(initial);
  useEffect(()=>{const el=ref.current;el.showModal();return ()=>el.close()},[]);
  const tabs=role==='guest'?['home','ad','news','event','work','faq','partner']:
    ['notice','ad','news','event','award','work','ticket','faq','partner','home'];
  return <dialog className="wc" aria-label="مجتمع وي ماث" dir="rtl" ref={ref} onCancel={close} onKeyDown={e=>e.stopPropagation()}>
    <header className="wc-row"><b>مجتمع WE MATH</b><button onClick={res.reload}>تحديث</button><button onClick={close}>إغلاق ×</button></header>
    <div className="wc-row">{tabs.map(k=><button key={k} aria-pressed={tab===k} onClick={()=>select(k)}>{names[k]}</button>)}</div>
    <Panel key={tab} role={role} kind={tab} {...res}/>
  </dialog>
}
export function Community({role,compact}){
  const res=useLoad('/feed?role='+role,role);
  const {reload}=res;const [initial,open]=useState(''),[index,slide]=useState(0);
  const unread=res.data?.items.filter(p=>p.kind==='notice'&&!p.read).length||0;
  const slides=res.data?.items.filter(p=>p.kind==='ad'||(role==='guest'&&p.kind==='home'))||[];
  const current=slides[index%slides.length];
  useEffect(()=>{
    if(initial)return;
    const timer=setInterval(()=>{if(!document.hidden)reload()},120000);
    return ()=>clearInterval(timer);
  },[initial,reload]);
  useEffect(()=>{
    if(slides.length<2||initial||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const timer=setInterval(()=>slide(n=>n+1),8000);
    return ()=>clearInterval(timer);
  },[slides.length,initial]);
  function enter(k){open(k);res.reload()}
  if(role!=='guest'&&!auth(role))return null;
  return createPortal(<>
    <div className="wc wc-dock" dir="rtl">
      {!compact&&current&&<button className="wc-banner" onClick={()=>enter(current.kind)}>
        {current.file?.kind==='image'&&<FileView key={current.ref} file={current.file} id={current.id} role={role}/>}
        <span><b>{current.title}</b>{current.body}</span>
      </button>}
      <button className="wc-go" onClick={()=>enter(unread?'notice':current?.kind||'news')}>مجتمع WE MATH {unread>0&&' · '+unread+' جديد'}</button>
    </div>
    {initial&&<Window {...{initial,role,res}} close={()=>open('')}/>}
  </>,document.body)
}
