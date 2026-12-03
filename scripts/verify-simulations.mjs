import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mkdtemp,rm } from 'node:fs/promises';
import path from 'node:path';
import { build } from 'esbuild';
import { JSDOM } from 'jsdom';
import { emptyGame,validateGame } from '../src/shared/games/model.js';
import { LABS,areaMetrics,sameRatio,functionValue,sampleBalls } from '../src/shared/games/simulations/model.js';
const project=fileURLToPath(new URL('..',import.meta.url)),require=createRequire(`${project}/package.json`),temp=await mkdtemp(path.join(project,'.lab-test-')),bundle=path.join(temp,'test.cjs');
await build({stdin:{contents:"export {default as Player} from './src/shared/games/GamePlayer.jsx'; export {default as Builder} from './src/shared/games/GameBuilder.jsx';",resolveDir:project,loader:'jsx'},outfile:bundle,bundle:true,platform:'node',format:'cjs',jsx:'automatic',define:{'import.meta.env':'{}'},loader:{'.css':'empty'},plugins:[{name:'react',setup(api){api.onResolve({filter:/^(react|react-dom)(\/.*)?$/},args=>({path:require.resolve(args.path),external:true}));}}]});
const dom=new JSDOM('<!doctype html><div id="root"></div>',{url:'http://localhost',pretendToBeVisual:true});
for(const key of ['window','document','HTMLElement','HTMLInputElement','HTMLTextAreaElement','Event','MouseEvent','sessionStorage'])globalThis[key]=dom.window[key];
Object.defineProperty(globalThis,'navigator',{value:dom.window.navigator,configurable:true});globalThis.IS_REACT_ACT_ENVIRONMENT=true;
const {createElement:h,act,useState}=require('react'),{createRoot}=require('react-dom/client'),{Player,Builder}=require(bundle),root=createRoot(document.querySelector('#root'));
const $$=s=>[...document.querySelectorAll(s)], button=t=>$$('button').find(b=>b.textContent.trim()===t),label=t=>document.querySelector(`[aria-label="${t}"]`);let serial=0;
async function click(node){assert(node,'element exists');assert(!node.disabled,'element enabled');await act(async()=>node.dispatchEvent(new MouseEvent('click',{bubbles:true})));}
async function range(name,value){const node=label(name);assert(node);await act(async()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(node,String(value));node.dispatchEvent(new Event('input',{bubbles:true}));node.dispatchEvent(new Event('change',{bubbles:true}));});}
async function key(node,value){await act(async()=>node.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:value,bubbles:true,cancelable:true})));}
async function pointer(node,type,x,y){await act(async()=>node.dispatchEvent(new MouseEvent(type,{bubbles:true,clientX:x,clientY:y})));}
async function mount(kind){const game=emptyGame(kind);assert.equal(validateGame(game),'');await act(async()=>root.render(h(Player,{key:++serial,game,title:LABS[kind].title})));assert(button('استكشف بحرية'));await click(button('تحدَّ نفسك'));return game;}
async function finish(){await click(button('تثبيت الاكتشاف ✦'));assert(document.body.textContent.includes('أنت صنعت الحل!'));await click(button('تجربة جديدة ↗'));assert(!document.body.textContent.includes('أنت صنعت الحل!'));}
try {
 assert.deepEqual(areaMetrics([0,1,10,11]),{area:4,perimeter:8,connected:true});assert.equal(areaMetrics([0,2]).connected,false);assert.equal(areaMetrics([9,10]).perimeter,8);assert.equal(sameRatio(4,6,2,3),true);assert.equal(functionValue(-2,-3,1),7);assert.deepEqual(sampleBalls(1,1,3,()=>.25),['red','red','red']);assert.deepEqual(sampleBalls(1,1,2,()=>.75),['blue','blue']);
 await mount('fraction_lab');await range('تقسيم الكل إلى',3);await click(label('القطعة 1'));await click(label('القطعة 2'));await finish();
 // Real pointer drop from the piece tray, plus keyboard-accessible pieces.
 await range('تقسيم الكل إلى',3);const token=label('إضافة قطعة كسر بالسحب أو Enter');document.elementFromPoint=()=>document.querySelector('[data-fraction-container]');await pointer(token,'pointerdown',10,10);await pointer(token,'pointermove',225,156);await pointer(token,'pointerup',225,156);await act(async()=>new Promise(r=>setTimeout(r,1)));assert.equal(label('القطعة 1').getAttribute('aria-pressed'),'true');
 await mount('area_lab');for(let row=0;row<3;row++)for(let col=0;col<4;col++)await key(label(`المربع ${row*10+col+1}`),'Enter');assert.equal(document.querySelectorAll('.lab-area-cell.filled').length,12);await finish();
 const board=document.querySelector('svg');board.getBoundingClientRect=()=>({left:0,top:0,width:640,height:360});await pointer(board,'pointerdown',149,43);await pointer(board,'pointermove',187,43);await pointer(board,'pointerup',187,43);assert.equal(document.querySelectorAll('.lab-area-cell.filled').length,2);
 await mount('balance_lab');await click(button('إزالة وزن 1 من الطرفين'));await click(button('إزالة وزن 1 من الطرفين'));await click(button('قسمة الطرفين على 2'));await finish();
 await mount('motion_lab');const handle=label('موقع المستكشف');document.querySelector('svg').getBoundingClientRect=()=>({left:0,top:0,width:640,height:360});await pointer(handle,'pointerdown',450,208);await pointer(handle,'pointerup',450,208);assert.equal(handle.getAttribute('aria-valuenow'),'5');await finish();
 await mount('ratio_lab');await range('حصص البرتقالي',4);await range('حصص الأزرق',6);await finish();
 await mount('function_lab');await range('معامل الضرب a',2);await range('الإضافة b',1);for(const x of [-1,0,2]){await range('العدد الداخل x',x);await click(button('مرّر العدد وسجّل الأثر'));}assert.equal(document.querySelectorAll('tbody tr').length,3);await finish();
 await mount('angle_lab');const angle=label('زاوية الشعاع');await key(angle,'Home');for(let i=0;i<60;i++)await key(angle,'ArrowRight');assert.equal(angle.getAttribute('aria-valuenow'),'60');await finish();
 await mount('probability_lab');await range('عدد الكرات البرتقالية',2);await range('عدد الكرات الزرقاء',3);await click(button('50 سحب'));await click(button('اسحب وراقب ↗'));assert.equal(document.querySelectorAll('.lab-draw-history span').length,20);await finish();
 let current;function Editor(){const[value,setValue]=useState(emptyGame());current=value;return h(Builder,{value,onChange:setValue,title:'مختبر تجريبي'});}
 await act(async()=>root.render(h(Editor)));assert.equal(document.querySelectorAll('.lab-catalog button').length,8);await click(button('افتح المختبر وجرّب بنفسك ↗'));assert(document.querySelector('.wm-lab'));await click($$('.lab-catalog button')[1]);assert(document.querySelector('[role="alertdialog"]'));await click(button('بدء المحاكاة الجديدة'));assert.equal(current.kind,'area_lab');assert(!document.querySelector('.wm-lab'));assert.equal(current.items.length,0);
 await act(async()=>root.unmount());console.log('PASS: eight real simulations, live mathematical models, pointer/touch event paths, keyboard controls, all eight challenge completions, reset, builder switching and preview. React DOM; no remote network.');
}finally{dom.window.close();await rm(temp,{recursive:true,force:true});}
