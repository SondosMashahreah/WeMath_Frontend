import {useState} from 'react';
import {ask} from '../../shared/feedback/ActionDialog.jsx';
import {cmsRequest} from './api.js';
import {Link, useNavigate, useSearchParams} from 'react-router-dom';
import WorkshopCalendar from '../../shared/calendar/WorkshopCalendar.jsx';
import {CATEGORIES, TITLES} from '../platform/domain/navigation.js';
import {useCmsData} from './useCmsData.js';
import {STATUS} from './constants.js';

const local={
  'local-math-tools':'إنتاج وسائل الرياضيات التعليمية',
  'local-inclusive-math-tools':'إنتاج وسائل الرياضيات التعليمية لذوي الإعاقة',
  'local-super-pi':'سوبر باي فلسطين'
};

function InitiativeList({query,open}){
  const [params,setParams]=useSearchParams();
  const pageKey=query.collection?query.collection+'_offset':'offset';
  const offset=Math.max(0,Number(params.get(pageKey))||0);
  const {data,error}=useCmsData('/api/cms/content?'+new URLSearchParams({...query,offset}));
  const page=n=>{const next=new URLSearchParams(params);next.set(pageKey,n);setParams(next)};
  if(error)return <p role="alert">{error.message||String(error)}</p>;
  if(!data)return <p role="status">جارٍ تحميل المنشورات…</p>;
  return <>
    {data.items.length===0&&<p>{query.collection?'لا توجد ملفات بعد.':'لا توجد منشورات في هذه الصفحة بعد.'}</p>}
    {data.items.map(row=><article className="cms-panel cms-row" key={row.id}>
      <strong>{row.title}</strong><span>{STATUS[row.status]}</span>
      <button onClick={()=>open(row)}>فتح وتعديل</button>
    </article>)}
    <div className="cms-actions">
      {offset>0&&<button onClick={()=>page(offset-25)}>السابق</button>}
      {offset+25<data.total&&<button onClick={()=>page(offset+25)}>التالي</button>}
    </div>
  </>;
}

function ExistingEvents({section,category,competitionKey,board,open}){
  const [offset,setOffset]=useState(0),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const query=new URLSearchParams({section,category,competition_key:competitionKey,offset});
  const result=useCmsData('/api/cms/legacy?'+query);
  async function edit(row){
    if(busy||!await ask('نقل إدارة «'+row.title+'» إلى لوحة «'+board.name+'» لبدء التعديل؟','نقل وتعديل'))return;
    setBusy(true);
    try{
      open(await cmsRequest('/api/cms/legacy/adopt',{method:'POST',body:{entry_id:row.id,workspace_id:board.id}}));
    }catch(e){setError(e.message);setBusy(false)}
  }
  if(result.error)return <p role="alert">{result.error}</p>;
  if(!result.data||!result.data.total)return null;
  return <details className="wm-external-dates">
    <summary>مواعيد موجودة قبل إنشاء اللوحة ({result.data.total})</summary>
    {error&&<p role="alert">{error}</p>}
    {result.data.items.map(row=><div className="cms-row" key={row.id}>
      <span><bdi>{row.date}</bdi> · {row.title}</span>
      <button disabled={busy} onClick={()=>edit(row)}>نقل وتعديل</button>
    </div>)}
    {offset>0&&<button onClick={()=>setOffset(offset-25)}>السابق</button>}
    {offset+25<result.data.total&&<button onClick={()=>setOffset(offset+25)}>التالي</button>}
  </details>
}

export default function SectionManager({me,section}){
  const [params]=useSearchParams(),navigate=useNavigate();
  const boards=me.workspaces.filter(w=>w.active&&w.modules.includes(section));
  const board=boards.find(w=>String(w.id)===params.get('workspace_id'))||boards.find(w=>w.team_type==='admin')||boards[0];
  const base=me.is_admin?'/admin/mine':'/admin';
  if(!board)return <Link to={base}>لا توجد لوحة نشطة لهذا القسم. العودة للمواد</Link>;
  const categories=CATEGORIES[section], cat=params.get('category');
  const category=Object.hasOwn(categories,cat)?cat:'';
  const scoped=section==='competitions'&&category==='scientific';
  const key=scoped&&Object.hasOwn(local,params.get('competition_key'))?params.get('competition_key'):'';
  const root={area:section,workspace_id:board.id};
  const url=values=>base+'?'+new URLSearchParams({...root,...values});
  const title=local[key]||categories[category];
  const open=row=>navigate('/admin/content/'+row.id,{state:{back:base+'?'+params}});
  const create=day=>navigate('/admin/content/new?'+new URLSearchParams({
    workspace:board.id,module:section,category,...(key?{competition_key:key}:{}),...(day?{event_date:day}:{})
  }),{state:{back:base+'?'+params}});
  return <>
    <nav className="wm-links">
      <Link to={me.is_admin?'/admin/manage':base}>إدارة المحتوى</Link>
      <Link to={url({})}>{TITLES[section]}</Link>
      {scoped&&<Link to={url({category})}>محلية</Link>}
      <Link to={base+'?module='+section+'&workspace_id='+board.id}>كل المواد والمسودات</Link>
      {me.is_admin&&<Link to={'/admin/legacy?section='+section}>المحتوى السابق</Link>}
    </nav>
    <div className="cms-heading"><h1>{title&&section!=='initiatives'?'إدارة المواعيد':title||TITLES[section]}</h1>
      {boards.length>1&&<label>اللوحة<select value={board.id} onChange={e=>navigate(url({workspace_id:e.target.value,category,competition_key:key}))}>
        {boards.map(w=><option key={w.id} value={w.id}>{w.name}</option>)}</select></label>}
    </div>
    {(!category||scoped&&!key)?<div className="wm-areas">
      {Object.entries(scoped?local:categories).map(([id,label])=>
        <Link key={id} to={url(scoped?{category,competition_key:id}:{category:id})}>
          <h2>{label}</h2><span>{section==='initiatives'?'المنشورات وإضافة محتوى':!scoped&&section==='competitions'&&id==='scientific'?'اختيار المسابقة':'التقويم والأرشيف والأدلة'} ←</span>
        </Link>)}
    </div>:section==='initiatives'?<section className="cms-panel">
      <div className="cms-heading"><h2>المنشورات</h2><button className="cms-primary" onClick={()=>create()}>+ إضافة منشور</button></div>
      <InitiativeList query={{module:section,category,workspace_id:board.id}} open={open}/>
    </section>:<section className="cms-panel">
      {me.is_admin&&<section aria-label="إدارة الملفات">
        <h2>ملفات {title}</h2>
        <div className="wm-file-grid">
          {Object.entries({calendar:'التقويم',archive:'الأرشيف',guide:'الأدلة'}).map(([collection,name])=>{
            const module=section==='competitions'?'competition_guide':'workshop_guide';
            const query={module,category,competition_key:key,collection};
            return <div key={collection}>
              <h3>{name}</h3>
              <button className="cms-primary" onClick={()=>navigate('/admin/content/new?'+new URLSearchParams({
                ...query,workspace:boards.find(w=>w.team_type==='admin')?.id||board.id
              }),{state:{back:base+'?'+params}})}>{collection==='guide'?'+ إضافة دليل':'+ إرفاق ملف في '+name}</button>
              <details><summary>إدارة الملفات</summary><InitiativeList query={query} open={open}/></details>
            </div>
          })}
        </div>
        <p>تظهر الملفات بعد النشر. يمكنك رفع مستندات وصور دون إضافة موعد.</p>
      </section>}
      {me.is_admin&&<ExistingEvents key={category+key} section={section} category={category} competitionKey={key} board={board} open={open}/>}
      <WorkshopCalendar section={section} competitionKey={key} category={category} title={title}
        workspaceId={board.id} onOpen={open} onCreate={create}/>
    </section>}
  </>;
}
