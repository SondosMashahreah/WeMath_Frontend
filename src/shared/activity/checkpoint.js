import { createContext, useCallback, useContext, useState, useSyncExternalStore } from 'react';
export const CheckpointContext=createContext(null);
const noop=()=>()=>{};
export function createCheckpointStore(initial={}) {
  let state=structuredClone(initial),revision=0;const listeners=new Set();let changed=()=>{},engaged=()=>{};
  return {
    subscribe(listener){listeners.add(listener);return()=>listeners.delete(listener);},
    read(key,initialValue){if(!Object.hasOwn(state,key))state[key]=typeof initialValue==='function'?initialValue():initialValue;return state[key];},
    write(key,value){const next=typeof value==='function'?value(state[key]):value;if(Object.is(state[key],next))return;state={...state,[key]:next};revision++;listeners.forEach(fn=>fn());changed();},
    clear(prefix){state=Object.fromEntries(Object.entries(state).filter(([key])=>!key.startsWith(prefix)));revision++;listeners.forEach(fn=>fn());changed();},
    snapshot(){return structuredClone(state);},version(){return revision;},onChange(fn){changed=fn;},onEngagement(fn){engaged=fn;},engage(){engaged();},
  };
}
export function useCheckpointState(key,initial) {
  const store=useContext(CheckpointContext),[local,setLocal]=useState(initial);
  const value=useSyncExternalStore(store?store.subscribe:noop,()=>store?store.read(key,initial):local);
  const update=useCallback(value=>store?store.write(key,value):setLocal(value),[store,key]);
  return [value,update];
}
export function useCheckpointStore(){return useContext(CheckpointContext);}
