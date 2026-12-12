import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {mkdtemp,rm} from 'node:fs/promises';
import path from 'node:path';
import {build} from 'esbuild';
import {JSDOM} from 'jsdom';
const project=fileURLToPath(new URL('..',import.meta.url)),require=createRequire(`${project}/package.json`),temp=await mkdtemp(path.join(project,'.activity-test-')),bundle=path.join(temp,'test.cjs');
await build({stdin:{contents:`export {default as Workspace} from './src/features/student/presentation/activity/ActivityWorkspace.jsx'; export {default as Player} from './src/shared/games/GamePlayer.jsx'; export {CheckpointContext,createCheckpointStore} from './src/shared/activity/checkpoint.js'; export {createMemoryRouter,RouterProvider} from 'react-router-dom'; export {setToken} from './src/shared/api/client.js';`,resolveDir:project,loader:'jsx'},outfile:bundle,bundle:true,platform:'node',format:'cjs',jsx:'automatic',define:{'import.meta.env':'{}'},loader:{'.css':'empty'},plugins:[{name:'react',setup(api){api.onResolve({filter:/^(react|react-dom)(\/.*)?$/},args=>({path:require.resolve(args.path),external:true}));}}]});
const dom=new JSDOM('<!doctype html><div id="root"></div>',{url:'http://localhost',pretendToBeVisual:true});
for(const key of ['window','document','HTMLElement','HTMLInputElement','Event','MouseEvent','sessionStorage'])globalThis[key]=dom.window[key];
Object.defineProperty(globalThis,'navigator',{value:dom.window.navigator,configurable:true});globalThis.IS_REACT_ACT_ENVIRONMENT=true;
const {createElement:h,act}=require('react'),{createRoot}=require('react-dom/client'),{Workspace,Player,CheckpointContext,createCheckpointStore,createMemoryRouter,RouterProvider,setToken}=require(bundle),root=createRoot(document.querySelector('#root'));
const item={content_id:17,title:'جمع العددين',learning_goal:'أجمع عددين',hints:['ابدأ بالوحدات','استخدم شكلًا'],questions:[{prompt:'2+2',options:['4','5'],correct:0,points:2}]};
let row,calls=[],failAfterWrite=false,conflict=false,lastWrite,router;
const reset=()=>{row={id:'attempt-1',version:1,status:'started',checkpoint:{},active_seconds:0,hints_used:0,interactions:0};lastWrite=null;};reset();setToken('student-a');
globalThis.fetch=async(url,options)=>{
 const body=JSON.parse(options.body||'{}');calls.push({url,options,body});assert.equal(options.headers.Authorization,'Bearer student-a');
 if(url.endsWith('/start')){if(body.restart){reset();row.id='attempt-2';}return {ok:true,status:200,json:async()=>structuredClone(row)};}
 if(conflict)return {ok:false,status:409,json:async()=>({detail:'تعارض الحفظ'})};
 if(body.request_key!==lastWrite){assert.equal(body.version,row.version);lastWrite=body.request_key;row={...row,...body,version:row.version+1,status:body.complete?'completed':'started',result:body.complete?{score:2,max_score:2,mastery_assessed:false}:null};}
 if(failAfterWrite){failAfterWrite=false;throw new Error('lost response');}
 return {ok:true,status:200,json:async()=>structuredClone(row)};
};
const button=t=>[...document.querySelectorAll('button')].find(b=>b.textContent.trim()===t);
async function click(node){assert(node,'element exists');assert(!node.disabled,'element enabled');await act(async()=>node.dispatchEvent(new MouseEvent('click',{bubbles:true})));}
async function mount(readOnly=false){
 if(router)router.dispose();
 router=createMemoryRouter([{path:'/',element:h(Workspace,{lessonId:'lesson1-1',activity:'worksheet',item,readOnly,onBack:()=>router.navigate('/outside')})},{path:'/outside',element:h('p',null,'خارج النشاط')}]);
 await act(async()=>{root.render(h(RouterProvider,{key:Math.random(),router}));await new Promise(r=>setTimeout(r,0));});
}
try {
 await mount();assert(document.body.textContent.includes('أجمع عددين'));await click(button('ابدأ التجربة ←'));await click(document.querySelector('input[type="radio"]'));await click(button('أحتاج تلميحًا'));
 failAfterWrite=true;await click(button('حفظ الآن'));assert(document.querySelector('[role="alert"]'));const lost=calls.at(-1).body;
 await click(button('إعادة محاولة الحفظ'));assert.deepEqual(calls.at(-1).body,lost);assert.equal(row.checkpoint.answers[0],0);assert.equal(row.checkpoint['workspace.hints'],1);
 await mount();assert.equal(document.querySelector('input[type="radio"]').checked,true);assert(document.body.textContent.includes('ابدأ بالوحدات'));
 await click(button('أحتاج تلميحًا'));conflict=true;await click(button('حفظ الآن'));assert(document.body.textContent.includes('تعارض الحفظ'));
 await act(async()=>router.navigate('/outside'));assert(document.querySelector('[role="alertdialog"]'));await click(button('البقاء في النشاط'));conflict=false;
 await click(button('إعادة محاولة الحفظ'));await click(button('أنهيت النشاط — احفظ إنجازي'));assert(document.body.textContent.includes('أحسنت، أنهيت النشاط'));assert.equal(row.status,'completed');assert.equal(row.result.mastery_assessed,false);
 await click(button('بدء محاولة جديدة'));assert.equal(row.id,'attempt-2');assert.deepEqual(row.checkpoint,{});
 const before=calls.length;await mount(true);await click(button('ابدأ التجربة ←'));await click(document.querySelector('input[type="radio"]'));await click(button('أحتاج تلميحًا'));assert.equal(calls.length,before);assert(!button('أنهيت النشاط — احفظ إنجازي'));assert(document.body.textContent.includes('معاينة فقط'));
 // Restore actual simulation state from a server-style checkpoint on a fresh mount.
 const {emptyGame}=await import('../src/shared/games/model.js');
 const store=createCheckpointStore({'labdata.FractionLab.denominator':3,'labdata.FractionLab.pieces':[0,1],'simulation.mode':'challenge'});
 await act(async()=>root.render(h(CheckpointContext.Provider,{value:store},h(Player,{game:emptyGame('fraction_lab')}))));
 assert.equal(document.querySelector('[aria-label="القطعة 1"]').getAttribute('aria-pressed'),'true');
 assert.equal(document.querySelector('[aria-label="القطعة 2"]').getAttribute('aria-pressed'),'true');
 assert.equal(document.querySelector('[aria-label="تقسيم الكل إلى"]').value,'3');
 // Verify the store survives a serialization boundary, independently of component defaults.
 const copy=createCheckpointStore(JSON.parse(JSON.stringify(store.snapshot())));assert.deepEqual(copy.read('labdata.FractionLab.pieces',[]),[0,1]);
 await act(async()=>root.unmount());router.dispose();console.log('PASS: activity UI, answers and hints resume, lost-response retry uses same idempotency key, conflict protection, blocked navigation, completion, restart, parent preview makes zero writes, simulation checkpoint restoration.');
}finally{dom.window.close();await rm(temp,{recursive:true,force:true});}
