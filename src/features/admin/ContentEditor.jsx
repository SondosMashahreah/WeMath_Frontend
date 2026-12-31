import {readDrafts, forgetDraft, saveProblem} from './materials/draftRecovery.js';
import {download} from './api.js';
import MaterialTools from './MaterialTools.jsx';
import {PlanFields} from '../platform/presentation/Notebook.jsx';
import FamilyFields from './FamilyFields.jsx';
import LibraryFields from './LibraryFields.jsx';
import ActionDialog, { Feedback, ask, notify } from '../../shared/feedback/ActionDialog.jsx';
import './authoring.css';
import GameBuilder from "../../shared/games/GameBuilder.jsx";
import { emptyGame } from "../../shared/games/model.js";
import MediaEditor from './MediaEditor.jsx';
import { dayValid } from "../../shared/calendar/dates.js";
import ExamInput from '../../shared/exams/ExamInput.jsx';
import ExamBuilder from './ExamBuilder.jsx';
import { flushSync } from "react-dom";
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useBlocker, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { loadMaterial, saveDraft, setStatus } from './materials/materialsApi.js';
import { useCmsData } from './useCmsData.js';
import { STATUS } from './constants.js';
const initial = { game: null, media: [], summary: '', body: '', source_url: '', lesson_id: '', category: '', event_date: '', organizer: '', audience: '', location: '', registration_start: '', registration_end: '', attachments: [], questions: [], results: '', examples: [] };
function curriculumBookLabel(book) {
  const semester = { 1: 'الفصل الأول', 2: 'الفصل الثاني' }[book.semester];
  const period = semester || book.period_label?.trim();
  const grade = 'الصف ' + book.grade;
  const track = book.classification_label?.trim();
  return [grade, track, period || book.title || book.id].filter(Boolean).join(' · ');
}

export default function ContentEditor({ me }) {
  const { id } = useParams(), [params] = useSearchParams(), navigate = useNavigate();
  const {state}=useLocation();
  const back=state?.back;
  const defaultCategory = me.modules[params.get('module')]?.categories?.general ? 'general' : '';
  const [form, setForm] = useState(() => id ? null : { title: '', workspace_id: Number(params.get('workspace')), module: params.get('module') || '', payload: { ...initial, ...(['competition_guide','workshop_guide'].includes(params.get('module'))?{collection:params.get('collection')||'guide'}:{}), lesson_id:params.get('lesson') || '', category:defaultCategory, ...(['teachers','students'].includes(params.get('audience'))?{lesson_audience:params.get('audience')}:{}), ...(['competitions','competition_guide','workshop_guide','workshops','initiatives'].includes(params.get('module')) ? { competition_key:params.get('competition_key')||null, category: params.get('category') || '', event_date: dayValid(params.get('event_date')) ? params.get('event_date') : '' } : {}) }, status: 'draft' }), [error, setError] = useState(''), [notice, setNotice] = useState(''), [busy, setBusy] = useState(false), [dirty, setDirty] = useState(false), [uploadBusy, setUploadBusy] = useState(false);
  const editor = useRef(null);
  const blocker = useBlocker(({ currentLocation, nextLocation }) => (dirty || uploadBusy || busy) && (currentLocation.pathname !== nextLocation.pathname || currentLocation.search !== nextLocation.search));
  const catalog = useCmsData('/api/curriculum/catalog');
  useEffect(() => {
    const controller = new AbortController();
    if (id) loadMaterial(id,controller.signal).then(setForm).catch(e => { if (!controller.signal.aborted) setError(e.message); });
    return () => controller.abort();
  }, [id, params]);
  useEffect(() => { const warn = e => { if (dirty || uploadBusy || busy) { e.preventDefault(); e.returnValue = ''; } }; window.addEventListener('beforeunload', warn); return () => window.removeEventListener('beforeunload', warn); }, [dirty, uploadBusy, busy]);
  const manualTitle=useRef(false);
  const lessonId=form?.payload.lesson_id;
  const label=form?.module==='quiz'?'اختبار':me.modules[form?.module]?.label;
  useEffect(()=>{
    if(id||manualTitle.current||!label||!catalog.data?.books)return;
    const lesson=catalog.data.books.flatMap(b=>b.units||[]).flatMap(u=>u.lessons||[]).find(l=>l.id===lessonId);
    const title=lesson ? (label+' – '+lesson.title).slice(0,180) : '';
    setForm(old=>old.title===title?old:{...old,title});
  },[id,label,lessonId,catalog.data]);
  const patch = values => { setForm(old => ({ ...old, ...values })); setDirty(true); setNotice(''); };
  const field = (name, value) => { setForm(old => ({ ...old, payload: { ...old.payload, [name]: value } })); setDirty(true); setNotice(''); };
  const attempted=useRef(null);
  const draftKey='wm.cms.local.'+me.id+'.'+(id||params.toString());
  const [slot]=useState(()=>draftKey+'::'+crypto.randomUUID());
  const [createKey,setCreateKey]=useState(()=>crypto.randomUUID());
  const [backups,setBackups]=useState([]);
  const [storageError,setStorageError]=useState(false);
  const [blocked,setBlocked]=useState('');
  const [offline,setOffline]=useState(()=>!navigator.onLine);
  const saving=useRef(false);
  const restored=useRef(null);
  function exportDraft(value) {
    download('WeMath-draft.json', JSON.stringify({title:value.title,payload:value.payload},null,2),'application/json');
  }
  function dismiss(item) {
    try { forgetDraft(localStorage,item); } catch { setStorageError(true); }
    setBackups(items=>items.filter(other=>other.key!==item.key));
  }
  useEffect(()=>{
    try { setBackups(readDrafts(localStorage,draftKey)); } catch { setStorageError(true); }
    const online=()=>{attempted.current=null;setOffline(false)};
    const disconnected=()=>setOffline(true);
    window.addEventListener('online',online);
    window.addEventListener('offline',disconnected);
    return ()=>{window.removeEventListener('online',online);window.removeEventListener('offline',disconnected)};
  },[draftKey]);
  useEffect(()=>{
    if(!form||!dirty||form.status==='archived')return;
    try {
      localStorage.setItem(slot,JSON.stringify({form,createKey,stamp:Date.now()}));
      setStorageError(false);
    } catch { setStorageError(true); }
  },[form,dirty,slot,createKey]);
  useEffect(()=>{
    if(!form||!dirty||offline||blocked||busy||uploadBusy||form.status!=='draft'||form.title.trim().length<2||attempted.current===form||blocker.state==='blocked')return;
    const timer=setInterval(()=>{
      if(document.querySelector('[role="dialog"],dialog[open]'))return;
      clearInterval(timer);
      attempted.current=form;
      void save(null,false,true);
    },2400);
    return ()=>clearInterval(timer);
  },[form,dirty,busy,uploadBusy,blocker.state,offline,blocked]);
  async function save(event, leaving = false, auto = false) {
    event?.preventDefault();
    if (busy || uploadBusy || saving.current || offline || blocked) return;
    if (leaving && !editor.current.checkValidity()) {
      flushSync(() => blocker.reset());
      editor.current.reportValidity();
      return;
    }
    saving.current=true;
    setBusy(true); setError('');
    try {
      const saved = await saveDraft(id,form,createKey);
      if(!saved?.id || !saved.version) throw new Error('تعذّر تأكيد الحفظ. راجعي قائمة المواد.');
      try { localStorage.removeItem(slot); } catch { setStorageError(true); }
      if(restored.current) dismiss(restored.current);
      restored.current=null;
      flushSync(() => { setForm(saved); setDirty(false); setBusy(false); }); if(!auto)notify('تم حفظ المسودة بنجاح.');
      if (leaving) { blocker.proceed(); return; }
      if (!id) navigate(`/admin/content/${saved.id}`, { replace: true, state });
    } catch (e) { if (leaving) blocker.reset(); setBlocked(saveProblem(e.status)); setError(e.message); } finally { saving.current=false; setBusy(false); }
  }
  async function transition(status) {
    const action = {review:'إرسال للمراجعة', published:'نشر على المنصة', archived:'نقل للسلة وسحب من المنصة', draft:'استعادة كمسودة'}[status];
    if (busy || dirty || uploadBusy || !await ask(action + ' «' + form.title + '»؟', action)) return;
    setBusy(true); setError('');
    try { setForm(await setStatus(id,status,form.version)); setNotice(({published:'تم نشر المادة على المنصة.', archived:'تم نقل المادة للسلة وسحبها من المنصة.', review:'تم إرسال المادة للمراجعة.', draft:'تمت استعادة المادة كمسودة.'})[status]); }
    catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  if (!form) return <div className="cms-panel">{error ? <><Feedback message={error}/><Link to="/admin">العودة إلى لوحة الإدارة</Link></> : 'جاري فتح النموذج…'}</div>;
  const config = me.modules[form.module], workspace = me.workspaces.find(w => w.id === form.workspace_id);
  if (!config || !workspace || ((!id || !me.is_admin) && !workspace.modules.includes(form.module))) return <div role="alert" className="cms-panel">اختاري لوحة وقسمًا مسموحًا من <Link to="/admin">الرئيسية</Link>.</div>;
  const fileGroup=['competition_guide','workshop_guide'].includes(form.module);
  const paper = ['quiz','worksheet','parent_quiz'].includes(form.module);
  const TitleField=paper?ExamInput:"input";
  const canPublish = me.is_admin || workspace.can_publish;
  const books = catalog.data?.books || [], chosenBook = books.find(b => b.units?.some(u => u.lessons?.some(l => l.id === form.payload.lesson_id)));
  return <>
    {blocker.state === "blocked" && <ActionDialog
      title={uploadBusy ? 'رفع الملف مستمر' : busy ? 'الطلب قيد التنفيذ' : 'تغييرات غير محفوظة'}
      message={uploadBusy ? 'مغادرة الصفحة ستوقف الرفع الحالي.' : busy ? 'انتظري انتهاء الطلب قبل المغادرة.' : 'هل تريدين حفظ تعديلاتك قبل مغادرة الصفحة؟'}
      onDismiss={() => { blocker.reset(); }}>
      <button type="button" onClick={() => blocker.reset()}>{uploadBusy ? 'متابعة الرفع' : 'متابعة التحرير'}</button>
      {!busy && !uploadBusy && !offline && !blocked && dirty && <button type="button" data-primary="" onClick={() => save(null,true)}>حفظ ومغادرة</button>}
      {!busy && <button type="button" data-danger="" onClick={() => blocker.proceed()}>{uploadBusy ? 'إيقاف الرفع والمغادرة' : 'مغادرة دون حفظ'}</button>}
    </ActionDialog>}
    {back&&<Link to={back}>→ العودة إلى القسم</Link>}
    <div className="cms-heading"><div><span className="cms-eyebrow">{workspace.name} / {config.label}</span><h1>{['workshops','competitions'].includes(form.module)?(id?'تعديل الحدث':'إضافة حدث'):form.module==='initiatives'?(id?'تعديل المنشور':'إضافة منشور'):id?'تحرير المادة':'إضافة مادة جديدة'}</h1><p>اختاري مكان عرض المادة، ثم أضيفي المحتوى واحفظي المسودة.</p></div><span className={`cms-badge ${form.status}`}>{STATUS[form.status]}</span></div>
    {params.get("lesson") && <div className="wm-links"><Link to="/admin/coverage">→ خريطة اكتمال المحتوى</Link><strong>{chosenBook && curriculumBookLabel(chosenBook)} · {chosenBook?.units.find(u => u.lessons.some(l => l.id === form.payload.lesson_id))?.title} · {chosenBook?.units.flatMap(u => u.lessons).find(l => l.id === form.payload.lesson_id)?.title}</strong></div>}
    {!back && form.module === 'workshops' && <p><Link to={`/admin/workshops?${new URLSearchParams({ workspace: form.workspace_id, category: form.payload.category || 'directorates', ...(form.payload.event_date ? { month: form.payload.event_date.slice(0, 7), day: form.payload.event_date, view: 'day' } : {}) })}`}>← العودة إلى تقويم الورشات</Link> · الموعد مطلوب لنشر الورشة؛ يمكن حفظ المسودة قبل تحديده.</p>}
    {offline && <p role="status">انقطع الاتصال. سيعود الحفظ التلقائي للمسودات عند عودة الإنترنت. أبقي الصفحة مفتوحة.</p>}
    {storageError && <p role="alert">تعذّر استخدام التخزين المحلي. احتفظي بنسخة قبل المغادرة.</p>}
    {blocked && <p role="alert">{blocked} <a href={id ? '/admin/content/'+id : '/admin/manage'} target="_blank" rel="noopener noreferrer">مراجعة في تبويب جديد</a></p>}
    {(dirty || blocked) && (offline || storageError || blocked || error) && <button type="button" onClick={()=>exportDraft(form)}>تنزيل نسخة نصية من التعديلات</button>}
    {!dirty && backups.map(item=><section className="cms-panel" key={item.key}>
      <p>مسودة محلية غير متزامنة · {item.form.title}</p>
      {item.form.version===form.version && form.status!=='archived' ?
        <button type="button" onClick={()=>{
          restored.current=item;
          if(!id && item.createKey)setCreateKey(item.createKey);
          manualTitle.current=true;
          patch({title:item.form.title,payload:item.form.payload});
        }}>استعادة التعديلات</button> : <p>نسخة مختلفة عن الحالية. نزّليها للمقارنة.</p>}
      <button type="button" onClick={()=>exportDraft(item.form)}>تنزيل النص</button>
      <button type="button" onClick={async()=>{if(await ask('حذف النسخة المحلية؟','حذف'))dismiss(item)}}>تجاهل</button>
    </section>)}
    <div inert={busy||undefined}><MaterialTools key={id||'new'} form={form} books={books} admin={me.is_admin} canPublish={canPublish}
      locked={dirty||busy||uploadBusy} field={field} restore={values=>{manualTitle.current=true;patch({...values,status:'draft'})}}/></div>
    <form ref={editor} inert={busy || undefined} className="cms-panel cms-editor wm-author" onSubmit={save}>
      {error && <Feedback message={error} clear={setError} tone="error"/>}{notice && <Feedback message={notice} clear={setNotice} tone="success"/>}
      {form.module==='assistant'&&<p>تظهر الإرشادات للجميع في صفحة Algo. لا تضع بيانات شخصية أو مفاتيح اتصال هنا.</p>}
      {form.module.startsWith('parent_')&&<p>هذه المادة متاحة للأهل المسجّلين فقط بعد النشر.</p>}
      <div className="wm-basics"><label>عنوان المادة *<TitleField required minLength={2} maxLength={180} value={form.title} onChange={e => {manualTitle.current=!!e.target.value.trim();patch({ title: e.target.value });}} placeholder={config.resource?'يُقترح العنوان عند اختيار الدرس':'اكتبي عنوانًا واضحًا للمادة'} /></label>
      {form.module === 'class_activity' && <p>النشاط الصفي مخصّص للمعلّمين فقط.</p>}
      {config.resource && workspace.team_type === 'admin' && !['plan','game','class_activity'].includes(form.module) &&
        <label>جمهور الدرس<select value={form.payload.lesson_audience || 'students'} onChange={e => field('lesson_audience', e.target.value)}>
          <option value="students">الطلاب</option><option value="teachers">المعلمون</option>
        </select></label>}
      {config.family ? <FamilyFields module={form.module} config={config} payload={form.payload} field={field} catalog={catalog} bookLabel={curriculumBookLabel}/> : config.scopes ?
        <LibraryFields config={config} catalog={catalog} payload={form.payload} change={payload=>patch({payload})}
          busy={uploadBusy} bookLabel={curriculumBookLabel}/> : config.resource ? <div className="cms-grid two"><label>الكتاب والصف<select disabled={form.module==='plan'&&!!form.payload.lesson_id&&!!(id||form.payload.preparation)} value={chosenBook?.id || ''} onChange={e => { const book = books.find(b => b.id === e.target.value); field('lesson_id', book?.units?.find(unit => unit.lessons?.length)?.lessons[0].id || ''); }}><option value="">اختاري الكتاب</option>{books.map(b => <option key={b.id} value={b.id}>{curriculumBookLabel(b)}</option>)}</select></label><label>الدرس<select disabled={form.module==='plan'&&!!form.payload.lesson_id&&!!(id||form.payload.preparation)} value={form.payload.lesson_id} onChange={e => field('lesson_id', e.target.value)}><option value="">اختاري الدرس</option>{chosenBook?.units?.map(u => <optgroup key={u.id} label={u.title}>{u.lessons.map(l => <option key={l.id} value={l.id}>{l.title}</option>)}</optgroup>)}</select></label>{catalog.error && <Feedback message={"تعذّر تحميل المنهاج. " + catalog.error}/>}</div> : form.module!=='assistant'&&<label>التصنيف<select value={form.payload.category} onChange={e => patch({payload:{...form.payload,category:e.target.value,competition_key:null}})}><option value="">اختاري التصنيف</option>{Object.entries(config.categories).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>}
      {fileGroup&&<label>مكان عرض الملفات<select value={form.payload.collection||'guide'} onChange={e=>field('collection',e.target.value)}>
        <option value="calendar">التقويم</option><option value="archive">الأرشيف</option><option value="guide">الأدلة</option>
      </select></label>}
      {['competitions','competition_guide'].includes(form.module)&&form.payload.category==='scientific'&&<label>تقويم المسابقة المحلية
        <select value={form.payload.competition_key||''} onChange={e=>field('competition_key',e.target.value||null)}>
          <option value="">اختاري المسابقة</option>
          <option value="local-math-tools">إنتاج وسائل الرياضيات التعليمية</option>
          <option value="local-inclusive-math-tools">إنتاج وسائل الرياضيات التعليمية لذوي الإعاقة</option>
          <option value="local-super-pi">سوبر باي فلسطين</option>
        </select></label>}
      </div>
      {paper && <ExamBuilder goal={form.payload.learning_goal||''} onGoal={value=>field('learning_goal',value)} module={form.module} sources={form.payload.word_sources} onMetadata={(data,source)=>{
        setForm(old=>({...old,title:old.title.trim()?old.title:data.title,payload:{...old.payload,
          body:old.payload.body.trim()?old.payload.body:data.instructions,
          word_sources:source?[...(old.payload.word_sources||[]),source]:old.payload.word_sources}}));
      }} audience={form.module==='parent_quiz'?'parents':form.payload.lesson_audience||(workspace.team_type==='teachers'?'teachers':'students')} questions={form.payload.questions} onChange={value=>field('questions',value)}
        workspaceId={form.workspace_id} bankAllowed={me.is_admin || workspace.modules.includes('quiz')}
        title={form.title} instructions={form.payload.body} onInstructions={value=>field('body',value)}
        worksheet={form.module==='worksheet'}/>}
      {form.module==='plan'&&form.payload.lesson_id&&<PlanFields key={form.payload.lesson_id} value={form.payload.preparation||{steps:form.payload.body}} onChange={value=>field('preparation',value)}/>}
      {!paper && form.module!=='plan' && <label>{fileGroup?'وصف الملفات (اختياري)':form.module==='assistant'?'نص التعليمات *':form.module==='initiatives'?'نص المبادرة أو قصة النجاح': ['workshops','competitions'].includes(form.module)?'تفاصيل الحدث':'التفاصيل / التعليمات'}<textarea rows={7} maxLength={30000} value={form.payload.body} onChange={e => field('body', e.target.value)} placeholder="أضيفي المحتوى والتعليمات هنا" /></label>}
      {['workshops', 'competitions'].includes(form.module) && <fieldset><legend>تفاصيل الموعد والتسجيل</legend><div className="cms-grid two">{[['event_date', 'تاريخ الفعالية', 'date'], ['registration_start', 'بداية التسجيل', 'date'], ['registration_end', 'نهاية التسجيل', 'date'], ['organizer', 'الجهة المنظمة'], ['audience', 'الفئة المستهدفة'], ['location', 'المكان']].map(([key, label, type]) => <label key={key}>{label}<input type={type || 'text'} value={form.payload[key] || ''} onChange={e => field(key, e.target.value)} /></label>)}</div>{form.module === 'competitions' && <label>رابط النتائج<input type="url" dir="ltr" value={form.payload.results} onChange={e => field('results', e.target.value)} /></label>}</fieldset>}

      {form.module === 'game' && (form.payload.game ? <><GameBuilder value={form.payload.game} onChange={value => field('game', value)} title={form.title} workspaceId={form.workspace_id} bankAllowed={me.is_admin || workspace.modules.includes('quiz')} /><details><summary>إزالة القالب الإلكتروني</summary><p>هذا يزيل محتوى اللعبة من المسودة؛ لن يتغير المنشور حتى إعادة النشر.</p><button type="button" onClick={async () => { if (await ask('إزالة قالب اللعبة من المسودة؟', 'إزالة القالب')) field('game', null); }}>إزالة القالب</button></details></> : <button type="button" onClick={() => field('game', emptyGame())}>إنشاء لعبة إلكترونية</button>)}
      {!paper && (config.teacherLibrary || ['film','parent_video','story_video','activity','class_activity','game','parent_games','t_slides','competition_guide','workshop_guide','assistant','initiatives','competitions','workshops'].includes(form.module)) &&
        <details className="wm-upload" open={['film','parent_video','t_slides','competition_guide','workshop_guide','assistant','initiatives','competitions','workshops'].includes(form.module)||undefined}>
          <summary>{fileGroup?'إرفاق الملفات':form.module==='assistant'?'صور توضيحية (اختياري)':['workshops','competitions'].includes(form.module)?'صورة الحدث':form.module==='initiatives'?'إضافة صورة أو فيديو':['film','parent_video'].includes(form.module)?'إضافة فيديو':form.module==='t_slides'?'رفع العرض التقديمي':form.module==='story_video'?'إضافة صورة أو فيديو للقصة':config.teacherLibrary||form.module==='plan'?'إضافة ملف للمعلّم':['game','parent_games'].includes(form.module)?'رفع لعبة HTML':'إضافة محتوى بصري أو تفاعلي'}</summary>
        <MediaEditor teacherLibrary={!!config.teacherLibrary} category={form.payload.category} value={form.payload.media || []} onChange={items => field('media', items)} workspaceId={form.workspace_id} module={form.module} onBusy={setUploadBusy} /></details>}
      <div className="cms-actions"><button className="cms-primary" disabled={busy || uploadBusy || offline || !!blocked || form.status === 'archived'}>{busy ? 'جاري الحفظ…' : 'حفظ المسودة'}</button>{id && <><button type="button" disabled={busy || uploadBusy || dirty || form.status === 'archived'} onClick={() => transition('review')}>إرسال للمراجعة</button>{canPublish && <><button type="button" disabled={busy || uploadBusy || dirty || form.status==='archived'} onClick={() => transition('published')}>نشر على المنصة</button><button type="button" disabled={busy || uploadBusy || dirty} onClick={() => transition('archived')}>نقل للسلة وسحب من المنصة</button></>}{form.status === 'archived' && <button type="button" disabled={busy || uploadBusy || dirty} onClick={() => transition('draft')}>استعادة كمسودة</button>}</>}</div>
      <p className="cms-muted">{dirty ? 'تغييرات بانتظار الحفظ. تُحفظ المسودات تلقائيًا بعد التوقف عن الكتابة.' : 'أي تعديل على مادة منشورة يبقى مسودة؛ النسخة المنشورة لا تتغير حتى تعيدي نشرها أو تسحبيها بنقلها للسلة.'}</p>
    </form>
  </>;
}
