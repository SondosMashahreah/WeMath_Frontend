// React/BrowserRouter/history and real Three geometry; HTTP/GPU/animation clock are mocked.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { installRoutingAPI } from '../tests/support/routing-api.mjs';
import { build } from 'esbuild';
import { JSDOM } from 'jsdom';
const project=fileURLToPath(new URL('..', import.meta.url));
const temp=await mkdtemp(path.join(os.tmpdir(),'wemath-routing-'));
const bundle=path.join(temp,'app.cjs');
const require=createRequire(`${project}/package.json`);
const three=require.resolve('three').replace('/build/three.cjs','/build/three.module.js');
await build({stdin:{contents:"export {default as App} from './src/App.jsx'; export {routes} from './src/app/routing/routes.jsx'; export {setToken} from './src/shared/api/client.js';",resolveDir:project,loader:'jsx'},outfile:bundle,define:{'import.meta.env':'{}'},bundle:true,platform:'node',format:'cjs',jsx:'automatic',loader:{'.css':'empty'},plugins:[{
 name:'headless-surface-only',setup(api){
  api.onResolve({filter:/^(react|react-dom|react-router-dom)(\/.*)?$/},args=>({path:require.resolve(args.path),external:true}));
  api.onResolve({filter:/^three$/},args=>args.importer.endsWith('/hive/rendering.js')?{path:'three-surface',namespace:'surface'}:undefined);
  api.onLoad({filter:/.*/,namespace:'surface'},()=>({loader:'js',resolveDir:project,contents:`export * from ${JSON.stringify(three)};import {Texture} from ${JSON.stringify(three)};
  export class WebGLRenderer{constructor(){this.shadowMap={};}setPixelRatio(){}setClearColor(){}setSize(){}render(scene,camera){scene.updateMatrixWorld();camera.updateMatrixWorld();}dispose(){}}
  export class PMREMGenerator{fromScene(){return{texture:new Texture(),dispose(){}};}dispose(){}}`}));
  api.onResolve({filter:/^gsap$/},()=>({path:'gsap-clock',namespace:'clock'}));
  api.onLoad({filter:/.*/,namespace:'clock'},()=>({loader:'js',contents:`export default {timeline(config){return{to(target,opts){this.target=target;this.opts=opts;return this;},restart(){this.target.seconds=0;return this;},progress(p){this.target.seconds=p*this.opts.seconds;if(p===1)config.onComplete();return this;},pause(){return this;},resume(){return this;},kill(){}};},to(target,opts){target.value=opts.value;return{kill(){}};},killTweensOf(){}};`}));
 }
}]});
const dom=new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>',{url:'http://localhost/',pretendToBeVisual:true});
for(const key of ['window','document','HTMLElement','HTMLInputElement','HTMLDialogElement','Event','MouseEvent','KeyboardEvent','MutationObserver','HTMLTextAreaElement','HTMLSelectElement','FormData','sessionStorage'])globalThis[key]=dom.window[key];
Object.defineProperty(globalThis,'navigator',{value:dom.window.navigator,configurable:true});
globalThis.IS_REACT_ACT_ENVIRONMENT=true;
const frames=new Map();let frameId=0;
globalThis.requestAnimationFrame=fn=>{const id=++frameId;frames.set(id,fn);return id;};
globalThis.cancelAnimationFrame=id=>frames.delete(id);
window.requestAnimationFrame=globalThis.requestAnimationFrame;
window.cancelAnimationFrame=globalThis.cancelAnimationFrame;
window.matchMedia=query=>({matches:query.includes('reduced-motion')||query.includes('hover'),addEventListener(){},removeEventListener(){}});
window.innerWidth=1440;window.innerHeight=900;
HTMLElement.prototype.getBoundingClientRect=function(){return {x:0,y:0,left:0,top:0,width:1440,height:900,right:1440,bottom:900};};
Object.defineProperty(HTMLElement.prototype,'clientWidth',{get(){return 1440;}});
HTMLElement.prototype.scrollTo=function(){};
HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','');};
HTMLDialogElement.prototype.close=function(){this.removeAttribute('open');};
globalThis.ResizeObserver=class{observe(){}disconnect(){}};
const {createElement,act}=require('react');
const {createRoot}=require('react-dom/client');
const {App,routes,setToken}=require(bundle);
const {createBrowserRouter}=require('react-router-dom');
let root, router;
const api=installRoutingAPI(), checks=[];
const $=selector=>document.querySelector(selector), $$=selector=>[...document.querySelectorAll(selector)];
const label=name=>$$('button,a').find(node=>node.getAttribute('aria-label')===name&&!node.closest('[hidden]'));
const button=text=>$$('button').find(node=>node.textContent.trim()===text&&!node.closest('[hidden]'));
const text=()=>document.body.textContent, url=()=>window.location.pathname+window.location.search;
async function settle(){await act(async()=>{for(let i=0;i<6;i++){await new Promise(resolve=>setTimeout(resolve,0));const pending=[...frames.values()];frames.clear();pending.forEach(fn=>fn(1000+i*16));}});}
async function click(node){assert(node,`missing click target on ${url()}`);await act(async()=>node.click());await settle();}
async function go(to){await act(async()=>router.navigate(to));await settle();}
async function history(delta){await act(async()=>{window.history.go(delta);await new Promise(resolve=>setTimeout(resolve,20));});await settle();}
async function fill(node,value){assert(node,`missing input on ${url()}`);await act(async()=>{Object.getOwnPropertyDescriptor(node.tagName==='SELECT'?HTMLSelectElement.prototype:node.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype,'value').set.call(node,value);node.dispatchEvent(new Event(node.tagName==='SELECT'?'change':'input',{bubbles:true}));});}
async function submit(){await act(async()=>$('dialog form').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})));await settle();}
async function boot(to,family=null,teacher=false){
  if(root){await act(async()=>root.unmount());router.dispose();}
  setToken(family);sessionStorage.removeItem('wemath.teacher.session.v1');if(teacher)sessionStorage.setItem('wemath.teacher.session.v1','teacher-token');
  window.history.replaceState(null,'',to);router=createBrowserRouter(routes,{window});root=createRoot($('#root'));
  await act(async()=>root.render(createElement(App,{router})));await settle();
}
try{
  if(process.argv.includes('--lesson-only')){
    const base='/student/books/book1/units/unit1/lessons/lesson1-1';
    const fallback=globalThis.fetch, rows=new Map();
    let fail=true;
    const resources=[
      {id:'film',items:[{content_id:1,title:'فيلم',url:'https://example.org/video.mp4'}]},
      {id:'worksheet',items:[{content_id:2,title:'ورقة',questions:[1,2].map(n=>({prompt:String(n),options:['أ','ب'],correct:0}))}]},
      {id:'story_video',items:[{content_id:3,title:'قصة',text:'محتوى القصة'}]},
      {id:'quiz',demo:true,text:'تجريبي'},
    ];
    const ok=value=>new Response(JSON.stringify(value));
    globalThis.fetch=async(url,opts={})=>{
      const body=JSON.parse(opts.body||'{}');
      if(url.endsWith('/lessons/lesson1-1'))return ok({resources,attempts:[...rows.values()]});
      if(url.endsWith('/activities/start')){
        if(!rows.has(body.activity))rows.set(body.activity,{...body,id:body.activity,version:1,status:'started',
          checkpoint:{},active_seconds:0,hints_used:0,interactions:0,percent:0});
        return ok(rows.get(body.activity));
      }
      if(opts.method==='PUT' && url.includes('/learning/activities/')){
        if(fail){fail=false;return new Response('{}',{status:503});}
        const row=rows.get(url.split('/').pop());
        Object.assign(row,body,{version:body.version+1,status:body.complete?'completed':'started',
          percent:body.complete?100:Object.keys(body.checkpoint.answers||{}).length*50});
        return ok(row);
      }
      return fallback(url,opts);
    };
    await boot(base,'student-token');
    assert($('.ld-panel video'));assert.equal($$('.ld-cell').length,6);
    await click(button('ورقة عمل'));await click($('.ld-panel input'));
    await click(button('قصة'));assert($('.activity-error'));assert($('.ld-panel input').checked);
    await click(button('قصة'));assert(text().includes('محتوى القصة'));
    assert.equal(button('ورقة عمل').style.getPropertyValue('--fill'),'50%');
    assert.equal($('.ld-bar').style.getPropertyValue('--fill'),'16%');
    await click(button('ورقة عمل'));assert($('.ld-panel input').checked);
    await click(button('أنهيت النشاط — احفظ إنجازي'));
    assert.equal($('.ld-bar').style.getPropertyValue('--fill'),'33%');
    await click($('.ld-bar'));assert($('.ld-panel video'));
    assert.equal(button('ورقة عمل').dataset.done,'true');
    assert.equal(rows.size,3);
    console.log('PASS: inline video, failed switch, resume, swaps, published denominator, completion');
  } else
  if(process.argv.includes('--studio-only')){
    await boot('/teachers','parent-token',true);
    assert($('.wm-insights').textContent.includes('خطوة من التقرير'));
    assert(api.calls.some(c=>c.path==='/api/insights/teacher' && c.token==='teacher-token'));
    await click($('.st-card'));
    assert.equal(url(),'/teachers/classes/9');
    await fill($$('.st-shell select')[2],'0');
    await click(button('معاينة تجربة الطالب'));
    assert(text().includes('تعليمات التدريب'));
    await click(button('فريق أ'));
    await fill($('input[name="due"]'),'2030-01-01');
    await click($$('button').find(b=>b.textContent.startsWith('إسناد النشاط إلى')));
    const sent=api.calls.find(c=>c.path.endsWith('/9/tasks'));
    assert.equal(sent.token,'teacher-token');
    assert.deepEqual(sent.body.learners,[2]);
    assert.equal(sent.body.revision,'abc');
    await boot('/student','student-token');
    assert(api.calls.some(c=>c.path==='/api/insights/signal' && c.token==='student-token'));
    await click($('.wm-insights summary'));
    assert($('.wi-event a').hash==='#task-8' && $('#task-8'));
    await click(button('تمّت القراءة'));
    assert(!button('تمّت القراءة'));
    assert(api.calls.some(c=>c.path==='/api/insights/student/read' && c.body.keys[0]==='test'));
    await fill($('input[name="code"]'),'abcd1234abcd1234');
    await click(button('تحقّق من الرمز'));
    await click(button('طلب الانضمام'));
    await click(button('تسليم الواجب للمعلّم'));
    const submission=api.calls.find(c=>c.path.endsWith('/submit/8'));
    assert.equal(submission.token,'student-token');
    assert.deepEqual(submission.body,{attempt:'saved'});
    await boot('/parent/children/2','parent-token');
    assert($('.wm-presence').textContent.includes('متصل مؤخرًا'));
    assert(api.calls.some(c=>c.path==='/api/insights/children/2' && c.token==='parent-token'));
    assert(api.calls.filter(c=>c.path==='/api/insights/signal').every(c=>c.token==='student-token'));
    assert($('.st-tasks').textContent.includes('تدريب الجبر'));
    assert(!button('تسليم الواجب للمعلّم'));
    assert($('.st-tasks a').href.includes('/parent/children/2/curriculum/'));
    console.log('PASS: teacher assignment, group targeting, student join and submission, parent read-only preview');
  } else {
  await boot('/');const canvas=$('.bee-canvas');
  await click($('.bee-center-hit'));await click($('[data-cell="students"]'));
  assert(url().startsWith('/student/login'));assert.equal($$('dialog input').length,2);assert(!text().includes('إضافة طفل'));
  await fill($('[name="username"]'),'student.one');await fill($('[name="password"]'),'StudentPassword123!');await submit();
  assert($('.student-dashboard'));
  assert.equal($('.sd-unit progress').value,1);
  assert($('.sd-topics').textContent.includes('أجمع عددين'));
  assert($('#sd-achievements').textContent.includes('٢ / ٣'));
  await click($('.sd-unit details a'));
  assert.equal(url(),'/student/books/book1/units/unit1/lessons/lesson1-1');
  assert.equal($$('.ld-cell').length,6);assert.equal($$('.ld-stats>div').length,4);
  await click($('.ld-foot button'));
  assert(api.calls.some(c=>c.method==='PUT' && c.body?.activity==='completed'));
  await click(button('متابعة'));
  await click($('.ld-top nav a'));
  await click($('.sd-nav a'));
  assert.equal(url(),'/student/books/book1');assert(label('وحدة الأعداد'));assert(!label('الصف 2'));
  assert.equal($('a.student-cell').href,'https://example.org/book1.pdf');
  await click(label('وحدة الأعداد'));await click(label('درس 1-1'));
  const lesson='/student/books/book1/units/unit1/lessons/lesson1-1';assert.equal(url(),lesson);
  await click(button('نشاط صفي'));assert.equal(url(),`${lesson}/activities/class_activity`);await history(-1);
  await click(button('ورقة عمل'));assert.equal(url(),`${lesson}/activities/worksheet`);assert(text().includes('مورد تجريبي'));
  await history(-1);assert.equal(url(),lesson);assert(!$('dialog'));
  await history(1);assert.equal(url(),`${lesson}/activities/worksheet`);assert($('.lesson-desk'));assert(!$('dialog'));
  await click(button('لعبة'));assert.equal(url(),`${lesson}/activities/game`);assert(text().includes('المحتوى المعتمد قادم'));assert(!api.calls.some(call=>call.path==='/api/learning/activities/start'));
  await click($('.ld-foot a'));assert.equal(url(),'/student/books/book1/units/unit1');
  await go('/');assert.equal($('.bee-canvas'),canvas);assert.equal($('.bee-experience').dataset.menu,'open');
  let external;window.open=(...args)=>{external=args;};await click($('[data-cell="steam"]'));assert.deepEqual(external,['https://steam.ps/','_blank','noopener,noreferrer']);assert.equal(url(),'/');
  assert(!window.location.href.includes('StudentPassword'));
  checks.push('Student login/saved grade, nested lesson/activity URLs, Back/Forward, external books and STEAM, home canvas retained');
  await boot(`${lesson}/activities/game`,'student-token');assert.equal(url(),`${lesson}/activities/game`);assert(text().includes('المحتوى المعتمد قادم'));assert(!api.calls.some(call=>call.path==='/api/learning/activities/start'));assert.equal($('.bee-center-hit').hidden,false);
  await go('/');assert.equal($('.bee-experience').dataset.stage,'ready');await go(`${lesson}/activities/game`);
  const writes=api.calls.filter(call=>call.method==='PUT').length;
  await go('/student/books/book2/units/unit2/lessons/lesson2-1/activities/game');assert(text().includes('لا يتبع المنهاج'));assert.equal(api.calls.filter(call=>call.method==='PUT').length,writes);
  await go('/no-such-page');assert($('dialog'));
  checks.push('Direct-link reload restores sessions/activity and skips intro; wrong grade and unknown routes are rejected');
  await boot(`${lesson}/activities/worksheet`,'parent-token');assert(url().startsWith('/student/login?next='));assert(!text().includes('إضافة طفل'));
  await fill($('[name="username"]'),'parent.one');await fill($('[name="password"]'),'ParentPassword123!');await submit();assert(text().includes('ليس حساب طالب'));
  await fill($('[name="username"]'),'student.one');await submit();assert.equal(url(),`${lesson}/activities/worksheet`);
  checks.push('Parent account cannot enter student portal; correct login resumes the exact protected page');
  await boot('/parent','parent-token');await click(label('الطالب الأول'));assert.equal(url(),'/parent/children/2');
  assert($('.family-dashboard'));
  assert(text().includes('نشاط الميزان') && text().includes('فرصة للمراجعة'));
  assert.equal($$('.fd-compare progress')[2].value,2);
  await click(button('آخر ٣٠ يومًا'));
  assert.equal($$('.fd-compare progress')[2].value,8);
  assert($('.fd-support a').href.endsWith('/parent/children/2/curriculum/books/book1/units/unit1/lessons/lesson1-1/activities/game?resource=teacher-game-3'));
  assert(api.calls.filter(c=>c.path.endsWith('/learning')).every(c=>c.token==='parent-token' && c.method==='GET'));
  await click($$('.fd-switch a')[1]);
  assert.equal(url(),'/parent/children/3');
  assert.equal($('.fd-hero h1').textContent,'الطالب الثاني');
  assert.equal($('.fd-compare progress').value,1);
  await click($('.fd-switch a'));
  await click(label('تقدّمه'));assert.equal(url(),'/parent/children/2/progress');assert(text().includes('دروس أنجزها'));
  await click(label('إغلاق'));await click(label('منهجه'));assert.equal(url(),'/parent/children/2/curriculum/books/book1');
  const beforePreview=api.calls.filter(call=>call.method==='PUT').length;
  await go('/parent/children/2/curriculum/books/book1/units/unit1/lessons/lesson1-1/activities/game');assert(text().includes('المحتوى المعتمد قادم'));assert(!api.calls.some(call=>call.path==='/api/learning/activities/start'));assert($('.content-workspace'));assert(text().includes('معاينة فقط'));assert(!label('أنهيت الدرس'));assert.equal(api.calls.filter(call=>call.method==='PUT').length,beforePreview);
  const beforeUnknown=api.calls.length;await go('/parent/children/999/progress');assert(text().includes('غير مرتبط'));assert(!api.calls.slice(beforeUnknown).some(call=>call.path.includes('/999/')));
  await go('/parent/children/2/password');await fill($('[name="password"]'),'NewPassword123!');await submit();assert(text().includes('تم تغيير كلمة المرور'));
  await go('/parent/children/3/password');assert($('[name="password"]'));
  api.setCapacity(5);await boot('/parent/children/create','parent-token');assert(text().includes('خمسة أطفال'));assert(!$('form'));api.setCapacity(2);
  checks.push('Parent child/progress/password routes, ownership, five-child limit and read-only preview');
  if (process.argv.includes('--family-only')) {
    console.log('PASS: family overview, detail, periods, preview, navigation, ownership, password and account limit');
    process.exitCode=0;
  } else {
  await boot('/teachers/plans/new','parent-token',true);await fill($('dialog input'),'مسودة التحضير');
  await fill($$('dialog select')[1],'book1');await fill($$('dialog select')[2],'lesson1-1');
  for(const[i,value]of ['هدف الحصة','خطوات الحصة','تقويم الحصة'].entries())await fill($$('dialog textarea')[i],value);
  await go('/teachers');await go('/teachers/plans/new');assert.equal($('dialog input').value,'مسودة التحضير');
  await submit();assert.equal(url(),'/teachers/plans/1');assert(text().includes('هدف الحصة'));
  await click(button('تعديل'));assert.equal(url(),'/teachers/plans/1/edit');await fill($('dialog input'),'مسودة قديمة');await go('/teachers');api.documents.get('1').version=2;
  await go('/teachers/plans/1/edit');await submit();assert(text().includes('تغيّر الملف'));assert.equal(api.documents.get('1').title,'مسودة التحضير');
  await click(button('تجاهل المسودة والبدء من جديد'));await fill($('dialog input'),'تحضير محدّث');await submit();assert.equal(url(),'/teachers/plans/1');
  await click(button('نقل إلى الأرشيف'));assert.equal(url(),'/teachers/plans?archived=1');
  await go('/teachers/plans/1');await click(button('استعادة من الأرشيف'));assert.equal(url(),'/teachers/plans');
  await go('/teachers/resources/activities/teacher_resources-7');assert(text().includes('مادة teacher_resources 7'));assert($('.content-workspace'));assert(!$('dialog'));assert(api.calls.some(call=>call.path.endsWith('/teachers/library/teacher_resources-7')&&call.token==='teacher-token'));
  await go('/teachers/curriculum/grades/1/books/book1/units/unit1/lessons/lesson1-1');assert($('.content-workspace'));assert(!$('dialog'));assert(text().includes('ورقة المعلم'));
  await click(button('نشاط صفي (1)'));assert(text().includes('نشاط المجموعة'));assert(!text().includes('ورقة المعلم'));
  await click(button('ورقة عمل (1)'));assert(text().includes('ورقة المعلم'));
  await click(button('أنشئ اختبارًا'));assert(url().startsWith('/teachers/assessments/new?'));assert.equal($$('dialog select')[2].value,'lesson1-1');
  await go('/teachers/plans/new');await fill($('dialog input'),'لا تبق بعد الخروج');await go('/teachers/account');await click(button('تسجيل خروج المعلّم'));
  assert.equal(url(),'/');assert.equal(sessionStorage.getItem('wemath.session.v1'),'parent-token');
  await go('/teachers/plans/new');assert(url().startsWith('/teachers/login'));
  await fill($('[name="username"]'),'teacher.one');await fill($('[name="password"]'),'TeacherPassword123!');await submit();assert.equal(url(),'/teachers/plans/new');assert.equal($('dialog input').value,'');
  checks.push('Teacher drafts, version conflict, save/edit/archive/restore, direct private details, lesson prefill and isolated logout');
  if(process.argv.includes('--lesson-roles')) {
    console.log('PASS: student and teacher worksheets, class activities and lesson navigation');
  } else {
  await boot('/workshops/scientific');await click(label('التالي'));assert.equal(url(),'/workshops/scientific?page=2');
  await click(label('مادة workshops 7'));assert.equal(url(),'/workshops/scientific/workshops-7?page=2');await click(label('إغلاق'));assert.equal(url(),'/workshops/scientific?page=2');
  await click(label('بحث'));await fill($('[name="q"]'),'7');await submit();assert.equal(new URLSearchParams(window.location.search).get('q'),'7');
  await boot('/workshops/scientific/workshops-7?q=does-not-match');assert(text().includes('مادة workshops 7'));
  await go('/competitions/scientific');await click(label('التقويم'));await fill($('[name="month"]'),'2026-11');await submit();assert.equal(url(),'/competitions/scientific?month=2026-11');
  await click(label('الأرشيف'));assert(url().includes('archived=1'));await history(-1);assert(!url().includes('archived=1'));
  await boot('/');await click($('.bee-center-hit'));let parp;window.open=(...args)=>{parp=args;};await click($('[data-cell="research"]'));assert.deepEqual(parp,['http://localhost:5174','_blank','noopener,noreferrer']);
  await go('/assistant/calculate');await fill($('[name="message"]'),'2+2');await submit();assert(text().includes('الناتج = 4'));await go('/workshops');await go('/assistant/calculate');assert(text().includes('الناتج = 4'));
  checks.push('Public search/page/archive/calendar/detail URLs, PARP external handoff and assistant history');
  assert(api.calls.filter(call=>/^\/api\/(curriculum|platform\/(entries|assistant))/.test(call.path)).every(call=>!call.token));
  console.log(JSON.stringify({passed:true,checks,limitation:'DOM integration uses mocked HTTP and GPU, not a native-browser visual review.'},null,2));
  }
  }
  }
}finally{
  if(root)await act(async()=>root.unmount());router?.dispose();api.restore();dom.window.close();await rm(temp,{recursive:true,force:true});assert.equal(frames.size,0);
}
