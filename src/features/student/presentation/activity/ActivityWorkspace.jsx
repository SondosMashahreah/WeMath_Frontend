import { useState } from 'react';
import { useBlocker } from 'react-router-dom';
import { CheckpointContext, useCheckpointState } from '../../../../shared/activity/checkpoint.js';
import { easternDigits } from '../../../../shared/i18n/easternDigits.js';
import { useActivitySession } from './useActivitySession.js';
import PublishedItem from './PublishedItem.jsx';
import './activity.css';
const GOALS={quiz:'اختبر فهمك، ثم راجع تفسير إجاباتك.',worksheet:'طبّق الفكرة خطوة بخطوة وسجّل إجاباتك.',film:'شاهد الشرح وحدد الفكرة الرياضية الأساسية.',story_video:'اربط أحداث القصة بالفكرة الرياضية.',activity:'نفّذ التعليمات ولاحظ أثر خطواتك.',game:'جرّب وغيّر ولاحظ العلاقة بين الكميات والأشكال.'};
function ActivityBody({item,activity,tracking,readOnly,onNext,onBack,hasNext,onVideoPlay}){
  const [stage,setStage]=useCheckpointState('workspace.stage',0),[shown,setShown]=useCheckpointState('workspace.hints',0),[ready]=useCheckpointState('workspace.ready',false),[restartError,setRestartError]=useState('');
  const row=tracking.session.row,metadata=item.game||item,hints=(metadata.hints||[]).filter(Boolean),goal=metadata.learning_goal||GOALS[activity],completed=row?.status==='completed';
  const leave=async fn=>{if(await tracking.save())fn?.();};
  async function finish(){await tracking.save(true);}
  async function restart(){try{setRestartError('');await tracking.restart();}catch(e){setRestartError(e.message);}}
  return <div className="activity-workspace" onPointerDownCapture={tracking.interact} onKeyDownCapture={tracking.interact}>
    <div className="activity-heading"><span>WE MATH / رحلة نشاط</span><h2>{item.title}</h2><p>{goal}</p></div>
    <ol className="activity-steps" aria-label="مراحل النشاط">{['أفهم الهدف','أجرّب وأتعلّم','أراجع إنجازي'].map((text,i)=><li key={text} aria-current={(completed?2:stage)===i?'step':undefined}><b>{easternDigits(i+1)}</b>{text}</li>)}</ol>
    {tracking.error&&<div className="activity-error" role="alert"><p>لم يُحفظ آخر تعديل: {tracking.error}</p><button disabled={tracking.saving} onClick={()=>tracking.save()}>إعادة محاولة الحفظ</button><details><summary>فتح النسخة المحفوظة بدل هذه التغييرات</summary><p>سيتم استبدال التغييرات غير المحفوظة في هذه النافذة.</p><button disabled={tracking.saving} onClick={tracking.reload}>تحميل النسخة المحفوظة</button></details></div>}
    {row?.content_changed&&<p role="status">حدّث المعلم المادة. بدأت محاولة جديدة حتى لا تختلط إجاباتك بمحتوى مختلف.</p>}
    {completed?<section className="activity-finish"><span className="activity-star">✦</span><h3>أحسنت، أنهيت النشاط</h3><p>{metadata.completion_message||'راجع ما اكتشفته، وجرّب شرح الفكرة بكلماتك.'}</p><div className="activity-metrics"><div><strong>{easternDigits(Math.floor(row.active_seconds/60))}:{easternDigits(String(row.active_seconds%60).padStart(2,'0'))}</strong><span>وقت تفاعل تقريبي</span></div><div><strong>{easternDigits(row.hints_used)}</strong><span>تلميحات مستخدمة</span></div>{row.result?.max_score&&<div><strong>{easternDigits(row.result.score)} / {easternDigits(row.result.max_score)}</strong><span>نتيجة تدريبية</span></div>}</div><p>إكمال النشاط لا يعني وحده إتقان المهارة. هذه محاولة تدريبية وليست علامة رسمية.</p>{restartError&&<p role="alert">{restartError}</p>}<div className="activity-actions"><button onClick={hasNext?onNext:onBack}>{hasNext?'الخطوة التالية ←':'العودة إلى الدرس ←'}</button><button disabled={tracking.saving} onClick={restart}>بدء محاولة جديدة</button></div><details><summary>مراجعة ما حفظته في هذه المحاولة</summary><div className="activity-review" inert><PublishedItem item={item} media={['film','story_video'].includes(activity)}/></div></details></section>:<>
      {stage===0?<section className="activity-intro"><span>قبل أن تبدأ</span><h3>ماذا ستتعلّم؟</h3><p>{goal}</p><p>{metadata.instructions||'اقرأ التعليمات، ثم جرّب بنفسك. يمكنك طلب تلميح أو العودة إلى النشاط لاحقًا.'}</p><button className="student-primary-button" onClick={()=>setStage(1)}>ابدأ التجربة ←</button></section>:<>
        <PublishedItem item={item} media={['film','story_video'].includes(activity)} onVideoPlay={onVideoPlay}/>
        <aside className="activity-hints"><h3>مساعدة عند الحاجة</h3>{hints.length? <>{hints.slice(0,shown).map((hint,i)=><p key={i}><b>{easternDigits(i+1)}.</b> {hint}</p>)}<button disabled={shown>=hints.length} onClick={()=>{setShown(shown+1);tracking.hint();}}>{shown>=hints.length?'عرضت جميع التلميحات':'أحتاج تلميحًا'}</button></>:<p>لا توجد تلميحات إضافية من المعلم لهذا النشاط. عد إلى التعليمات وجرّب تغيير خطوة واحدة.</p>}</aside>
        <div className="activity-next"><h3>{ready?'وصلت إلى نقطة مراجعة':'راجع تجربتك'}</h3><p>{ready?'راجع ما تعلّمته ثم احفظ إنجاز هذه المحاولة.':'عندما تنهي العمل، يمكنك تسجيل الإكمال بنفسك. هذا يسجّل المشاركة ولا يثبت إتقان المهارة.'}</p>{!readOnly&&<button disabled={tracking.saving} onClick={finish}>{tracking.saving?'جارٍ الحفظ…':'أنهيت النشاط — احفظ إنجازي'}</button>}</div>
      </>}
      <div className="activity-savebar"><span role="status">{readOnly?'معاينة فقط — لا يُسجّل تقدم':tracking.saving?'جارٍ الحفظ…':tracking.dirty?'تغييرات بانتظار الحفظ':'محفوظ في حسابك'}</span>{!readOnly&&<button disabled={tracking.saving} onClick={()=>tracking.save()}>حفظ الآن</button>}<button disabled={tracking.saving} onClick={()=>leave(onBack)}>{readOnly?'العودة للدرس':'حفظ والعودة للدرس'}</button>{hasNext&&<button disabled={tracking.saving} onClick={()=>leave(onNext)}>النشاط التالي ←</button>}</div>
    </>}
  </div>;
}
export default function ActivityWorkspace({lessonId,activity,item,readOnly,...props}){
  const tracking=useActivitySession({lessonId,activity,resourceKey:String(item.content_id),readOnly});
  const blocker=useBlocker(({currentLocation,nextLocation})=>!readOnly&&(tracking.dirty||tracking.saving)&&(currentLocation.pathname+currentLocation.search!==nextLocation.pathname+nextLocation.search));
  const blocked=blocker.state==='blocked'&&<div className="activity-blocker" role="alertdialog" aria-label="تقدم غير محفوظ"><p>بعض تقدمك لم يُحفظ بعد.</p><button onClick={async()=>{if(await tracking.save())blocker.proceed();}}>حفظ ثم متابعة</button><button onClick={()=>blocker.reset()}>البقاء في النشاط</button><button onClick={()=>blocker.proceed()}>مغادرة دون حفظ التغييرات الأخيرة</button></div>;
  if(!tracking.session)return <>{blocked}{tracking.error?<div role="alert" className="activity-error"><p>تعذّر فتح سجل التقدم: {tracking.error}</p><button onClick={tracking.reload}>إعادة المحاولة</button><p>يمكنك الاطلاع على المادة أدناه، لكن هذه المعاينة لا تحفظ التقدم.</p><PublishedItem item={item} media={['film','story_video'].includes(activity)}/></div>:<p role="status">جارٍ استعادة تقدمك في النشاط…</p>}</>;
  return <>{blocked}<CheckpointContext.Provider value={tracking.session.store}><ActivityBody key={tracking.session.row?.id||'preview'} item={item} activity={activity} tracking={tracking} readOnly={readOnly} {...props}/></CheckpointContext.Provider></>;
}
