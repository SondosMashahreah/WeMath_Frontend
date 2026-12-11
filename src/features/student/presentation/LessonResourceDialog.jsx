import { useSearchParams } from 'react-router-dom';
import ContentWorkspace from '../../../shared/presentation/ContentWorkspace.jsx';
import { useRemote } from '../../../shared/api/useRemote.js';
import { easternDigits } from '../../../shared/i18n/easternDigits.js';
import ActivityWorkspace from './activity/ActivityWorkspace.jsx';
import PublishedItem from './activity/PublishedItem.jsx';
export default function LessonResourceDialog({lessonId,activity,title,onClose,readOnlyChildId,onVideoPlay,activities=[],onSelectActivity}){
  const path=readOnlyChildId?`/api/parents/children/${readOnlyChildId}/lessons/${lessonId}`:`/api/learning/lessons/${lessonId}`;
  const {data,error,loading,reload}=useRemote(path),[params,setParams]=useSearchParams();
  const resource=data?.resources.find(item=>item.id===activity),items=resource?.items||(!resource?.demo&&(resource?.text||resource?.url)?[{...resource,content_id:'resource',title:resource.label}]:[]);
  const selected=Math.max(0,items.findIndex(i=>String(i.content_id)===params.get('resource'))),item=items[selected];
  const options=activities.filter(i=>i.id!=='@completed'),nextActivity=options[options.findIndex(i=>i.id===`@${activity}`)+1];
  function next(){if(selected+1<items.length)setParams({resource:String(items[selected+1].content_id)});else if(nextActivity)onSelectActivity(nextActivity.id);else onClose();}
  const navigation=<nav className="content-workspace-navigation" aria-label="موارد الدرس">{options.map(i=><button key={i.id} type="button" aria-current={i.id===`@${activity}`?'page':undefined} onClick={()=>onSelectActivity(i.id)}>{i.label}</button>)}</nav>;
  return <ContentWorkspace onBack={onClose} role={readOnlyChildId?'مساحة ولي الأمر':'مساحة الطالب'} title={resource?.label||'مساحة النشاط'} subtitle={title} navigation={navigation} note={readOnlyChildId?'معاينة فقط؛ لا تُسجّل أنشطة أو إنجازات لطفلك.':'تقدمك مرتبط بحسابك. احفظ تغييراتك لتكمل من جهاز آخر.'}>
    {loading&&<p role="status">جارٍ تحميل النشاط…</p>}{error&&<div role="alert"><p>{error.message}</p><button onClick={reload}>إعادة المحاولة</button></div>}
    {data&&<nav className="activity-breadcrumbs" aria-label="مسار النشاط"><span>الصف {easternDigits(data.book.grade||'')}</span><span>{data.book.period_label}</span><span>{data.book.title}</span><span>{data.unit_title}</span><span>{data.title}</span><strong>{resource?.label}</strong></nav>}
    {items.length>1&&<div className="activity-item-picker"><label>المادة داخل النشاط<select value={String(item?.content_id||'')} onChange={e=>setParams({resource:e.target.value})}>{items.map((i,n)=><option value={String(i.content_id)} key={i.content_id}>{easternDigits(n+1)}. {i.title}</option>)}</select></label><span>{easternDigits(selected+1)} / {easternDigits(items.length)}</span></div>}
    {item&&<ActivityWorkspace key={`${lessonId}-${activity}-${item.content_id}`} lessonId={lessonId} activity={activity} item={item} readOnly={Boolean(readOnlyChildId)} onVideoPlay={onVideoPlay} onBack={onClose} onNext={next} hasNext={selected+1<items.length||Boolean(nextActivity)}/>}
    {resource?.demo&&<div className="activity-empty"><h2>المحتوى المعتمد قادم</h2><p>هذا القسم يحتوي مثالًا تجريبيًا، ولا يُسجَّل كإنجاز. ستظهر الأنشطة هنا بعد نشرها للدرس.</p>{resource.text&&<PublishedItem item={{...resource,title:resource.label,content_id:'demo'}}/>}</div>}
    {!loading&&!error&&!resource&&<p role="status">لا يوجد محتوى متاح لهذا المورد حاليًا.</p>}
    {resource&&!resource.demo&&!items.length&&<p role="status">لم تُنشر مادة لهذا النشاط بعد.</p>}
  </ContentWorkspace>;
}
