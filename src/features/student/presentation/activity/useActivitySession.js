import { useCallback, useEffect, useRef, useState } from 'react';
import { apiRequest, getToken } from '../../../../shared/api/client.js';
import { createCheckpointStore } from '../../../../shared/activity/checkpoint.js';
export function useActivitySession({lessonId,activity,resourceKey,readOnly}) {
  const [session,setSession]=useState(null),[error,setError]=useState(''),[saving,setSaving]=useState(false),[restarting,setRestarting]=useState(false),[dirty,setDirty]=useState(false),[retry,setRetry]=useState(0);
  const token=useRef(getToken()),restartRequest=useRef(null);
  const current=useRef(null),pending=useRef(null),flight=useRef(null),mounted=useRef(true),request=useRef(crypto.randomUUID()),stats=useRef({seconds:0,hints:0,interactions:0,lastInput:0});
  useEffect(()=>{mounted.current=true;const controller=new AbortController();
    if(readOnly){const store=createCheckpointStore();current.current={store,row:null};setSession(current.current);return()=>{mounted.current=false;};}
    apiRequest('/api/learning/activities/start',{token:token.current,method:'POST',signal:controller.signal,body:{lesson_id:lessonId,activity,resource_key:resourceKey,request_key:request.current}}).then(row=>{if(controller.signal.aborted)return;const store=createCheckpointStore(row.checkpoint);store.onEngagement(()=>{if(document.visibilityState==='visible'&&current.current?.row?.status!=='completed')stats.current.lastInput=Date.now();});stats.current={seconds:row.active_seconds,hints:row.hints_used,interactions:row.interactions,lastInput:0};store.onChange(()=>{if(mounted.current&&current.current?.row?.status!=='completed')setDirty(true);});current.current={row,store};setSession(current.current);setError('');setDirty(false);}).catch(e=>{if(!controller.signal.aborted)setError(e.message);});
    return()=>{controller.abort();mounted.current=false;};
  },[lessonId,activity,resourceKey,readOnly,retry]);
  const save=useCallback(async function persist(complete=false){
    if(readOnly||!current.current?.row||current.current.row.status==='completed')return true;
    if(flight.current){const result=await flight.current;return result?persist(complete):false;}
    const {row,store}=current.current;
    if(!pending.current)pending.current={revision:store.version(),body:{version:row.version,request_key:crypto.randomUUID(),checkpoint:store.snapshot(),active_seconds:Math.floor(stats.current.seconds),hints_used:stats.current.hints,interactions:stats.current.interactions,complete}};
    const {body,revision}=pending.current;setSaving(true);
    const run=async()=>{try{const saved=await apiRequest(`/api/learning/activities/${row.id}`,{token:token.current,method:'PUT',body});pending.current=null;stats.current.seconds=saved.active_seconds+Math.max(0,stats.current.seconds-body.active_seconds);current.current.row=saved;if(mounted.current){setSession({...current.current});setError('');setDirty(saved.status!=='completed'&&(store.version()!==revision||Math.floor(stats.current.seconds)>saved.active_seconds||stats.current.interactions>body.interactions||stats.current.hints>body.hints_used));}return true;}catch(e){if(mounted.current)setError(e.status===409?`${e.message}. احتفظ بتغييراتك هنا أو أعد فتح النسخة المحفوظة.`:e.message);return false;}finally{flight.current=null;if(mounted.current)setSaving(false);}};
    flight.current=run();const ok=await flight.current;
    if(ok&&current.current.row.status!=='completed'&&(complete||store.version()!==revision||stats.current.hints>body.hints_used||stats.current.interactions>body.interactions))return persist(complete);
    return ok;
  },[readOnly]);
  useEffect(()=>{if(!session?.row||session.row.status==='completed')return;
    const timer=setInterval(()=>{const now=Date.now();if(document.visibilityState==='visible'&&now-stats.current.lastInput<30000){stats.current.seconds+=1;setDirty(true);}},1000);
    const autosave=setInterval(()=>{save();},15000);
    const visibility=()=>{if(document.visibilityState==='hidden'){stats.current.lastInput=0;save();}};
    document.addEventListener('visibilitychange',visibility);
    return()=>{clearInterval(timer);clearInterval(autosave);document.removeEventListener('visibilitychange',visibility);};
  },[session?.row,save]);
  useEffect(()=>{const warn=e=>{if(dirty||saving){e.preventDefault();e.returnValue='';}};window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn);},[dirty,saving]);
  function interact(){if(readOnly||current.current?.row?.status==='completed')return;const now=Date.now();if(now-stats.current.lastInput>500)stats.current.interactions++;stats.current.lastInput=now;setDirty(true);}
  function hint(){stats.current.hints=Math.min(3,stats.current.hints+1);setDirty(true);}
  async function restart(){
    if(restarting||!await save())return;
    setRestarting(true);restartRequest.current??=crypto.randomUUID();
    try{
      const row=await apiRequest('/api/learning/activities/start',{token:token.current,method:'POST',body:{lesson_id:lessonId,activity,resource_key:resourceKey,request_key:restartRequest.current,restart:true}});
      restartRequest.current=null;if(!mounted.current)return;
      const store=createCheckpointStore(row.checkpoint);store.onEngagement(()=>{if(document.visibilityState==='visible'&&current.current?.row?.status!=='completed')stats.current.lastInput=Date.now();});store.onChange(()=>{if(current.current?.row?.status!=='completed')setDirty(true);});current.current={row,store};pending.current=null;stats.current={seconds:row.active_seconds,hints:row.hints_used,interactions:row.interactions,lastInput:0};setSession(current.current);setDirty(false);setError('');
    }finally{if(mounted.current)setRestarting(false);}
  }
  return {session,error,saving:saving||restarting,dirty,save,interact,hint,restart,reload:()=>{request.current=crypto.randomUUID();pending.current=null;setSession(null);setRetry(n=>n+1);},stats};
}
