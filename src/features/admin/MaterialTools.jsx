import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {findDuplicates,exportWord} from './materials/materialsApi.js';
import VersionHistory from './materials/VersionHistory.jsx';
import PrintSheet from './materials/PrintSheet.jsx';
import AssessmentReview from './materials/AssessmentReview.jsx';
import {Preview} from './MediaEditor.jsx';
import PublishedItem from '../student/presentation/activity/PublishedItem.jsx';
import './material-tools.css';

export default function MaterialTools({form,books,admin,canPublish,locked,field,restore}){
 const [tab,open]=useState(''),[answers,key]=useState(false),[error,fail]=useState(''),[matches,found]=useState([]);
 const p=form.payload,r=p.rules||{},paper=['quiz','worksheet'].includes(form.module);
 const frozen=form.status==='archived';
 useEffect(()=>{
   const abort=new AbortController();
   const t=setTimeout(()=>{
    if(!form.title.trim()){found([]);return}
    findDuplicates(form.workspace_id, form.module, form.title, form.id, abort.signal)
      .then(ids=>{if(!abort.signal.aborted)found(ids)})
      .catch(()=>{if(!abort.signal.aborted)found([])});
   },450);
   return ()=>{clearTimeout(t);abort.abort()};
 },[form.title,form.workspace_id,form.module,form.id]);
 async function word(){
   fail('');
   try{
     await exportWord(form,answers);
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
 {tab==='versions'&&<VersionHistory {...{form,books,restore,canPublish,locked}}/>}
 {tab==='review'&&<AssessmentReview id={form.id}/>}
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
