import { useEffect, useState } from 'react';
import { apiRequest } from '../../shared/api/client.js';

export function StudentSignal() {
  useEffect(()=>{
    const controller=new AbortController();
    function send(){
      if(document.visibilityState==='visible' && navigator.onLine!==false){
        apiRequest('/api/insights/signal',{method:'POST',signal:controller.signal})
          .catch(()=>{/* A missing signal expires on the server. */});
      }
    }
    send();
    const id=setInterval(send,45000);
    document.addEventListener('visibilitychange',send);
    window.addEventListener('online',send);
    return ()=>{
      controller.abort();
      clearInterval(id);
      document.removeEventListener('visibilitychange',send);
      window.removeEventListener('online',send);
    };
  },[]);
  return null;
}

export function FamilySignals({children}) {
  const [signals,setSignals]=useState({});
  useEffect(()=>{
    let controller,expiry;
    async function load(){
      controller?.abort();
      if(document.visibilityState!=='visible'||navigator.onLine===false){
        setSignals({});
        return;
      }
      controller=new AbortController();
      const signal=controller.signal;
      const started=Date.now();
      try {
        const response=await apiRequest('/api/insights/presence',{signal});
        if(signal.aborted)return;
        function refresh(){
          const active={};
          let next=Infinity;
          for(const [id,row] of Object.entries(response)){
            const remaining=started+row.seconds*1000-Date.now();
            active[id]={...row,online:remaining>0};
            if(remaining>0)next=Math.min(next,remaining);
          }
          setSignals(active);
          if(Number.isFinite(next))expiry=setTimeout(refresh,next+10);
        }
        clearTimeout(expiry);
        refresh();
      } catch { if(!signal.aborted){ clearTimeout(expiry);setSignals({}); } }
    }
    function reset(){clearTimeout(expiry);load();}
    load();
    const timer=setInterval(load,45000);
    window.addEventListener('offline',reset);
    window.addEventListener('online',reset);
    document.addEventListener('visibilitychange',reset);
    return ()=>{
      clearInterval(timer);clearTimeout(expiry);controller?.abort();
      window.removeEventListener('offline',reset);
      window.removeEventListener('online',reset);
      document.removeEventListener('visibilitychange',reset);
    };
  },[]);
  return children(signals);
}

export function Presence({value}){
  return <div className="wm-presence">
    <strong>{value?.online?'● متصل مؤخرًا':'○ حالة الاتصال غير معروفة'}</strong>
    {value?.last_signal&&<small>آخر إشارة من صفحة الطالب · {new Date(value.last_signal).toLocaleString('ar-PS',{timeZone:'Asia/Jerusalem',dateStyle:'short',timeStyle:'short'})}</small>}
  </div>;
}
