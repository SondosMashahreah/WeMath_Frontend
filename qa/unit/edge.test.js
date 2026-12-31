import {it,expect,vi,afterEach} from 'vitest';
import {readDrafts,forgetDraft,saveProblem} from '../../src/features/admin/materials/draftRecovery.js';
import {stash,restore,clearDraft} from '../../src/features/student/presentation/activity/pendingProgress.js';
import {requestJSON} from '../../src/shared/api/reliable.js';

function storage(){
  const map=new Map();
  return {get length(){return map.size},key:i=>[...map.keys()][i],
    getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
}
afterEach(()=>vi.unstubAllGlobals());

it('isolates drafts and preserves a newer edit during cleanup',()=>{
  const s=storage(), record=JSON.stringify({form:{title:'أ',payload:{}},stamp:2});
  s.setItem('a::bad','{');
  s.setItem('b::other',record);
  s.setItem('a::slot',record);
  const drafts=readDrafts(s,'a');
  expect(drafts).toHaveLength(1);
  s.setItem('a::slot','new');
  forgetDraft(s,drafts[0]);
  expect(s.getItem('a::slot')).toBe('new');
  expect(s.getItem('b::other')).toBe(record);
});

it.each([403,404,409])('pauses unsafe autosave after %i',status=>{
  expect(saveProblem(status)).toBeTruthy();
  expect(saveProblem(503)).toBe('');
});

it('preserves separate answers after reload in each tab and refuses stale versions',()=>{
  const local=storage(), one=storage(), two=storage();
  const row={id:7,version:1,content_revision:'v1'};
  function enter(sessionStorage){
    vi.stubGlobal('window',{localStorage:local,sessionStorage});
    vi.stubGlobal('localStorage',local);
    vi.stubGlobal('sessionStorage',sessionStorage);
  }
  enter(one);
  stash(row,{snapshot:()=>({answer:1})},{seconds:1},'one');
  enter(two);
  stash(row,{snapshot:()=>({answer:2})},{seconds:1},'two');
  expect(restore(row).checkpoint.answer).toBe(2);
  enter(one);
  expect(restore(row).checkpoint.answer).toBe(1);
  expect(restore({...row,version:2})).toEqual({conflict:true});
  clearDraft(row,'one');
  enter(two);
  expect(restore(row).checkpoint.answer).toBe(2);
});

it('never silently replays an uncertain write',async()=>{
  const send=vi.fn().mockRejectedValue(new TypeError('gone'));
  vi.stubGlobal('fetch',send);
  await expect(requestJSON('/api/cms/content',{method:'POST'})).rejects.toThrow(/الاتصال/);
  expect(send).toHaveBeenCalledTimes(1);
});
