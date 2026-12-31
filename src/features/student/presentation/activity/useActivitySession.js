import {useCallback,useEffect,useRef,useState} from 'react';
import {apiRequest,getToken} from '../../../../shared/api/client.js';
import {createCheckpointStore} from '../../../../shared/activity/checkpoint.js';
import {clearDraft,restore,stash} from './pendingProgress.js';

function finished(item,activity,checkpoint){
  if(item.questions?.length||item.game)return checkpoint['workspace.ready']===true;
  const videos=(item.media||[]).filter(m=>m.kind==='video').map(m=>m.asset_id);
  if(item.url&&['film','story_video'].includes(activity))videos.push('source');
  if(videos.length)return videos.every(k=>checkpoint['ended.'+k]);
  return checkpoint['workspace.ready']===true;
}

export function useActivitySession({lessonId,activity,item,resourceKey,readOnly}){
  const [session,setSession]=useState(null),[error,setError]=useState(''),[saving,setSaving]=useState(false);
  const [dirty,setDirty]=useState(false),[retry,setRetry]=useState(0);
  const current=useRef(null),request=useRef(crypto.randomUUID()),stats=useRef({}),token=useRef(getToken());
  const owner=useRef(crypto.randomUUID()),restartKey=useRef(null);
  const install=useCallback(row=>{
    if(row?.deadline)row.until=Date.now()+Date.parse(row.deadline)-Date.parse(row.server_now);
    const draft=row&&restore(row);
    const store=createCheckpointStore(draft?.checkpoint??row?.checkpoint??{});
    const counters={seconds:Math.max(row?.active_seconds||0,draft?.seconds||0),
      hints:Math.max(row?.hints_used||0,draft?.hints||0),
      interactions:Math.max(row?.interactions||0,draft?.interactions||0),lastInput:0};
    stats.current=counters;
    const context={row,store,counters,dirty:!!draft?.checkpoint,flight:null,pending:null};
    current.current=context;
    store.onEngagement(()=>{if(document.visibilityState==='visible')counters.lastInput=Date.now()});
    store.onChange(()=>{
      if(current.current!==context||!context.row||context.row.status==='completed')return;
      context.dirty=true;setDirty(true);
    });
    setDirty(context.dirty);setSession({store,row});setSaving(false);
    setError(draft?.conflict?'تغيّر التقدّم في نافذة أخرى. عُرضت نسخة الحساب الأحدث.':'');
  },[]);
  useEffect(()=>{
    const controller=new AbortController();
    if(readOnly)install(null);
    else apiRequest('/api/learning/activities/start',{token:token.current,method:'POST',signal:controller.signal,
      body:{lesson_id:lessonId,activity,resource_key:resourceKey,request_key:request.current}})
      .then(row=>{if(!controller.signal.aborted)install(row)})
      .catch(e=>{if(!controller.signal.aborted)setError(e.message)});
    return ()=>{controller.abort();current.current=null};
  },[lessonId,activity,resourceKey,readOnly,retry,install]);

  const cache=useCallback(ctx=>{
    if(!ctx?.dirty)return true;
    const ok=stash(ctx.row,ctx.store,ctx.counters,owner.current,ctx.pending?.body.request_key);
    if(!ok&&current.current===ctx)setError('لا تتوفر مساحة للحفظ الدائم على الجهاز. أبقِ الصفحة مفتوحة حتى عودة الاتصال.');
    return ok;
  },[]);
  const save=useCallback(()=>{
    const ctx=current.current;
    if(!ctx?.row||ctx.row.status==='completed'||!ctx.dirty)return Promise.resolve(true);
    if(ctx.stopped)return Promise.resolve(false);
    if(ctx.flight)return ctx.flight;
    const {store,counters}=ctx;
    async function flush(){
      while(ctx.dirty&&ctx.row.status!=='completed'){
        if(!ctx.pending){
          const checkpoint=store.snapshot();
          ctx.pending={revision:store.version(),body:{version:ctx.row.version,request_key:crypto.randomUUID(),
            checkpoint,active_seconds:Math.floor(counters.seconds),interactions:counters.interactions,
            hints_used:counters.hints,complete:finished(item,activity,checkpoint)}};
        }
        const {body,revision}=ctx.pending;
        cache(ctx);
        try{
          const row=await apiRequest('/api/learning/activities/'+ctx.row.id,{method:'PUT',token:token.current,
            keepalive:new Blob([JSON.stringify(body)]).size<60000,body});
          if(row.deadline)row.until=ctx.row.until;
          if(row.deadline&&row.status==='completed'){
            clearDraft(row,owner.current);
            if(current.current===ctx)install(row);
            return true;
          }
          ctx.pending=null;ctx.row=row;
          counters.seconds=row.active_seconds+Math.max(0,counters.seconds-body.active_seconds);
          ctx.dirty=row.status!=='completed'&&(store.version()!==revision||counters.interactions>body.interactions||
            counters.hints>body.hints_used||counters.seconds>row.active_seconds);
          if(ctx.dirty)cache(ctx);else clearDraft(row,owner.current);
          if(current.current===ctx){
            setError('');setSession({store,row});setDirty(ctx.dirty);
          }
          if(store.version()===revision)break;
        }catch(e){
          if(e.status===422)ctx.pending=null;
          if([401,403,404,409,410].includes(e.status))ctx.stopped=true;
          const stored=cache(ctx);
          if((stored||ctx.stopped)&&current.current===ctx)setError(e.status?e.message:'الاتصال منقطع. بقيت إجاباتك على هذا الجهاز.');
          return false;
        }
      }
      return true;
    }
    setSaving(true);
    ctx.flight=flush().finally(()=>{ctx.flight=null;if(current.current===ctx)setSaving(false)});
    return ctx.flight;
  },[activity,item,cache,install]);
  const store=session?.store,active=!!session?.row&&session.row.status!=='completed';
  useEffect(()=>{
    const ctx=current.current;
    if(!active||!ctx||ctx.store!==store)return;
    let timer,backup;
    const sync=()=>{clearTimeout(timer);void save()};
    const schedule=()=>{
      clearTimeout(timer);timer=setTimeout(sync,450);
      if(!backup)backup=setTimeout(()=>{backup=null;cache(ctx)},150);
    };
    const unsubscribe=store.subscribe(schedule);
    if(ctx.dirty)schedule();
    const tick=setInterval(()=>{
      if(ctx.stopped)return;
      if(ctx.row.until&&Date.now()>=ctx.row.until){ctx.dirty=true;sync();return}
      const s=ctx.counters;
      if(document.visibilityState==='visible'&&Date.now()-s.lastInput<30000){
        s.seconds++;ctx.dirty=true;setDirty(true);
      }
    },1000);
    const periodic=setInterval(sync,10000);
    const warn=event=>{
      if(!ctx.dirty)return;
      cache(ctx);
      event.preventDefault();
      event.returnValue='';
    };
    window.addEventListener('beforeunload',warn);
    const leave=()=>{ctx.counters.lastInput=0;cache(ctx);sync()};
    const hide=()=>{if(document.visibilityState==='hidden')leave()};
    document.addEventListener('visibilitychange',hide);
    window.addEventListener('online',sync);
    window.addEventListener('pagehide',leave);
    return()=>{window.removeEventListener('beforeunload',warn);unsubscribe();clearTimeout(timer);clearTimeout(backup);clearInterval(tick);clearInterval(periodic);
      cache(ctx);document.removeEventListener('visibilitychange',hide);
      window.removeEventListener('online',sync);window.removeEventListener('pagehide',leave)};
  },[active,store,save,cache]);
  const interact=useCallback(()=>{
    const ctx=current.current;
    if(!ctx?.row||ctx.row.status==='completed')return;
    const now=Date.now(),s=ctx.counters;
    if(now-s.lastInput>500)s.interactions++;
    s.lastInput=now;ctx.dirty=true;setDirty(true);
  },[]);
  function hint(){interact();stats.current.hints=Math.min(3,stats.current.hints+1)}
  async function restart(){
    const ctx=current.current;
    if(readOnly||saving||ctx?.row?.status!=='completed')return;
    setSaving(true);restartKey.current??=crypto.randomUUID();
    try{
      const row=await apiRequest('/api/learning/activities/start',{token:token.current,method:'POST',
        body:{lesson_id:lessonId,activity,resource_key:resourceKey,request_key:restartKey.current,restart:true}});
      if(current.current===ctx){restartKey.current=null;install(row)}
    }finally{if(current.current===ctx)setSaving(false)}
  }
  return {session,error,saving,dirty,save,interact,hint,restart,stats,
    reload:()=>{request.current=crypto.randomUUID();setSession(null);setRetry(n=>n+1)}};
}
