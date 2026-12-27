import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useFamily } from '../application/familyContext.js';
import './family-shelf.css';

export function useShelf() {
  const [params,setParams] = useSearchParams();
  const {data} = useFamily();
  const children = data.children;
  const child = children.find(c=>String(c.id)===params.get('child_id'));
  const module = params.get('module') || '';
  const level = module==='parent_weekly' ? params.get('level') || '' : '';
  const q = params.get('q') || '';
  const offset = Math.max(0,parseInt(params.get('offset'),10)||0);
  const query = new URLSearchParams({module,level,q,offset});
  if(child) query.set('child_id',child.id);
  function change(fields) {
    const next = new URLSearchParams(query);
    for(const [key,value] of Object.entries({offset:0,...fields})) {
      if(value) next.set(key,value); else next.delete(key);
    }
    setParams(next);
  }
  return {children,child,module,level,q,offset,query,change};
}

export function FamilyFilters({shelf,data}) {
  const {children,child,module,level,q,change} = shelf;
  const suggestion = data.suggested;
  return <>
    <div className="family-filters">
      <label>عرض المحتوى المناسب لـ
        <select value={child?.id || ''} onChange={e=>change({child_id:e.target.value,level:''})}>
          <option value="">كل الصفوف</option>
          {children.map(c=><option key={c.id} value={c.id}>{c.full_name}{c.grade?' · الصف '+c.grade:''}</option>)}
        </select>
      </label>
      <form key={q} onSubmit={e=>{e.preventDefault();change({q:e.currentTarget.elements.searchText.value.trim()});}}>
        <input type="search" name="searchText" aria-label="بحث في محتوى الأهل" maxLength={100} placeholder="اسم الدرس أو الموضوع" defaultValue={q}/>
        <button>بحث</button>{q && <button type="button" onClick={()=>change({q:''})}>مسح</button>}
      </form>
    </div>
    <nav aria-label="أقسام الأهل" className="family-sections">
      {Object.entries({'':'الكل',...data.sections}).map(([id,label])=>
        <button key={id} aria-pressed={module===id} onClick={()=>change({module:id,level:'',q:''})}>{label}</button>)}
    </nav>
    {child && !child.grade && <p>أكمل صف الطفل لتصفية المواد حسب الصف.</p>}
    {module==='parent_weekly' && <section className="family-level">
      <h2>خطة من سبعة أيام</h2>
      {suggestion ? <>
        <p>متوسط آخر نتائج متاحة ({suggestion.count}) هو {suggestion.percent}٪. المستوى المقترح هو {data.levels[suggestion.level]}.</p>
        <button onClick={()=>change({level:suggestion.level})}>عرض المستوى المقترح</button>
        <small>نستخدم حتى ٣ نتائج. أقل من ٦٠٪ لدعم الأساسيات، ومن ٦٠٪ إلى أقل من ٨٥٪ للتثبيت، ومن ٨٥٪ للإثراء.</small>
      </> : <p>{child?'لا توجد نتائج مسجّلة بعد. اختر المستوى المناسب لطفلك.':'اختر طفلًا لعرض اقتراح حسب نتائجه، أو حدّد المستوى بنفسك.'}</p>}
      <label>المستوى <select value={level} onChange={e=>change({level:e.target.value})}>
        <option value="">كل المستويات</option>
        {Object.entries(data.levels).map(([key,label])=><option key={key} value={key}>{label}</option>)}
      </select></label>
    </section>}
    <p role="status">{data.total} مادة</p>
  </>;
}

export function FamilyCard({item,data,children}) {
  const [open,setOpen] = useState(false);
  const m = item.family || {};
  return <details onToggle={e=>setOpen(e.currentTarget.open)}>
    <summary><small>{[data.sections[item.module],m.grade && 'الصف '+m.grade,m.track,m.period,m.unit,m.lesson,data.levels[m.level]].filter(Boolean).join(' · ')}</small>
      {item.title}</summary>
    {open && <>
      <p>{item.summary}</p>
      {m.days && <ol className="family-week">{m.days.map((task,i)=><li key={i}><strong>اليوم {i+1}</strong>{task}</li>)}</ol>}
    </>}
    {(open || item.module==='parent_quiz') && children}
  </details>;
}
