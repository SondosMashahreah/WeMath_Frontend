import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { useBlocker } from 'react-router-dom';
import { CheckpointContext, useCheckpointState } from '../../../../shared/activity/checkpoint.js';
import { easternDigits } from '../../../../shared/i18n/easternDigits.js';
import { useActivitySession } from './useActivitySession.js';
import PublishedItem from './PublishedItem.jsx';
import './activity.css';
import ImportedPractice from '../../../../shared/exams/ImportedPractice.jsx';

function Retry({item,row,worksheet}){
  const [answers,set]=useState({}),[checked,check]=useState(false);
  const wrong=item.questions.filter((q,i)=>q.options?.length?row.checkpoint.answers?.[i]!==q.correct:
    row.result?.marks?.[i]<q.points);
  if(!wrong.length)return null;
  return <details><summary>تدرّب على أخطائي فقط · {easternDigits(wrong.length)}</summary>
    <p>تدريب مستقل لا يغيّر نتيجتك ولا يستهلك محاولة.</p>
    <ImportedPractice worksheet={worksheet} questions={wrong} answers={answers} checked={checked}
      change={(i,v)=>{set({...answers,[i]:v});check(false)}} check={()=>check(true)}
      reset={()=>{set({});check(false)}}/></details>
}
function Clock({until}){
  const [now,set]=useState(Date.now);
  useEffect(()=>{const t=setInterval(()=>set(Date.now()),500);return ()=>clearInterval(t)},[]);
  const left=Math.max(0,Math.ceil((until-now)/1000));
  return <strong role="timer">{left?'الوقت المتبقي '+easternDigits(Math.floor(left/60))+':'+easternDigits(String(left%60).padStart(2,'0')):'انتهى الوقت، تُحتسب آخر إجابات وصلت للخادم'}</strong>
}
const GOALS={quiz:'اختبر فهمك، ثم راجع تفسير إجاباتك.',worksheet:'طبّق الفكرة خطوة بخطوة وسجّل إجاباتك.',film:'شاهد الشرح وحدد الفكرة الرياضية الأساسية.',story_video:'اربط أحداث القصة بالفكرة الرياضية.',activity:'نفّذ التعليمات ولاحظ أثر خطواتك.',game:'جرّب وغيّر ولاحظ العلاقة بين الكميات والأشكال.'};
function ActivityBody({item,activity,tracking,readOnly,onVideoPlay,inline}){
  const [stage,setStage]=useCheckpointState('workspace.stage',0),[shown,setShown]=useCheckpointState('workspace.hints',0),[restartError,setRestartError]=useState('');
  const row=tracking.session.row,metadata=item.game||item,hints=(metadata.hints||[]).filter(Boolean),goal=metadata.learning_goal||GOALS[activity],completed=row?.status==='completed';
  const end=useRef(null);
  const store=tracking.session.store;
  // For reading-only resources, require the end to be in view in an active tab.
  useEffect(()=>{
    const marker=end.current;
    if(!marker||readOnly||completed||item.questions?.length||item.game||item.media?.some(m=>m.kind==='video')||
      (item.url&&['film','story_video'].includes(activity)))return;
    let visible=false,seconds=0;
    const reader=marker.closest('.activity-reading');
    const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting});
    observer.observe(marker);
    const engage=tracking.interact;
    function frameFocus(){
      if(reader?.contains(document.activeElement)&&document.activeElement.tagName==='IFRAME')engage();
    }
    const timer=setInterval(()=>{
      const stats=tracking.stats.current;
      if(document.visibilityState!=='visible'||!stats.interactions||Date.now()-stats.lastInput>30000)return;
      seconds++;
      if(!visible||seconds<12||stats.seconds<5)return;
      if(reader?.querySelector('.wm-pages nav button:last-child:not(:disabled)'))return;
      const embedded=(item.media||[]).filter(m=>m.kind==='html');
      if(embedded.some(m=>store.read('orbit.'+m.asset_id,null)?.solved===false))return;
      if(embedded.length&&document.activeElement?.tagName!=='IFRAME'&&!embedded.every(m=>store.read('orbit.'+m.asset_id,null)?.solved))return;
      store.write('workspace.ready',true);
      clearInterval(timer);
    },1000);
    reader?.addEventListener('wheel',engage,{passive:true});
    window.addEventListener('blur',frameFocus);
    return ()=>{observer.disconnect();clearInterval(timer);
      reader?.removeEventListener('wheel',engage);window.removeEventListener('blur',frameFocus)};
  },[store,completed,readOnly,item,activity,stage,tracking.stats,tracking.interact]);
  async function restart(){try{setRestartError('');await tracking.restart();}catch(e){setRestartError(e.message);}}
  return <div className="activity-workspace" onPointerDownCapture={tracking.interact} onKeyDownCapture={tracking.interact}>
    {!inline && <><div className="activity-heading"><span>WE MATH / رحلة نشاط</span><h2>{item.title}</h2><p>{goal}</p></div>
    <ol className="activity-steps" aria-label="مراحل النشاط">{['أفهم الهدف','أجرّب وأتعلّم','أراجع إنجازي'].map((text,i)=><li key={text} aria-current={(completed?2:stage)===i?'step':undefined}><b>{easternDigits(i+1)}</b>{text}</li>)}</ol></>}
    <div className="activity-reading" key={item.content_id}>
    {!completed&&row?.until&&<Clock until={row.until}/>}
    {item.rules?.attempts&&<p>المحاولات المسموحة لكل نسخة {easternDigits(item.rules.attempts)}</p>}
    {tracking.error&&<p role="alert">تعذّرت المزامنة. {tracking.error}</p>}
      {!inline && stage===0?<section className="activity-intro"><span>قبل أن تبدأ</span><h3>ماذا ستتعلّم؟</h3><p>{goal}</p><p>{metadata.instructions||'اقرأ التعليمات، ثم جرّب بنفسك. يمكنك طلب تلميح أو العودة إلى النشاط لاحقًا.'}</p><button className="student-primary-button" onClick={()=>setStage(1)}>ابدأ التجربة ←</button></section>:<>
        {inline && (metadata.learning_goal || metadata.instructions) && !item.game &&
          <details className="ld-help"><summary>الهدف والتعليمات</summary><p>{goal}</p><p>{metadata.instructions}</p></details>}
        <div inert={completed&&Boolean(item.questions?.length||item.game)}>
        <PublishedItem attempt={row} worksheet={activity==='worksheet'} story={activity==='story_video'} item={item} media={['film','story_video'].includes(activity)} onVideoPlay={onVideoPlay}/>
        </div>
        <div ref={end} aria-hidden="true" style={{height:1}}/>
        {completed&&(item.questions?.length>0||item.game)&&!readOnly&&
          <button type="button" disabled={tracking.saving} onClick={restart}>بدء محاولة جديدة</button>}
        {completed&&!!item.questions?.length&&!readOnly&&<Retry key={row.id} row={row} item={item} worksheet={activity==='worksheet'}/>}
        {restartError&&<p role="alert">{restartError}</p>}
        {(!inline || hints.length>0) && <aside className="activity-hints"><h3>مساعدة عند الحاجة</h3>{hints.length? <>{hints.slice(0,shown).map((hint,i)=><p key={i}><b>{easternDigits(i+1)}.</b> {hint}</p>)}<button disabled={shown>=hints.length} onClick={()=>{setShown(shown+1);tracking.hint();}}>{shown>=hints.length?'عرضت جميع التلميحات':'أحتاج تلميحًا'}</button></>:<p>لا توجد تلميحات إضافية من المعلم لهذا النشاط. عد إلى التعليمات وجرّب تغيير خطوة واحدة.</p>}</aside>}
      </>}
    </div>
  </div>;
}
export default function ActivityWorkspace({lessonId,activity,item,readOnly,onReceipt,onSaved,...props}){
  const tracking=useActivitySession({lessonId,activity,item,resourceKey:String(item.content_id),readOnly});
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
  const latest=useRef(null);
  const flush=useEffectEvent(async b=>{
    await Promise.race([tracking.save(),new Promise(resolve=>setTimeout(resolve,3500))]);
    if(latest.current===b&&b.state==='blocked')b.proceed();
  });
  useEffect(()=>{
    latest.current=blocker;
    if(blocker.state==='blocked')void flush(blocker);
    return ()=>{latest.current=null};
  },[blocker]);
  if(!tracking.session)return <>{tracking.error?<div role="alert" className="activity-error"><p>تعذّر فتح سجل التقدم: {tracking.error}</p><button onClick={tracking.reload}>إعادة المحاولة</button><p>يمكنك الاطلاع على المادة أدناه، لكن هذه المعاينة لا تحفظ التقدم.</p><PublishedItem worksheet={activity==='worksheet'} story={activity==='story_video'} item={item} media={['film','story_video'].includes(activity)}/></div>:<p role="status">جارٍ تحميل النشاط…</p>}</>;
  return <><CheckpointContext.Provider value={tracking.session.store}><ActivityBody key={tracking.session.row?.id||'preview'} item={item} activity={activity} tracking={tracking} readOnly={readOnly} {...props}/></CheckpointContext.Provider></>;
}
