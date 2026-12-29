import PanelState from '../../shared/ux/PanelState.jsx';
import {useEffect, useMemo, useState} from 'react';
import {Link} from 'react-router-dom';
import {cmsRequest} from './api.js';
import {useCmsData} from './useCmsData.js';
import './coverage.css';

const api='/api/cms/coverage';
const labels={story_video:'قصة',film:'فيديو',game:'لعبة',activity:'نشاط',worksheet:'ورقة عمل',quiz:'اختبار'};
const kinds=Object.keys(labels);
const axes={grade:'الصف',term:'الفصل',unit:'الوحدة',lesson:'الدرس',kind:'نوع المحتوى',team:'فريق الإدخال'};
const keyOf=(lesson,kind)=>JSON.stringify([lesson,kind]);
const pct=(n,d)=>!d?'—':n===d?'100٪':Math.floor(n*1000/d)/10+'٪';
const period=b=>({1:'الفصل الأول',2:'الفصل الثاني'}[b.semester]||b.period_label||'كتاب كامل');
const bookName=b=>['الصف '+b.grade,period(b),b.classification_label,b.title].filter(Boolean).join(' · ');

function owner(c){
  return c.team ?? (c.done ? 'published' : null);
}
function makeRows(books,records){
  const map=new Map(records.map(c=>[keyOf(c.lesson,c.kind),c]));
  return books.flatMap(b=>b.units.flatMap(u=>u.lessons.map(l=>{
    const cells=kinds.map(kind=>{
      const key=keyOf(l.id,kind);
      const x=map.get(key)||{team:null,published:[],drafts:[],games:0};
      return {...x,key,lesson:l.id,kind,done:Boolean(x.games||x.published.length)};
    });
    return {b,u,l,cells};
  })));
}

function Stats({rows,axis,teams}){
  const groups=new Map();
  function group(key,label){
    if(!groups.has(key))groups.set(key,{key,label,n:0,d:0});
    return groups.get(key);
  }
  if(axis==='team')teams.forEach(t=>group(t.id,t.name));
  for(const {b,u,l,scope} of rows){
    for(const c of scope){
      const [key,label]={
        grade:[b.grade,'الصف '+b.grade],
        term:[JSON.stringify([b.grade,period(b)]),'الصف '+b.grade+' · '+period(b)],
        unit:[u.id,bookName(b)+' / '+u.title],
        lesson:[l.id,bookName(b)+' / '+u.title+' / '+l.title],
        kind:[c.kind,labels[c.kind]],
        team:[owner(c),teams.find(t=>t.id===c.team)?.name||(c.done?'مسند دون فريق محدد':'غير مسند')]
      }[axis];
      const g=group(key,label);
      g.d++;if(c.done)g.n++;
    }
  }
  return <div className="cov-stats">{[...groups.values()].map(g=>
    <div key={String(g.key)}><span>{g.label}</span><b>{pct(g.n,g.d)}</b>
      <progress max={g.d||1} value={g.n}/><small>{g.d?<bdi>{g.n} / {g.d}</bdi>:'بلا مهام'}</small>
    </div>)}</div>;
}

function Filter({name,values,value,set}){
  return <label>{name}<select value={value||''} onChange={e=>set(e.target.value)}>
    <option value="">الكل</option>
    {[...new Map(values)].map(([id,title])=><option key={id} value={id}>{title}</option>)}
  </select></label>;
}

function Cell({c,row,boards,main,selecting,checked,toggle,inspect}){
  const team=boards.find(w=>w.id===c.team);
  const valid=team?.active&&team.team_type==='students'&&team.modules.includes(c.kind);
  const target=valid?team:main;
  const title=labels[c.kind]+' · '+row.l.title;
  const name=team?'مسند · '+team.name+(valid?'':' (راجعي الصلاحية)'):c.done?'مسند':'غير مسند';
  const link='/admin/content/new?'+new URLSearchParams({module:c.kind,workspace:target.id,
    audience:'students',lesson:c.lesson});
  const mark=<span className={c.done?'cov-live':'cov-gap'}>{c.done?'✓':'+'}</span>;
  return <td>
    {selecting?<label className="cov-pick"><input type="checkbox" checked={checked}
      aria-label={'تحديد '+title} onChange={toggle}/>{mark}</label>:c.done?
      <button type="button" aria-label={'منشور · '+title} onClick={inspect}>{mark}</button>:
      <Link to={link} aria-label={'إضافة '+title} title={'إضافة إلى '+target.name}>{mark}</Link>}
    <small>{name}</small>
    {!!c.drafts.length&&<button className="cov-note" onClick={inspect}>قيد العمل ({c.drafts.length})</button>}
  </td>;
}

function MapView({me,books,records,reload}){
  const rows=useMemo(()=>makeRows(books,records),[books,records]);
  const storageKey='wemath.coverage.v1.'+me.id;
  const [saved]=useState(()=>{
    try{return JSON.parse(sessionStorage.getItem(storageKey))||{}}catch{return {}}
  });
  const [f,set]=useState(saved.filters||{}),[axis,group]=useState(saved.axis||'grade'),[page,go]=useState(saved.page||0);
  useEffect(()=>{
    try{sessionStorage.setItem(storageKey,JSON.stringify({filters:f,axis,page}))}catch{/* Storage disabled */}
  },[storageKey,f,axis,page]);
  const [picked,pick]=useState(new Set()),[selecting,mode]=useState(false),[dest,choose]=useState('');
  const [busy,wait]=useState(false),[msg,say]=useState(''),[detail,show]=useState(null);
  const boards=me.workspaces,main=boards.find(w=>w.team_type==='admin');
  const teams=boards.filter(w=>w.team_type==='students');
  function filter(k,v){
    const next={...f,[k]:v};
    if(k==='grade')delete next.term;
    if(['grade','term'].includes(k))delete next.unit;
    set(next);filterReset();
  }
  const grade=rows.filter(r=>!f.grade||String(r.b.grade)===f.grade);
  const term=grade.filter(r=>!f.term||period(r.b)===f.term);
  const cols=kinds.filter(k=>!f.kind||k===f.kind);
  const scope=term.filter(r=>(!f.unit||r.u.id===f.unit)&&r.l.title.includes((f.search||'').trim()))
    .map(r=>({...r,scope:r.cells.filter(c=>cols.includes(c.kind)&&(!f.team||String(owner(c))===f.team))}))
    .filter(r=>r.scope.length);
  const slots=scope.flatMap(r=>r.scope),complete=slots.filter(c=>c.done).length;
  const matches=c=>!f.gap||!c.done;
  const visible=scope.filter(r=>r.scope.some(matches));
  const available=visible.flatMap(r=>r.scope.filter(matches));
  const selected=available.filter(c=>picked.has(c.key));
  const allowed=teams.filter(t=>t.active&&selected.every(c=>t.modules.includes(c.kind)));
  const size=25,at=Math.min(page,Math.max(0,Math.ceil(visible.length/size)-1));
  function toggle(key){
    const next=new Set(picked);
    if(next.has(key))next.delete(key);else next.add(key);
    pick(next);choose('');
  }
  async function assign(){
    const team=allowed.find(t=>String(t.id)===dest);
    if(!selected.length||(!team&&dest!=='clear'))return;
    const action=team?'إسناد إلى '+team.name:'إلغاء الإسناد';
    if(!window.confirm(action+' · '+selected.length+' خانة، بما فيها أي إسناد سابق. هل تريدين المتابعة؟'))return;
    wait(true);say('');
    try{
      const body={team:team?.id??null,slots:selected.map(c=>({lesson:c.lesson,kind:c.kind,previous:c.team}))};
      await cmsRequest(api,{method:'POST',body});reload('تم حفظ الإسناد');
    }catch(e){say(e.message)}finally{wait(false)}
  }
  const filters=(key,values)=><Filter name={axes[key]} value={f[key]} values={values} set={v=>filter(key,v)}/>;
  return <>
    <div className="cov-filters">
      {filters('grade',rows.map(r=>[r.b.grade,'الصف '+r.b.grade]))}
      {filters('term',grade.map(r=>[period(r.b),period(r.b)]))}
      {filters('unit',term.map(r=>[r.u.id,bookName(r.b)+' / '+r.u.title]))}
      {filters('kind',Object.entries(labels))}
      {filters('team',[['null','غير مسند'],['published','مسند دون فريق محدد'],...teams.map(t=>[t.id,t.name])])}
      <label>بحث في الدروس<input type="search" value={f.search||''} onChange={e=>filter('search',e.target.value)}/></label>
    </div>
    <section className="cov-summary">
      <div><b>{pct(complete,slots.length)}</b> اكتمال النطاق المحدد
        <p>{complete} مكتملة · {slots.length-complete} ناقصة · {scope.length} درس</p></div>
      <label>عرض النسب حسب<select value={axis} onChange={e=>group(e.target.value)}>
        {Object.entries(axes).map(([k,v])=><option key={k} value={k}>{v}</option>)}
      </select></label>
    </section>
    <Stats rows={scope} axis={axis} teams={teams}/>
    <p>كل نوع منشور للطلاب يُحسب مرة واحدة لكل درس. نسبة الفريق تخصّ الخانات المسندة إليه، حتى لو نشرها شخص آخر.</p>
    <div className="cov-tools">
      <label><input type="checkbox" checked={!!f.gap} onChange={e=>filter('gap',e.target.checked)}/> إظهار النواقص فقط دون تغيير النسب</label>
      <button onClick={()=>{mode(!selecting);pick(new Set());choose('')}}>{selecting?'إنهاء التحديد':'إسناد لفريق'}</button>
      <button onClick={()=>{set({});filterReset()}}>مسح الفلاتر</button>
    </div>
    {selecting&&<fieldset className="cov-tools" disabled={busy}>
      <legend>حددي الخانات من الجدول أو اختاري كل النتائج</legend>
      <button onClick={()=>{pick(new Set(available.map(c=>c.key)));choose('')}}>كل الصفحات ({available.length})</button>
      <button onClick={()=>{pick(new Set());choose('')}}>إلغاء التحديد</button>
      <select value={dest} aria-label="الفريق المسؤول" onChange={e=>choose(e.target.value)}>
        <option value="">اختاري الفريق</option>
        {allowed.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
        <option value="clear">إلغاء الإسناد</option>
      </select>
      <button disabled={!dest||!selected.length||busy} onClick={assign}>تطبيق على {selected.length} خانة</button>
      {!allowed.length&&<Link to="/admin/workspaces">لا توجد لوحة طلاب نشطة لكل الأنواع المختارة. إدارة اللوحات</Link>}
    </fieldset>}
    {msg&&<p role="alert">{msg}</p>}
    <p>✓ مسند ومنشور · ＋ إضافة الناقص في لوحة الفريق أو في لوحتي إن لم تتوفر صلاحية الفريق. الشرطة تعني خارج التصفية.</p>
    {detail&&<aside className="cov-tools" ref={el=>{if(el)el.scrollIntoView({block:"nearest"})}}><b>{detail.title}</b>
      {detail.c.published.map(x=><Link key={x.id} to={'/admin/content/'+x.id}>المادة #{x.id} · {boards.find(t=>t.id===x.board)?.name}</Link>)}
      {!!detail.c.games&&<Link to="/admin/teacher-games">ألعاب معلّمين ({detail.c.games})</Link>}
      {detail.c.drafts.map(x=><Link key={x.id} to={'/admin/content/'+x.id}>{x.status==='draft'?'مسودة':'مراجعة'} #{x.id}</Link>)}
      <button onClick={()=>show(null)}>إغلاق</button></aside>}
    {!visible.length?<p>لا توجد دروس مطابقة.</p>:<>
      <div className="cov-table" tabIndex={0} role="region" aria-label="جدول الاكتمال، استخدمي الأسهم للتمرير" key={at}><table aria-label="اكتمال محتوى الدروس"><thead><tr>
        <th>الدرس</th>{cols.map(k=><th key={k}>{labels[k]}</th>)}<th>الاكتمال</th>
      </tr></thead><tbody>
        {visible.slice(at*size,(at+1)*size).map(r=><tr key={r.l.id}>
          <th scope="row"><small>{bookName(r.b)} / {r.u.title}</small>{r.l.title}</th>
          {cols.map(k=>{
            const c=r.scope.find(x=>x.kind===k);
            if(!c||!matches(c))return <td key={k}>—</td>;
            return <Cell key={k} {...{c,row:r,boards,main,selecting}} checked={picked.has(c.key)}
              toggle={()=>toggle(c.key)} inspect={()=>show({c,title:r.l.title+' · '+labels[k]})}/>;
          })}
          <td><b>{pct(r.scope.filter(c=>c.done).length,r.scope.length)}</b></td>
        </tr>)}
      </tbody></table></div>
      <div className="cov-tools"><button disabled={!at} onClick={()=>go(at-1)}>السابق</button>
        صفحة {at+1} من {Math.ceil(visible.length/size)}
        <button disabled={(at+1)*size>=visible.length} onClick={()=>go(at+1)}>التالي</button></div>
    </>}
  </>;
  function filterReset(){go(0);pick(new Set());choose('');show(null);say('')}
}

export default function Coverage({me,refresh}){
  const [rev,set]=useState(0),[message,say]=useState('');

  const main=me.workspaces.some(w=>w.team_type==='admin');
  useEffect(()=>{
    if(main)return;
    const c=new AbortController();
    cmsRequest('/api/cms/main-workspace',{method:'POST',signal:c.signal})
      .then(()=>{if(!c.signal.aborted)return refresh(c.signal)})
      .catch(e=>{if(!c.signal.aborted)say(e.message)});
    return ()=>c.abort();
  },[main,refresh,rev]);
  function reload(text){say(text);set(n=>n+1)}

  return <section className="cov" dir="rtl">
    <div className="cov-tools"><h1>خريطة اكتمال المحتوى</h1>
      <button onClick={()=>reload('')}>تحديث الخريطة</button></div>
    {message&&<p role="status">{message}</p>}
    {main?<Report me={me} rev={rev} reload={reload}/>:!message&&"جارٍ تجهيز لوحتي…"}
  </section>;
}

function Report({me,rev,reload}){
  const catalog=useCmsData('/api/curriculum/catalog',rev),live=useCmsData(api,rev);
  const error=catalog.error||live.error;
  if(error)return <p role="alert">{error}</p>;
  if(!catalog.data||!live.data)return <PanelState title="جارٍ تجهيز الخريطة…"/>;
  return <MapView me={me} books={catalog.data.books} records={live.data} reload={reload}/>;
}
