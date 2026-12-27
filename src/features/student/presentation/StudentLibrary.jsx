import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { FiBookOpen, FiX, FiArrowRight } from 'react-icons/fi';
import { apiRequest, getToken, safeExternalUrl } from '../../../shared/api/client.js';
import PrivateMedia from '../../../shared/media/PrivateMedia.jsx';
import './library.css';

const scopeNames = { year:'السنة الدراسية', lesson:'الدرس', unit:'الوحدة', book:'الفصل' };
const number = n => Number(n).toLocaleString('ar-EG',{useGrouping:false});
const normal = text => String(text).toLowerCase().replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c))
  .replace(/[أإآ]/g,'ا').replace(/[ً-ْـ]/g,'');
function context({meta}) {
  return [meta.year && number(meta.year),meta.page && 'صفحة '+number(meta.page),
    meta.question && 'سؤال '+meta.question, meta.english, meta.symbol].filter(Boolean).join(' · ');
}
function Resource({item,endpoint,token}) {
  const links = [item.url, ...item.attachments].map(safeExternalUrl).filter(Boolean);
  return <article className="wl-item">
    <small>{item.label} · {scopeNames[item.scope]}</small>
    <h2>{item.title}</h2>
    <bdi>{context(item)}</bdi>
    {item.summary && <p>{item.summary}</p>}
    {item.body && <p dir="auto">{item.body}</p>}
    {links.map((url,i)=><a key={i} target="_blank" rel="noreferrer" href={url}>فتح الرابط {number(i+1)} ↗</a>)}
    {item.media.map((asset,i)=><div key={asset.asset_id} className="wl-asset">
      {asset.kind==='document' && <strong>{item.category==='past_exam' && i===1 ? 'نموذج الإجابة' : 'المرفق '+number(i+1)}</strong>}
      <PrivateMedia asset={asset} token={token} endpoint={endpoint+"/media/"}/>
    </div>)}
    {item.meta.answer && <details><summary>{{formula:'مثال تطبيقي',mistake:'عرض التصحيح',past_exam:'عرض الحل'}[item.category] || 'التفاصيل'}</summary>
      <p dir="auto">{item.meta.answer}</p></details>}
  </article>;
}
function LibraryDialog({state,close,teacher,token}) {
  const dialog=useRef(null), content=useRef(null), back=useRef(null), last=useRef(null);
  const [items,setItems]=useState(null), [error,setError]=useState(''), [retry,reload]=useState(0);
  const [query,search]=useState(''), [type,filter]=useState(''), [active,select]=useState(null);
  const {semester,unit,lesson}=state;
  const endpoint=teacher?'/api/platform/teachers/materials':'/api/learning/library';
  const title=teacher?'محتوى المعلم':'مكتبة الطالب';
  useEffect(()=>{
    const el=dialog.current;
    el.showModal();
    return ()=>el.close();
  },[]);
  useEffect(()=>{
    const controller=new AbortController();
    const params = new URLSearchParams({book:semester,unit:unit||'',lesson:lesson||''});
    setError('');
    apiRequest(endpoint+'?'+params,{token,signal:controller.signal})
      .then(data=>{if(!controller.signal.aborted)setItems(data);})
      .catch(e=>{if(!controller.signal.aborted)setError(e.message);});
    return ()=>controller.abort();
  },[semester,unit,lesson,retry,token,endpoint]);
  useEffect(()=>{
    if (active) {content.current.scrollTop=0;back.current.focus();}
    else if(last.current) dialog.current.querySelector('[data-entry="'+last.current+'"]')?.focus();
  },[active]);
  const visible=(items||[]).filter(row=> (!type || row.category===type) &&
    normal([row.title,row.label,row.summary,context(row),row.body].join(' ')).includes(normal(query.trim())));
  return createPortal(<dialog ref={dialog} dir="rtl" aria-label={title} className="wl-dialog"
    onCancel={e=>{e.preventDefault();active?select(null):close();}}>
    <header>
      {active ? <button type="button" ref={back} onClick={()=>select(null)}><FiArrowRight/> رجوع للمكتبة</button> :
        <h2><FiBookOpen/> {title}</h2>}
      <button type="button" onClick={close} aria-label="إغلاق المكتبة"><FiX/></button>
    </header>
    <div className="wl-content" ref={content}>
      {active ? <Resource item={active} token={token} endpoint={endpoint}/> : <>
        {error ? <p role="alert">{error} <button onClick={()=>reload(n=>n+1)}>إعادة المحاولة</button></p> :
          !items ? <p role="status">جارٍ تحميل المكتبة…</p> :
          !items.length ? <p role="status">لم تُنشر مواد إضافية هنا بعد.</p> : <>
          <div className="wl-search">
            <input type="search" aria-label="البحث في المكتبة" placeholder={teacher?'ابحث في عناوين المواد ومحتواها':'ابحث عن موضوع، مصطلح أو رقم صفحة'} value={query} onChange={e=>search(e.target.value)}/>
            <select aria-label="نوع المادة" value={type} onChange={e=>filter(e.target.value)}>
              <option value="">كل الأنواع</option>
              {[...new Map(items.map(item=>[item.category,item.label]))].map(([id,label])=><option key={id} value={id}>{label}</option>)}
            </select>
          </div>
          {!visible.length && <p role="status">لا توجد نتائج مطابقة.</p>}
          {Object.entries(scopeNames).map(([id,label])=>{
            const group=visible.filter(item=>item.scope===id);
            return group.length ? <section key={id}><h3>مواد {label} · {number(group.length)}</h3>
              <div className="wl-grid">{group.map(item=><button type="button" data-entry={item.id} key={item.id}
                onClick={()=>{last.current=item.id;select(item);}}>
                <small>{item.label}</small><strong>{item.title}</strong>
                {context(item)&&<bdi>{context(item)}</bdi>}
                {item.summary&&<span>{item.summary}</span>}
              </button>)}</div></section> : null;
          })}
        </>}
      </>}
    </div>
  </dialog>, document.body);
}
export default function CurriculumLibrary({state,inline=false,teacher=false,token=getToken()}) {
  const [open,setOpen]=useState(false);
  if(!state?.semester)return null;
  return <>
    <button type="button" aria-haspopup="dialog" className={'wl-open '+(inline?'wl-inline':'wl-hive')} onClick={()=>setOpen(true)}>
      <FiBookOpen/> {teacher?'محتوى المعلم':'مكتبة '+(state.lesson?'الدرس':state.unit?'الوحدة':'الفصل')}
    </button>
    {open && <LibraryDialog teacher={teacher} token={token} key={[state.semester,state.unit,state.lesson].join('/')} state={state} close={()=>setOpen(false)}/>}
  </>;
}
