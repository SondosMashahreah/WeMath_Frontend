import { Feedback, notify } from '../../shared/feedback/ActionDialog.jsx';
import { useRef, useState } from 'react';
import { FiFileText } from 'react-icons/fi';
import { API_BASE_URL } from '../../shared/api/client.js';
import { getAdminToken } from './api.js';
import ExamInput from '../../shared/exams/ExamInput.jsx';
import MathText from '../../shared/exams/MathText.jsx';
import QuestionPreview from '../../shared/exams/QuestionPreview.jsx';
import './word-import.css';

async function request(path,body){
  const res=await fetch(API_BASE_URL+'/api/cms/'+path,{method:'POST',headers:{Authorization:'Bearer '+getAdminToken()},body});
  const data=await res.json().catch(()=>null);
  if(!res.ok || !data)throw Error(typeof data?.detail==='string'?data.detail:'تعذّر قراءة الملف. تحقّقي من الاتصال ونسخة الخادم.');
  return data;
}
function applyKey(questions, text){
  if(!text.trim())return questions;
  const tokens=text.trim().split(/[،,;؛\s]+/);
  let index=0;
  const result=questions.map(q=>{
    if(!q.options.length)return q;
    const raw=tokens[index++]?.toLowerCase()||'';
    const token=raw.replace(/[إأآ]/g,'ا').replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c));
    let correct=-1;
    if(q.type==='true_false'){
      if(['صح','ص','✓','true'].includes(token))correct=0;
      if(['خطا','خ','✗','false'].includes(token))correct=1;
    }else if(token.length===1){
      correct=/^[1-6]$/.test(token)?Number(token)-1:Math.max('ابجدهو'.indexOf(token),'abcdef'.indexOf(token));
    }
    if(correct<0||correct>=q.options.length)throw Error('راجعي الإجابة رقم '+index+' في المفتاح وترتيب الاختيارات.');
    return {...q,correct};
  });
  if(index!==tokens.length)throw Error('عدد الإجابات في المفتاح لا يطابق البنود المحدّدة.');
  return result;
}

export default function WordImport({workspaceId,module,worksheet,sources=[],onImport}) {
  const dialog=useRef(null);
  const [key,setKey]=useState('');
  const [file,setFile]=useState(null),[result,setResult]=useState(null);
  const [error,setError]=useState(''),[busy,setBusy]=useState(false);
  const [selected,setSelected]=useState([]),[archive,setArchive]=useState(false);
  const query=new URLSearchParams({workspace_id:workspaceId,module});
  const chosen=result?.questions.filter((_,i)=>selected[i])||[];
  async function read(input){
    const f=input.files[0];input.value='';
    if(!f)return;
    setResult(null);setError('');setArchive(false);setFile(f);setKey('');
    if(!/\.docx$/i.test(f.name)||f.size>10485760){setError('اختاري ملف DOCX حتى ١٠ ميغابايت.');return;}
    query.set('filename','paper.docx');
    setBusy(true);
    try{
      const parsed=await request('exams/import-word?'+query,await f.arrayBuffer());
      setResult(parsed);setSelected(parsed.questions.map(()=>true));
    }catch(e){setError(e.message);}finally{setBusy(false);}
  }
  async function confirm(){
    setBusy(true);setError('');
    try{
      const ready=applyKey(chosen,key);
      let source;
      if(archive){
        query.set('filename','original.docx');
        source=(await request('media?'+query,await file.arrayBuffer())).asset_id;
      }
      onImport(ready,result,source);dialog.current.close();
    }catch(e){setError(e.message);}finally{setBusy(false);}
  }
  async function download(id){
    const response=await fetch(API_BASE_URL+'/api/cms/media/'+id,{headers:{Authorization:'Bearer '+getAdminToken()}});
    if(!response.ok)throw Error('تعذر تنزيل المستند');
    const a=document.createElement('a');
    a.href=URL.createObjectURL(await response.blob());a.download='exam-'+id+'.docx';a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  }
  return <>
    <button type="button" onClick={()=>{setResult(null);setError('');setFile(null);dialog.current.showModal();}}><FiFileText/> استيراد من Word</button>
    {sources.map((id,i)=><button type="button" key={id} onClick={()=>download(id).catch(e=>notify(e.message,'error'))}>تنزيل الأصل {i+1}</button>)}
    <dialog ref={dialog} dir="rtl" className="wm-word" aria-label="استيراد أسئلة Word" onCancel={e=>{if(busy)e.preventDefault();}}>
      <header><strong>استيراد أسئلة من Word</strong><button type="button" disabled={busy} onClick={()=>dialog.current.close()}>إغلاق</button></header>
      <div className="wm-word-scroll">
        <p>اختاري ملف DOCX بنص قابل للتحديد وأسئلة مرقّمة. راجعي الفروع والصور قبل الإضافة.</p>
        <label className="wm-word-file">{file?'تغيير الملف · '+file.name:'اختيار ملف Word · حتى ١٠ ميغابايت'}
          <input type="file" accept=".docx" aria-label="ملف Word" disabled={busy} onChange={e=>read(e.target)}/>
        </label>
        {result&&<>
          <h3>{result.title||'معاينة الأسئلة'}</h3>
          <p><MathText>{result.instructions}</MathText></p>
          <p>حدّدي الإجابات الصحيحة في المحرّر قبل النشر. الأسئلة المفتوحة للمراجعة الذاتية ولا تُحتسب في التصحيح الآلي.</p>
          {result.warnings.map(w=><p key={w} className="wm-caution">{w}</p>)}
          {chosen.some(q=>q.options.length>0)&&<label>مفتاح إجابات البنود المحدّدة ({chosen.filter(q=>q.options.length).length} إجابات، اختياري)
            <ExamInput placeholder="مثال أ ج د صح خطأ" value={key} disabled={busy} onChange={e=>setKey(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')e.preventDefault();}}/>
            <small>اكتبي حروف الاختيارات ثم صح أو خطأ حسب ترتيب البنود، وتجاوزي الأسئلة المفتوحة.</small>
          </label>}
          <label className="cms-inline-check"><input type="checkbox" disabled={busy||sources.length>=30} checked={archive} onChange={e=>setArchive(e.target.checked)}/>حفظ أصل الملف لمسؤولي اللوحة دون إرفاقه بنسخة الطالب</label>
          <button type="button" disabled={busy} onClick={()=>{setSelected(selected.map(()=>!selected.every(Boolean)));setKey('');}}>{selected.every(Boolean)?'إلغاء تحديد الكل':'تحديد الكل'}</button>
          {result.questions.map((q,i)=><section key={i}>
            {q.section && q.section!==result.questions[i-1]?.section&&<h4><MathText>{q.section}</MathText></h4>}
            <label className="cms-inline-check"><input type="checkbox" disabled={busy} checked={selected[i]} onChange={()=>{setSelected(selected.map((v,j)=>i===j?!v:v));setKey('');}}/>البند {i+1}</label>
            <QuestionPreview worksheet={worksheet} question={q} answers={false}/>
          </section>)}
        </>}
      </div>
      {error&&<Feedback message={error} clear={setError} tone="error"/>}
      {busy&&<p role="status">جارٍ معالجة الملف…</p>}
      {result&&<footer><strong>{chosen.length} بندًا {!worksheet&&<> · {chosen.reduce((n,q)=>n+q.points,0)} علامة</>}</strong>
        <button type="button" className="cms-primary" disabled={busy||!chosen.length} onClick={confirm}>إضافة المحدّد للورقة</button>
      </footer>}
    </dialog>
  </>;
}
