import { Feedback } from '../../shared/feedback/ActionDialog.jsx';
import { useRef, useState } from 'react';
import { FiCheckCircle, FiList, FiMove, FiPlus } from 'react-icons/fi';
import ExamInput from '../../shared/exams/ExamInput.jsx';
import WordImport from './WordImport.jsx';
import { emptyQuestion } from './examPresets.js';
import MathGenerator from './MathGenerator.jsx';
import BankSave from './BankSave.jsx';
import { BankBrowser } from './ExamBank.jsx';
import QuestionPreview from '../../shared/exams/QuestionPreview.jsx';
import MathText from '../../shared/exams/MathText.jsx';
import MathField from './paper/MathField.jsx';
import QuestionFields from './paper/QuestionFields.jsx';
import './paper/paper.css';

const tools=[['mcq','اختيار من متعدد',FiList],['true_false','صح أو خطأ',FiCheckCircle],['written','إجابة كتابية',FiList],['numeric','إجابة عددية',FiList],['table','جدول',FiList],['line','خط الأعداد',FiList]];
const mime='application/x-wemath-question';

export default function ExamBuilder({goal,onGoal,module,sources,onMetadata,audience,questions,onChange,workspaceId,bankAllowed,title,instructions,onInstructions,worksheet}) {
  const [tab,setTab]=useState('manual'),[template,setTemplate]=useState(null),[save,setSave]=useState(null);
  const [message,setMessage]=useState(''),[preview,setPreview]=useState(false);
  const [editing,setEditing]=useState(questions.length?0:-1),[over,setOver]=useState(null);
  const [removed,setRemoved]=useState(null);
  const sheet=useRef(null),drag=useRef(null),bankPanel=useRef(null);

  function reveal(i){
    setEditing(i);
    window.requestAnimationFrame(()=>{
      const section=sheet.current?.querySelector('[data-question="'+i+'"]');
      section?.scrollIntoView?.({block:'nearest'});
      section?.querySelector('textarea')?.focus({preventScroll:true});
    });
  }
  function add(items,at=questions.length){
    if(!items.length)return;
    const next=questions.slice(0,at).concat(structuredClone(items),questions.slice(at));
    onChange(next);setMessage('');setTab('manual');setRemoved(null);reveal(at);
  }
  function insert(kind,at){
    const q=emptyQuestion();
    if(kind==='true_false'){q.type=kind;q.options=['صح','خطأ'];}
    if(!['mcq','true_false'].includes(kind))Object.assign(q,{type:kind,options:[],grid:kind==='table'?[['',''],['','']]:[]});
    add([q],at);
  }
  function move(from,to){
    if(from===to || to<0 || to>=questions.length)return;
    const next=[...questions];
    next.splice(to,0,...next.splice(from,1));
    onChange(next);setRemoved(null);
    setEditing(editing===from?to:next.indexOf(questions[editing]));
  }
  function start(e,token){
    drag.current=token;
    e.dataTransfer.setData(mime,token);
    e.dataTransfer.effectAllowed=token.startsWith('move:')?'move':'copy';
  }
  function clear(){drag.current=null;setOver(null);}
  function insertionPoint(e) {
    const block=e.target.closest('[data-question]');
    if(block){
      const rect=block.getBoundingClientRect();
      return Number(block.dataset.question)+(e.clientY>rect.top+rect.height/2?1:0);
    }
    const gap=e.target.closest('[data-gap]');
    if(gap)return Number(gap.dataset.gap);
    if(e.target.closest('.wm-sheet>header,.wm-sheet>.wm-math-field'))return 0;
    return questions.length;
  }
  function dragging(e){
    if(!drag.current)return;
    e.preventDefault();
    setOver(insertionPoint(e));
  }
  function drop(e){
    if(!drag.current)return;
    e.preventDefault();
    const token=drag.current,index=insertionPoint(e);
    clear();
    if(token.startsWith('move:')){
      const from=Number(token.slice(5));
      move(from,index>from?index-1:index);
    }else insert(token,index);
  }
  function choose(row){
    if(row.kind==='template'){setTemplate({id:row.id,payload:row.payload});setTab('generator');}
    else add(row.kind==='exam'?row.payload.questions:[row.payload]);
  }
  function remove(i){
    setRemoved({q:questions[i],i});
    onChange(questions.filter((_,j)=>i!==j));setEditing(-1);
  }
  function gap(i){
    return <div className="wm-drop" data-over={over===i} data-gap={i}>
      {over===i && <span>أفلتي هنا</span>}
    </div>;
  }
  return <section dir="rtl" className="cms-exam-builder wm-paper" aria-label={worksheet?'ورقة العمل':'ورقة الامتحان'}>
    <div className="wm-toolbar">
      <strong>{questions.length} سؤال {!worksheet&&<> · {questions.reduce((s,q)=>s+(q.points||1),0)} علامة</>}</strong>
      <label className="cms-inline-check"><input type="checkbox" checked={preview} onChange={e=>{
        setPreview(e.target.checked);setTab('manual');setSave(null);
      }}/>معاينة نسخة الطالب</label>
    </div>
    {!preview && <>
      <div className="cms-actions wm-paper-actions">
        {module&&<WordImport workspaceId={workspaceId} module={module} sources={sources} worksheet={worksheet}
          onImport={(items,data,source)=>{add(items);onMetadata(data,source);setSave(null);setMessage('تمت إضافة '+items.length+' بندًا. راجعي الإجابات واحفظي المسودة.');}}/>}
        {bankAllowed && <details className="wm-more">
          <summary>بنك الأسئلة والتوليد</summary><div className="cms-actions">
          <button type="button" aria-pressed={tab==='manual'} onClick={()=>setTab('manual')}>تحرير الأسئلة</button>
          <button type="button" aria-pressed={tab==='generator'} onClick={()=>setTab('generator')}>توليد نسخ بالأرقام</button>
          <button type="button" aria-pressed={tab==='bank'} onClick={()=>setTab('bank')}>إضافة من البنك</button>
          <button type="button" disabled={!questions.length} onClick={()=>setSave({kind:'exam',title,payload:{instructions,questions:structuredClone(questions)}})}>{worksheet?'حفظ الورقة في البنك':'حفظ الامتحان في البنك'}</button>
          </div></details>}
      </div>
      {tab!=='manual'&&<button type="button" onClick={()=>setTab('manual')}>العودة إلى التحرير</button>}
      {message && <Feedback message={message} clear={setMessage} tone={message.startsWith('تم')?'success':'error'}/>}
      {save && <div ref={bankPanel}><BankSave worksheet={worksheet} audience={audience} key={save.kind+save.title} workspaceId={workspaceId} kind={save.kind} defaultTitle={save.title} payload={save.payload} onClose={()=>setSave(null)}/></div>}
      {tab==='generator' && <MathGenerator audience={audience} key={template?.id||'new'} workspaceId={workspaceId} initialTemplate={template?.payload} onAdd={items=>add(items)} worksheet={worksheet}/>}
      {tab==='bank' && <BankBrowser worksheet={worksheet} audience={audience} workspaceId={workspaceId} onChoose={choose}/>}
    </>}
    {tab==='manual' && <div className="wm-worktable" data-preview={preview} onDragEnd={clear}>
      {!preview && <aside className="wm-tools">
        <strong>إضافة سؤال</strong><small>اسحبي أو اضغطي للإضافة</small>
        {tools.map(([kind,label,Icon])=>
          <button type="button" key={kind} draggable onDragStart={e=>start(e,kind)} onClick={()=>insert(kind)}>
            <Icon/>{label}
          </button>)}
        <small>للمعادلات اضغطي ƒx بجانب الحقل. لتعديل معادلة ضعي المؤشر داخلها.</small>
        {removed && <button type="button" onClick={()=>add([removed.q],removed.i)}>تراجع عن الحذف</button>}
      </aside>}
      <article ref={sheet} className="wm-sheet" onDragOver={dragging} onDrop={drop}>
        <header><small dir="ltr">WE MATH</small><h2>{title || (worksheet?'ورقة عمل':'امتحان')}</h2></header>
        {!preview && onInstructions ?
          <MathField label="التفاصيل / التعليمات" value={instructions} limit={30000} lines={2} placeholder="تعليمات للطالب (اختياري)" onChange={onInstructions}/> :
          instructions && <p><MathText>{instructions}</MathText></p>}
        {!preview && onGoal && <details className="wm-goal" open={goal?true:undefined}>
          <summary>هدف التعلّم (اختياري)</summary>
          <ExamInput aria-label="هدف التعلّم" maxLength={500} value={goal} onChange={e=>onGoal(e.target.value)} placeholder="ما الذي سيتعلّمه الطالب؟"/>
        </details>}
        {preview&&goal&&<p>هدف التعلّم · {goal}</p>}
        {!questions.length && <div className="wm-blank" data-over={over===0}>
          {preview?'لا توجد أسئلة بعد':<><FiPlus/><strong>اسحبي السؤال إلى هنا</strong><span>أو اختاري نوعه من عناصر الورقة</span></>}
        </div>}
        {questions.map((q,i)=><div key={i}>
          {q.section&&q.section!==questions[i-1]?.section&&<h3 className="wm-section"><MathText>{q.section}</MathText></h3>}
          {!preview && gap(i)}
          <section className="wm-block" data-question={i} data-editing={!preview && editing===i}
            >
            <div className="wm-block-title">
              {!preview && <button type="button" draggable onDragStart={e=>start(e,'move:'+i)}
                className="wm-grip" aria-label={'سحب السؤال '+(i+1)}><FiMove/></button>}
              <strong>السؤال {i+1}</strong>
              {!preview&&q.options.length>0&&q.correct<0&&<small>بانتظار تحديد الإجابة</small>}
              {!preview && <>
                <button type="button" aria-label={'رفع السؤال '+(i+1)} disabled={!i} onClick={()=>move(i,i-1)}>↑</button>
                <button type="button" aria-label={'خفض السؤال '+(i+1)} disabled={i===questions.length-1} onClick={()=>move(i,i+1)}>↓</button>
                <button type="button" onClick={()=>editing===i?setEditing(-1):reveal(i)}>{editing===i?'تم':'تعديل'}</button>
              </>}
            </div>
            {!preview && editing===i && <div className="wm-question-editor">
              <QuestionFields worksheet={worksheet} q={q} patch={changes=>onChange(questions.map((old,j)=>j===i?{...old,...changes}:old))}/>
              <div className="cms-actions wm-edit-actions">
                <button type="button" onClick={()=>add([q],i+1)}>نسخ</button>
                {bankAllowed && <button type="button" onClick={()=>{setSave({kind:'question',title:q.prompt,payload:structuredClone(q)});window.requestAnimationFrame(()=>bankPanel.current?.scrollIntoView?.({block:'start'}));}}>حفظ السؤال بالبنك</button>}
                <button type="button" onClick={()=>remove(i)}>حذف السؤال</button>
              </div>
            </div>}
            {(preview||editing!==i)&&<QuestionPreview worksheet={worksheet} question={q} answers={!preview}/>}
          </section>
        </div>)}
        {!preview && gap(questions.length)}
        {!preview && <button type="button" onClick={()=>add([emptyQuestion()])}>＋ إضافة سؤال فارغ</button>}
      </article>
    </div>}
  </section>;
}
