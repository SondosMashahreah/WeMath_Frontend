import {createPortal} from 'react-dom';
import {useState} from 'react';
import {FiPlus,FiTrash2,FiBookOpen,FiPrinter,FiCheck} from 'react-icons/fi';
import './notebook.css';

const fields=[
  ['objective','الأهداف','ماذا سيتعلّم الطلبة؟'],
  ['procedures','الإجراءات والأنشطة والوسائل','كيف ستقدّم الفكرة؟ اكتب خطوات النشاط والأدوات اللازمة.'],
  ['evaluation','التقويم','كيف ستتحقق من الفهم؟'],
  ['notes','الملاحظات','ملاحظات الحصة']
];
const empty=()=>({objective:'',procedures:'',evaluation:'',notes:''});
const notes=[['principal','ملاحظات مدير المدرسة'],['supervisor','ملاحظات المشرف التربوي']];
export function asPlan(v={}){
  if(v?.rows)return v;
  return {subject:'الرياضيات',sessions:1,duration:v?.duration||45,start:null,end:null,principal:'',supervisor:'',
    materials:v?.materials||'',rows:[{...empty(),objective:v?.objectives||'',procedures:v?.steps||'',evaluation:v?.assessment||''}]};
}

export function PlanSheet({value}){
  const p=asPlan(value);
  return <section className="nb-sheet" dir="rtl">
    <div>{p.subject} · عدد الحصص {p.sessions} · {p.duration} دقيقة للحصة</div>
    {(p.start||p.end)&&<p>الفترة الزمنية من <bdi>{p.start||'—'}</bdi> إلى <bdi>{p.end||'—'}</bdi></p>}
    <table><thead><tr>{fields.map(([k,l])=><th key={k}>{l}</th>)}</tr></thead>
      <tbody>{p.rows.map((row,i)=><tr key={i}>{fields.map(([k,l])=><td key={k} data-label={l}>{row[k]||'—'}</td>)}</tr>)}</tbody>
    </table>
    {p.materials&&<p>الوسائل الإضافية · {p.materials}</p>}
    {notes.map(([k,l])=><div className="nb-note" key={k}><strong>{l}</strong><p>{p[k]||' '}</p></div>)}
  </section>
}

export function PlanFields({value,onChange}){
  const p=asPlan(value);
  const patch=change=>onChange({...p,...change});
  const [removed,setRemoved]=useState(null);
  function remove(i){
    setRemoved({row:p.rows[i],i});
    patch({rows:p.rows.filter((_,j)=>j!==i)});
  }
  return <section className="nb-fields" dir="rtl">
    <div className="nb-dates">
      <label>المبحث<input maxLength={100} value={p.subject} onChange={e=>patch({subject:e.target.value})}/></label>
      <label>من تاريخ<input type="date" value={p.start||''} onChange={e=>patch({start:e.target.value||null})}/></label>
      <label>إلى تاريخ<input type="date" min={p.start||undefined} value={p.end||''} onChange={e=>patch({end:e.target.value||null})}/></label>
      <label>عدد الحصص<input type="number" required min="1" max="999" value={p.sessions} onChange={e=>patch({sessions:e.target.value===''?'':+e.target.value})}/></label>
      <label>الدقائق للحصة<input type="number" required min="5" max="180" value={p.duration} onChange={e=>patch({duration:e.target.value===''?'':+e.target.value})}/></label>
    </div>
    <div className="nb-heading"><h3>سير الدرس</h3><span>عدد البنود · {p.rows.length}</span></div>
    <div className="nb-grid nb-labels">{fields.map(([key,label])=><strong key={key}>{label}</strong>)}<span/></div>
    {p.rows.map((row,i)=><div key={i} className="nb-grid nb-row">
      {fields.map(([k,label,ph])=><label key={k}><span>{label}</span>
        <textarea aria-label={label+' · البند '+(i+1)} rows={5} maxLength={k==='procedures'?10000:4000}
          value={row[k]} placeholder={ph} onChange={e=>patch({rows:p.rows.map((r,j)=>j===i?{...r,[k]:e.target.value}:r)})}/>
      </label>)}
      <button type="button" className="nb-delete" disabled={p.rows.length===1} aria-label={'حذف البند '+(i+1)} onClick={()=>remove(i)}><FiTrash2/></button>
    </div>)}
    <div className="nb-heading"><button type="button" onClick={()=>patch({rows:[...p.rows,empty()]})}><FiPlus/> إضافة بند</button>
      {removed&&<button type="button" onClick={()=>{const rows=[...p.rows];rows.splice(removed.i,0,removed.row);patch({rows});setRemoved(null)}}>تراجع عن الحذف</button>}
    </div>
    {p.materials&&<label>الوسائل الإضافية<textarea value={p.materials} maxLength={2000} onChange={e=>patch({materials:e.target.value})}/></label>}
    <div className="nb-comments">{notes.map(([key,label])=><label key={key}>{label}<textarea rows={2} placeholder="اختياري" value={p[key]} maxLength={4000} onChange={e=>patch({[key]:e.target.value})}/></label>)}</div>
  </section>
}

export default function Notebook({book,lesson,title,setTitle,value,onChange,onSave,onClose,busy,error}){
  const [preview,setPreview]=useState(false);
  const unit=book.units.find(u=>u.lessons.some(l=>l.id===lesson.id));
  return <main className="nb-page" dir="rtl">
    {preview&&createPortal(<article dir="rtl" className="nb-print">
      <header>WE MATH · دفتر التحضير · الصف {book.grade} · {book.period_label||book.title} · {unit?.title}</header>
      <h1>{title||lesson.title}</h1>{title&&title!==lesson.title&&<p>{lesson.title}</p>}
      <PlanSheet value={value}/>
    </article>,document.body)}
    <form className="nb-frame" onSubmit={onSave}>
      <header className="nb-heading"><div><small><FiBookOpen/> دفتر التحضير · الصف {book.grade}</small>
        <h1>{lesson.title}</h1><p>{book.period_label||book.title} · {unit?.title}</p></div>
        <button type="button" disabled={busy} onClick={onClose}>رجوع ←</button>
      </header>
      <fieldset disabled={busy} className="nb-paper">
        <label className="nb-title">عنوان التحضير<input required minLength={2} maxLength={180} value={title} onChange={e=>setTitle(e.target.value)}/></label>
        {preview?<PlanSheet value={value}/>:<PlanFields value={value} onChange={onChange}/>}
      </fieldset>
      <footer>{error&&<p role="alert">{error}</p>}
        <button type="button" onClick={e=>{if(preview||e.currentTarget.form.reportValidity())setPreview(!preview)}}>{preview?'العودة للتحرير':'معاينة الورقة'}</button>
        {preview&&<button type="button" onClick={()=>window.print()}><FiPrinter/> طباعة A4</button>}
        <button disabled={busy} className="nb-save"><FiCheck/>{busy?'جارٍ الحفظ…':'حفظ التحضير'}</button>
      </footer>
    </form>
  </main>
}
