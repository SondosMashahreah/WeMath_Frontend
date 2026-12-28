import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { useBlocker } from 'react-router-dom';
import { CheckpointContext, useCheckpointState } from '../../../../shared/activity/checkpoint.js';
import { easternDigits } from '../../../../shared/i18n/easternDigits.js';
import { useActivitySession } from './useActivitySession.js';
import PublishedItem from './PublishedItem.jsx';
import './activity.css';
const GOALS={quiz:'اختبر فهمك، ثم راجع تفسير إجاباتك.',worksheet:'طبّق الفكرة خطوة بخطوة وسجّل إجاباتك.',film:'شاهد الشرح وحدد الفكرة الرياضية الأساسية.',story_video:'اربط أحداث القصة بالفكرة الرياضية.',activity:'نفّذ التعليمات ولاحظ أثر خطواتك.',game:'جرّب وغيّر ولاحظ العلاقة بين الكميات والأشكال.'};
function ActivityBody({item,activity,tracking,readOnly,onNext,onBack,hasNext,onVideoPlay,inline}){
  const [stage,setStage]=useCheckpointState('workspace.stage',0),[shown,setShown]=useCheckpointState('workspace.hints',0),[ready]=useCheckpointState('workspace.ready',false),[restartError,setRestartError]=useState('');
  const row=tracking.session.row,metadata=item.game||item,hints=(metadata.hints||[]).filter(Boolean),goal=metadata.learning_goal||GOALS[activity],completed=row?.status==='completed';
  const leave=async fn=>{if(await tracking.save())fn?.();};
  async function finish(){await tracking.save(true);}
  async function restart(){try{setRestartError('');await tracking.restart();}catch(e){setRestartError(e.message);}}
  return <div className="activity-workspace" onPointerDownCapture={tracking.interact} onKeyDownCapture={tracking.interact}>
    {!inline && <><div className="activity-heading"><span>WE MATH / رحلة نشاط</span><h2>{item.title}</h2><p>{goal}</p></div>
    <ol className="activity-steps" aria-label="مراحل النشاط">{['أفهم الهدف','أجرّب وأتعلّم','أراجع إنجازي'].map((text,i)=><li key={text} aria-current={(completed?2:stage)===i?'step':undefined}><b>{easternDigits(i+1)}</b>{text}</li>)}</ol></>}
    <div className="activity-reading" key={item.content_id}>
    {tracking.error&&<div className="activity-error" role="alert"><p>لم يُحفظ آخر تعديل: {tracking.error}</p><button disabled={tracking.saving} onClick={()=>tracking.save()}>إعادة محاولة الحفظ</button><details><summary>فتح النسخة المحفوظة بدل هذه التغييرات</summary><p>سيتم استبدال التغييرات غير المحفوظة في هذه النافذة.</p><button disabled={tracking.saving} onClick={tracking.reload}>تحميل النسخة المحفوظة</button></details></div>}
    {row?.content_changed&&<p role="status">حدّث المعلم المادة. بدأت محاولة جديدة حتى لا تختلط إجاباتك بمحتوى مختلف.</p>}
    {inline && completed && <>
      {(item.questions?.length>0 || item.game) && <p role="status">هذه مراجعة لمحاولة محفوظة. للتعديل، ابدأ محاولة جديدة.</p>}
      <div inert={Boolean(item.questions?.length || item.game)}>
        <PublishedItem worksheet={activity==='worksheet'} story={activity==='story_video'} item={item} media={['film','story_video'].includes(activity)}/>
      </div>
    </>}
    {completed?<section className="activity-finish"><span className="activity-star">✦</span><h3>أحسنت، أنهيت النشاط</h3><p>{metadata.completion_message||'راجع ما اكتشفته، وجرّب شرح الفكرة بكلماتك.'}</p><div className="activity-metrics"><div><strong>{easternDigits(Math.floor(row.active_seconds/60))}:{easternDigits(String(row.active_seconds%60).padStart(2,'0'))}</strong><span>وقت تفاعل تقريبي</span></div><div><strong>{easternDigits(row.hints_used)}</strong><span>تلميحات مستخدمة</span></div>{activity!=='worksheet'&&row.result?.max_score&&<div><strong>{easternDigits(row.result.score)} / {easternDigits(row.result.max_score)}</strong><span>نتيجة تدريبية</span></div>}</div><p>إكمال النشاط لا يعني وحده إتقان المهارة. هذه محاولة تدريبية وليست علامة رسمية.</p>{restartError&&<p role="alert">{restartError}</p>}<div className="activity-actions"><button onClick={hasNext?onNext:onBack}>{hasNext?'الخطوة التالية ←':inline?'دروس الوحدة ←':'العودة إلى الدرس ←'}</button><button disabled={tracking.saving} onClick={restart}>بدء محاولة جديدة</button></div>{!inline&&<details><summary>مراجعة ما حفظته في هذه المحاولة</summary><div className="activity-review" inert><PublishedItem worksheet={activity==='worksheet'} story={activity==='story_video'} item={item} media={['film','story_video'].includes(activity)}/></div></details>}</section>:<>
      {!inline && stage===0?<section className="activity-intro"><span>قبل أن تبدأ</span><h3>ماذا ستتعلّم؟</h3><p>{goal}</p><p>{metadata.instructions||'اقرأ التعليمات، ثم جرّب بنفسك. يمكنك طلب تلميح أو العودة إلى النشاط لاحقًا.'}</p><button className="student-primary-button" onClick={()=>setStage(1)}>ابدأ التجربة ←</button></section>:<>
        {inline && (metadata.learning_goal || metadata.instructions) && !item.game &&
          <details className="ld-help"><summary>الهدف والتعليمات</summary><p>{goal}</p><p>{metadata.instructions}</p></details>}
        <PublishedItem worksheet={activity==='worksheet'} story={activity==='story_video'} item={item} media={['film','story_video'].includes(activity)} onVideoPlay={onVideoPlay}/>
        {(!inline || hints.length>0) && <aside className="activity-hints"><h3>مساعدة عند الحاجة</h3>{hints.length? <>{hints.slice(0,shown).map((hint,i)=><p key={i}><b>{easternDigits(i+1)}.</b> {hint}</p>)}<button disabled={shown>=hints.length} onClick={()=>{setShown(shown+1);tracking.hint();}}>{shown>=hints.length?'عرضت جميع التلميحات':'أحتاج تلميحًا'}</button></>:<p>لا توجد تلميحات إضافية من المعلم لهذا النشاط. عد إلى التعليمات وجرّب تغيير خطوة واحدة.</p>}</aside>}
      </>}
    </>}
    </div>
    {!completed && <div className="activity-controls">
        {(inline || stage!==0) && <div className="activity-next">{!inline && <><h3>{ready?'وصلت إلى نقطة مراجعة':'راجع تجربتك'}</h3><p>{ready?'راجع ما تعلّمته ثم احفظ إنجاز هذه المحاولة.':'عندما تنهي العمل، يمكنك تسجيل الإكمال بنفسك. هذا يسجّل المشاركة ولا يثبت إتقان المهارة.'}</p></>}{!readOnly&&<button disabled={tracking.saving} onClick={finish}>{tracking.saving?'جارٍ الحفظ…':'أنهيت النشاط — احفظ إنجازي'}</button>}</div>}
      <div className="activity-savebar"><span role="status">{readOnly?'معاينة فقط — لا يُسجّل تقدم':tracking.saving?'جارٍ الحفظ…':tracking.dirty?'تغييرات بانتظار الحفظ':'محفوظ في حسابك'}</span>{!readOnly&&<button disabled={tracking.saving} onClick={()=>tracking.save()}>حفظ الآن</button>}{!inline && <button disabled={tracking.saving} onClick={()=>leave(onBack)}>{readOnly?'العودة للدرس':'حفظ والعودة للدرس'}</button>}{hasNext&&<button disabled={tracking.saving} onClick={()=>inline?onNext():leave(onNext)}>النشاط التالي ←</button>}</div>
    </div>}
  </div>;
}
export default function ActivityWorkspace({lessonId,activity,item,readOnly,onReceipt,onSaved,...props}){
  const tracking=useActivitySession({lessonId,activity,resourceKey:String(item.content_id),readOnly});
  const receipt=tracking.session?.row;
  const previous=useRef(null);
  const notify=useEffectEvent(row=>{
    onReceipt?.(row);
    const last=previous.current;
    if(last && last.id===row.id && (row.status!==last.status || row.active_seconds!==last.active_seconds))onSaved?.();
    previous.current={id:row.id,status:row.status,active_seconds:row.active_seconds};
  });
  useEffect(()=>{if(receipt)notify(receipt);},[receipt]);
  const blocker=useBlocker(({currentLocation:a,nextLocation:b})=>
    !readOnly && (tracking.dirty || tracking.saving) &&
    (a.pathname!==b.pathname || a.search!==b.search || a.hash!==b.hash));
  const blocked=blocker.state==='blocked' && <LeaveDialog tracking={tracking} blocker={blocker}/>;
  if(!tracking.session)return <>{blocked}{tracking.error?<div role="alert" className="activity-error"><p>تعذّر فتح سجل التقدم: {tracking.error}</p><button onClick={tracking.reload}>إعادة المحاولة</button><p>يمكنك الاطلاع على المادة أدناه، لكن هذه المعاينة لا تحفظ التقدم.</p><PublishedItem worksheet={activity==='worksheet'} story={activity==='story_video'} item={item} media={['film','story_video'].includes(activity)}/></div>:<p role="status">جارٍ استعادة تقدمك في النشاط…</p>}</>;
  return <>{blocked}<CheckpointContext.Provider value={tracking.session.store}><ActivityBody key={tracking.session.row?.id||'preview'} item={item} activity={activity} tracking={tracking} readOnly={readOnly} {...props}/></CheckpointContext.Provider></>;
}

function LeaveDialog({tracking,blocker}) {
  const ref=useRef(null);
  const [busy,setBusy]=useState(false);
  useEffect(()=>{
    const dialog=ref.current;
    dialog.showModal();
    return ()=>dialog.close();
  },[]);
  async function save(){
    setBusy(true);
    try {
      if(await tracking.save()) blocker.proceed();
    } finally {setBusy(false);}
  }
  return <dialog ref={ref} className="activity-blocker" dir="rtl" role="alertdialog"
    aria-labelledby="leave-title" aria-describedby="leave-detail"
    onCancel={event=>{event.preventDefault();if(!busy)blocker.reset();}}>
    <h2 id="leave-title">هل تريد حفظ تقدّمك؟</h2>
    <p id="leave-detail">لديك تغييرات في النشاط. احفظها لتعود إلى نفس النقطة لاحقًا.</p>
    {tracking.error&&<p role="alert">{tracking.error}</p>}
    <button disabled={busy||tracking.saving} onClick={save}>{busy||tracking.saving?'جارٍ الحفظ…':'حفظ ثم متابعة'}</button>
    <button disabled={busy} onClick={()=>blocker.reset()}>البقاء في النشاط</button>
    <button disabled={busy||tracking.saving} onClick={()=>blocker.proceed()}>مغادرة دون حفظ</button>
  </dialog>;
}
