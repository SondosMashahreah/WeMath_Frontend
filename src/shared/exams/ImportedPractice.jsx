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

export default function ImportedPractice({worksheet=false,questions,answers,checked,change,check,reset}){
  const total=worksheet?0:questions.reduce((s,q)=>s+(q.options.length?q.points:0),0);
  const score=worksheet?0:questions.reduce((s,q,i)=>s+(q.options.length&&answers[i]===q.correct?q.points:0),0);
  return <div>
    {questions.map((q,i)=><Fragment key={i}>
      {q.section&&q.section!==questions[i-1]?.section&&<h4 className="wm-response-group"><MathText>{q.section}</MathText></h4>}
      <fieldset className="wm-response-task">
        <legend>{i+1}. <MathText>{q.prompt}</MathText> {!worksheet&&<small>({q.points} علامة)</small>}</legend>
        <QuestionImage question={q}/>
        {q.options.length?q.options.map((v,j)=><label style={{display:'block'}} key={j}>
          <input type="radio" checked={answers[i]===j} onChange={()=>change(i,j)}/> <MathText>{v}</MathText></label>):
          <ResponseField q={q} value={answers[i]} onChange={v=>change(i,v)}/>}
        {q.correction&&answers[i]===1&&<textarea dir="rtl" className="wm-response-text" placeholder="صحّحي العبارة الخاطئة" maxLength={500}
          value={answers['fix'+i]||''} onChange={e=>change('fix'+i,localizeInput(e))}/>}
        {checked&&<p role="status">{q.options.length?(answers[i]===q.correct?'إجابة صحيحة':<>الإجابة الصحيحة <MathText>{q.options[q.correct]}</MathText></>):<>للمراجعة الذاتية <MathText>{q.solution}</MathText></>} <MathText>{q.explanation}</MathText></p>}
      </fieldset>
    </Fragment>)}
    {checked&&!!total&&<p role="status">نتيجة الاختيارات والصح والخطأ فقط {score} / {total}</p>}
    <p>الإجابات الكتابية والعددية والرسوم والجداول وتصحيح العبارات للمراجعة الذاتية.</p>
    <button type="button" className="student-primary-button" disabled={!questions.every((q,i)=>complete(q,answers[i])&&(!q.correction||answers[i]!==1||answers['fix'+i]?.trim()))} onClick={check}>تحقق من الإجابات</button>
    {checked&&reset&&<button type="button" onClick={reset}>جرّب مجددًا</button>}
  </div>;
}
