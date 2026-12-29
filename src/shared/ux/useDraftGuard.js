import {useEffect,useRef} from 'react';
import {useBlocker} from 'react-router-dom';
import {ask} from '../feedback/ActionDialog.jsx';

export function useDraftGuard(dirty, saving) {
  const saved=useRef(false);
  const blocker=useBlocker(({currentLocation,nextLocation})=>
    !saved.current && (dirty || saving) &&
    (currentLocation.pathname !== nextLocation.pathname || currentLocation.search !== nextLocation.search));
  useEffect(()=>{
    if (!dirty && !saving) return;
    function warn(event) {
      if (!saved.current) {event.preventDefault();event.returnValue='';}
    }
    window.addEventListener('beforeunload',warn);
    return ()=>window.removeEventListener('beforeunload',warn);
  },[dirty,saving]);
  const prompt=useRef(false);
  useEffect(()=>{
    if(blocker.state!=='blocked' || prompt.current)return;
    if(saving){blocker.reset();return;}
    prompt.current=true;
    ask('لم تُحفظ التغييرات في حسابك. يمكنك البقاء لحفظها قبل المغادرة.','مغادرة دون حفظ')
      .then(leave=>{
        prompt.current=false;
        if(leave)blocker.proceed();
        else blocker.reset();
      });
  },[blocker,saving]);
  return ()=>{saved.current=true;};
}
