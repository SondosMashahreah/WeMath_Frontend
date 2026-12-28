import { useEffect, useRef } from 'react';
import { useCheckpointState, useCheckpointStore } from '../../../../shared/activity/checkpoint.js';

export default function TrackedVideo({checkpointKey, ...props}){
  const [position,setPosition]=useCheckpointState(`video.${checkpointKey}`,0);
  const last=useRef(position), store=useCheckpointStore();
  function record(video,force=false){
    const second=Math.round(video.currentTime*10)/10;
    if (!Number.isFinite(second) || (!force && Math.abs(second-last.current)<1)) return;
    last.current=second;
    setPosition(second);
    if(Number.isFinite(video.duration) && video.duration>0){
      store?.write(`watched.${checkpointKey}`, Math.floor(100*video.currentTime/video.duration));
    }
  }
  const player=useRef(null);
  useEffect(()=>{
    const flush=()=>{if(player.current?.readyState)record(player.current,true)};
    window.addEventListener('pagehide',flush,true);
    document.addEventListener('visibilitychange',flush,true);
    return ()=>{window.removeEventListener('pagehide',flush,true);document.removeEventListener('visibilitychange',flush,true)};
  },[checkpointKey,store]);
  return <video ref={player} onSeeked={e=>record(e.currentTarget,true)} {...props} controls preload="metadata"
    onLoadedMetadata={e=>{
      if(Number.isFinite(e.currentTarget.duration))e.currentTarget.currentTime=Math.min(position,e.currentTarget.duration);
    }}
    onTimeUpdate={e=>{
      const video=e.currentTarget;
      if(!video.paused&&!video.ended)store?.engage();
      record(video);
    }}
    onPause={e=>record(e.currentTarget,true)}
    onEnded={e=>{record(e.currentTarget,true);store?.write('ended.'+checkpointKey,true)}}/>;
}
