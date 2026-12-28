import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {createPortal} from 'react-dom';
import {API_BASE_URL} from '../../shared/api/client.js';
import {cmsRequest,getAdminToken,download} from './api.js';
import {useCmsData} from './useCmsData.js';
import {Preview} from './MediaEditor.jsx';
import PublishedItem from '../student/presentation/activity/PublishedItem.jsx';
import QuestionPreview from '../../shared/exams/QuestionPreview.jsx';
import MathText from '../../shared/exams/MathText.jsx';
import {easternDigits as n} from '../../shared/i18n/easternDigits.js';
import './material-tools.css';

function Papers({url}){
 const [rev,set]=useState(0),[error,fail]=useState('');
 const {data,error:problem}=useCmsData(url+'/papers',rev);
 if(!data)return <p>{problem||'تحميل النتائج…'}</p>;
 const {questions,wrong,pending,count}=data;
 async function grade(e,a){
   e.preventDefault();
   const points=Number(e.currentTarget.elements.points.value);
   try{
     await cmsRequest(url+'/papers',{method:'POST',body:{index:a.index,attempt:a.id,points}});
     fail('');set(v=>v+1);
   }catch(err){fail(err.message)}
 }
 return <section><h3>الأخطاء في النسخة المنشورة · {count} محاولات مكتملة</h3>
 {count>0&&wrong.map((value,i)=>({value,i})).sort((a,b)=>b.value-a.value).map(({value,i})=>{
   const graded=count-pending.filter(a=>a.index===i).length;
   return <p key={i}><MathText>{questions[i].prompt}</MathText> · {graded?value+' من '+graded+' دون العلامة الكاملة':'بانتظار التصحيح'}</p>
 })}
 <h3>إجابات بانتظار التصحيح · {pending.length}</h3>{error&&<p role="alert">{error}</p>}
 {pending.map(a=><form key={a.id+'-'+a.index} onSubmit={e=>grade(e,a)}>
   <b>{a.name} · السؤال {a.index+1}</b>
   <QuestionPreview question={questions[a.index]}/>
   <p>إجابة الطالب</p>
   {typeof a.answer==='object'&&a.answer!==null?Array.isArray(a.answer)?a.answer.join('، '):Object.entries(a.answer).map(([key,v])=><p key={key}>خلية {key.split('-').map(i=>Number(i)+1).join(' / ')} · {String(v)}</p>):<MathText>{String(a.answer??'بلا إجابة')}</MathText>}
   <label>العلامة من {questions[a.index].points}<input type="number" name="points" min="0" max={questions[a.index].points} required/></label>
   <button>اعتماد العلامة</button></form>)}</section>
}
function Versions({form,restore,canPublish,locked,books}){
 const [rev,set]=useState(0),[target,choose]=useState(''),[date,when]=useState(''),[error,fail]=useState(''),[copy,created]=useState(null);
 const url='/api/cms/content/'+form.id;
 const {data,error:loadError}=useCmsData(url+'/timeline',rev+':'+form.version);
 const due=data?.items[0]?.due;
 async function run(fn){
   fail('');
   try{await fn();set(v=>v+1)}catch(e){fail(e.message)}
 }
 function release(due){return run(()=>cmsRequest(url+'/release',{method:'POST',body:{version:form.version,due}}))}
 const names={baseline:'نسخة سابقة',create:'إنشاء',edit:'تعديل',published:'نشر',archived:'نقل للسلة',draft:'استعادة',review:'طلب مراجعة'};
 return <section>
 <p>أضاف المادة · {data?.author||'—'}</p>
 {(error||loadError)&&<p role="alert">{error||loadError}</p>}
 {form.status!=='archived'&&<>
 {canPublish&&['draft','review'].includes(form.status)&&<div>
 {due?<><p>النشر في {new Date(due).toLocaleString('ar')} · تعديل النسخة يلغي الجدولة</p>
 <button disabled={locked} onClick={()=>release(null)}>إلغاء الجدولة</button></>:<>
 <label>النشر بتوقيت جهازك<input type="datetime-local" value={date} onChange={e=>when(e.target.value)}/></label>
 <button disabled={!date||locked} onClick={()=>release(new Date(date).toISOString())}>جدولة النشر</button>
 {data?.items[0]?.error&&<p>{data.items[0].error}</p>}</>}</div>}
 {form.payload.lesson_id&&<div><label>نسخ المسودة إلى درس آخر<select value={target} onChange={e=>{choose(e.target.value);created(null)}}>
 <option value="">اختاري الدرس</option>
 {books.map(b=><optgroup key={b.id} label={b.title+' · '+(b.period_label||'')}>{b.units?.flatMap(u=>u.lessons?.filter(l=>l.id!==form.payload.lesson_id).map(l=><option value={l.id} key={l.id}>{u.title} · {l.title}</option>))}</optgroup>)}</select></label>
 <button disabled={locked||!target||!!copy} onClick={()=>run(async()=>created(await cmsRequest('/api/cms/content',{method:'POST',body:{
   title:form.title,module:form.module,workspace_id:form.workspace_id,payload:{...form.payload,lesson_id:target}
 }})))}>إنشاء نسخة مستقلة</button>{copy&&<Link to={'/admin/content/'+copy.id}>فتح النسخة ←</Link>}</div>}
 </>}
 <h3>سجل النسخ</h3>
 <div className="mt-log">{data?.items.map(r=><p key={r.version}>#{r.version} · {names[r.action]} · {r.full_name||'—'} · {new Date(r.stamp).toLocaleString('ar')}
 {r.version!==form.version&&form.status!=='archived'&&<button disabled={locked} onClick={()=>run(async()=>restore(await cmsRequest(url+'/timeline/'+r.version)))}>استعادة كمسودة</button>}</p>)}</div></section>
}

function PrintSheet({form,answers}){
 return createPortal(<article dir="rtl" className="mt-paper" data-math-digits="">
 <header>WE MATH · {answers?'مفتاح الإجابة':'نسخة الطالب'}</header><h1>{n(form.title)}</h1>
 <p>الاسم  …………………………　الصف  ……………　التاريخ  ……………</p>
 <MathText>{n(form.payload.body)}</MathText>
 {form.payload.questions.map((q,i,qs)=><section key={i}>
 {q.section&&q.section!==qs[i-1]?.section&&<h3><MathText>{n(q.section)}</MathText></h3>}
 <b>السؤال {n(i+1)}</b><QuestionPreview question={{...q,prompt:n(q.prompt),options:q.options.map(n),solution:n(q.solution),explanation:n(q.explanation),points:n(q.points??1),grid:q.grid?.map(row=>row.map(n))}} worksheet={form.module==='worksheet'} answers={answers}/>
 </section>)}</article>,document.body)
}

export default function MaterialTools({form,books,admin,canPublish,locked,field,restore}){
 const [tab,open]=useState(''),[answers,key]=useState(false),[error,fail]=useState(''),[matches,found]=useState([]);
 const p=form.payload,r=p.rules||{},paper=['quiz','worksheet'].includes(form.module);
 const frozen=form.status==='archived';
 useEffect(()=>{
   const abort=new AbortController();
   const t=setTimeout(()=>{
    if(!form.title.trim()){found([]);return}
    cmsRequest('/api/cms/similar?'+new URLSearchParams({workspace_id:form.workspace_id,module:form.module,title:form.title,exclude:form.id||0}),{signal:abort.signal})
      .then(found).catch(()=>found([]));
   },450);
   return ()=>{clearTimeout(t);abort.abort()};
 },[form.title,form.workspace_id,form.module,form.id]);
 async function word(){
   fail('');
   try{
     const response=await fetch(API_BASE_URL+'/api/cms/content/'+form.id+'/word?version='+form.version+'&answers='+answers,{headers:{Authorization:'Bearer '+getAdminToken()}});
     if(!response.ok)throw Error('تعذر التصدير. تأكدي من حفظ أحدث نسخة.');
     download(form.title+(answers?' - الإجابات':' - الطالب')+'.docx',await response.blob(),response.headers.get('content-type'));
   }catch(e){fail(e.message)}
 }
 function btn(id,label){return <button type="button" aria-pressed={tab===id} onClick={()=>open(tab===id?'':id)}>{label}</button>}
 return <aside className="mt-panel">
 <nav>{btn('view','معاينة الطالب')}{paper&&btn('paper','الإعدادات والطباعة')}
 {form.id&&btn('versions','النسخ والجدولة')}
 {admin&&form.id&&form.module==='quiz'&&btn('review','التصحيح وتحليل الأخطاء')}</nav>
 {!!matches.length&&<p>عنوان مطابق في نفس القسم · {matches.map(id=><Link key={id} to={'/admin/content/'+id}> #{id} </Link>)}</p>}
 {tab==='view'&&<div className="activity-workspace"><PublishedItem key={form.version} worksheet={form.module==='worksheet'} media={['film','story_video'].includes(form.module)}
 item={{...p,title:form.title,text:p.body,url:p.source_url}} gallery={p.media?.map(m=><Preview key={m.asset_id} item={m}/>)}/></div>}
 {tab==='versions'&&<Versions {...{form,books,restore,canPublish,locked}}/>}
 {tab==='review'&&<Papers url={'/api/cms/content/'+form.id}/>}
 {paper&&tab==='paper'&&<>
 <fieldset disabled={frozen}><legend>إعدادات المحاولة · اتركي الحقول فارغة لعدم التقييد</legend>
 <div className="mt-grid">
 {Object.entries({minutes:'المدة بالدقائق من فتح النشاط',attempts:'عدد المحاولات'}).map(([k,label])=><label key={k}>{label}
 <input type="number" min="1" max={k==='minutes'?1440:undefined} value={r[k]??''} onChange={e=>field('rules',{...r,[k]:e.target.value?Number(e.target.value):null})}/></label>)}
 {Object.entries({shuffle_questions:'خلط الأسئلة',shuffle_options:'خلط خيارات الاختيار المتعدد'}).map(([k,label])=><label key={k}>
 <input type="checkbox" checked={!!r[k]} onChange={e=>field('rules',{...r,[k]:e.target.checked})}/>{label}</label>)}
 </div></fieldset>
 <p>بعد انتهاء الوقت تُحتسب آخر إجابات وصلت للخادم.</p>
 <nav><label><input type="checkbox" checked={answers} onChange={e=>key(e.target.checked)}/> مع الإجابات المتوفرة</label>
 <button onClick={()=>window.print()}>طباعة أو حفظ PDF</button>
 <button disabled={locked||!form.id} onClick={word}>Word · النسخة المحفوظة</button></nav>
 {error&&<p role="alert">{error}</p>}
 <PrintSheet {...{form,answers}}/></>}
 </aside>
}
