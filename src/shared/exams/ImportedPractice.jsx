import {localizeInput} from './ExamInput.jsx';
import { Fragment } from 'react';
import ResponseField from './ResponseField.jsx';
import QuestionImage from './QuestionImage.jsx';
import MathText from './MathText.jsx';

function complete(q,value){
  if(q.options.length)return Number.isInteger(value)&&value>=0&&value<q.options.length;
  if(q.type==='table')return q.grid.every((r,i)=>r.every((c,j)=>c||value?.[i+'-'+j]?.trim()));
  if(q.type==='line')return !!value?.length;
  return !!value?.trim();
}

function order(list,key){
  const rows=list.map((value,index)=>[value,index]);
  if(!key)return rows;
  let seed=17;
  for(const c of key)seed=(Math.imul(seed,31)+c.charCodeAt(0))>>>0;
  for(let i=rows.length-1;i>0;i--){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    const j=Math.floor(seed/4294967296*(i+1));
    [rows[i],rows[j]]=[rows[j],rows[i]];
  }
  return rows;
}

export default function ImportedPractice({rules,seed,worksheet=false,questions,answers,checked,change,check,reset}){
  const total=worksheet?0:questions.reduce((s,q)=>s+(q.options.length?q.points:0),0);
  const score=worksheet?0:questions.reduce((s,q,i)=>s+(q.options.length&&answers[i]===q.correct?q.points:0),0);
  const rows=order(questions,rules?.shuffle_questions&&seed);
  return <div>
    {rows.map(([q,i],pos)=><Fragment key={i}>
      {q.section&&q.section!==rows[pos-1]?.[0].section&&<h4 className="wm-response-group"><MathText>{q.section}</MathText></h4>}
      <fieldset className="wm-response-task">
        <legend>{pos+1}. <MathText>{q.prompt}</MathText> {!worksheet&&<small>({q.points} علامة)</small>}</legend>
        <QuestionImage question={q}/>
        {q.options.length?order(q.options,rules?.shuffle_options&&seed&&q.type!=='true_false'&&!q.correction&&seed+'-'+i).map(([v,j])=><label style={{display:'block'}} key={j}>
          <input type="radio" checked={answers[i]===j} onChange={()=>change(i,j)}/> <MathText>{v}</MathText></label>):
          <ResponseField q={q} value={answers[i]} onChange={v=>change(i,v)}/>}
        {q.correction&&answers[i]===1&&<textarea dir="rtl" className="wm-response-text" placeholder="صحّحي العبارة الخاطئة" maxLength={500}
          value={answers['fix'+i]||''} onChange={e=>change('fix'+i,localizeInput(e))}/>}
        {checked&&<p role="status">{q.options.length?(answers[i]===q.correct?'إجابة صحيحة':<>الإجابة الصحيحة <MathText>{q.options[q.correct]}</MathText></>):<>للمراجعة الذاتية <MathText>{q.solution}</MathText></>} <MathText>{q.explanation}</MathText></p>}
      </fieldset>
    </Fragment>)}
    {checked&&!!total&&<p role="status">نتيجة الاختيارات والصح والخطأ فقط {score} / {total}</p>}
    <p>{worksheet?'راجعي إجاباتك مع الحل المتاح.':'تظهر نتيجة الأسئلة المفتوحة بعد تصحيحها.'}</p>
    <button type="button" className="student-primary-button" disabled={!questions.every((q,i)=>complete(q,answers[i])&&(!q.correction||answers[i]!==1||answers['fix'+i]?.trim()))} onClick={check}>تحقق من الإجابات</button>
    {checked&&reset&&<button type="button" onClick={reset}>جرّب مجددًا</button>}
  </div>;
}
