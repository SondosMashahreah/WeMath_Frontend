import { useRef } from 'react';
import { useCheckpointState, useCheckpointStore } from '../../../../shared/activity/checkpoint.js';
export default function TrackedVideo({checkpointKey, ...props}){
  const [position,setPosition]=useCheckpointState(`video.${checkpointKey}`,0),last=useRef(0),store=useCheckpointStore();
  return <video {...props} controls preload="metadata" onLoadedMetadata={e=>{if(Number.isFinite(e.currentTarget.duration))e.currentTarget.currentTime=Math.min(position,e.currentTarget.duration);}} onTimeUpdate={e=>{if(!e.currentTarget.paused&&!e.currentTarget.ended)store?.engage();const second=Math.floor(e.currentTarget.currentTime);if(Math.abs(second-last.current)>=5){last.current=second;setPosition(second);}}} onPause={e=>setPosition(Math.floor(e.currentTarget.currentTime))} onEnded={()=>store?.write('workspace.ready',true)}/>;
}
