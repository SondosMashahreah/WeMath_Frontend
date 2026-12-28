import { useRef } from 'react';
import { useCheckpointState, useCheckpointStore } from '../../../../shared/activity/checkpoint.js';

export default function TrackedVideo({checkpointKey, ...props}){
  const [position,setPosition]=useCheckpointState(`video.${checkpointKey}`,0);
  const last=useRef(position), store=useCheckpointStore();
  function record(video,force=false){
    const second=Math.floor(video.currentTime);
    if (!Number.isFinite(second) || (!force && Math.abs(second-last.current)<2)) return;
    last.current=second;
    setPosition(second);
    if(Number.isFinite(video.duration) && video.duration>0){
      store?.write(`watched.${checkpointKey}`, Math.floor(100*video.currentTime/video.duration));
    }
  }
  return <video {...props} controls preload="metadata"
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
