import {createPortal} from 'react-dom';
import QuestionPreview from '../../../shared/exams/QuestionPreview.jsx';
import MathText from '../../../shared/exams/MathText.jsx';
import {easternDigits as n} from '../../../shared/i18n/easternDigits.js';

export default function PrintSheet({form,answers}){
 return createPortal(<article dir="rtl" className="mt-paper" data-math-digits="">
 <header>WE MATH · {answers?'مفتاح الإجابة':'نسخة الطالب'}</header><h1>{n(form.title)}</h1>
 <p>الاسم  …………………………　الصف  ……………　التاريخ  ……………</p>
 <MathText>{n(form.payload.body)}</MathText>
 {form.payload.questions.map((q,i,qs)=><section key={i}>
 {q.section&&q.section!==qs[i-1]?.section&&<h3><MathText>{n(q.section)}</MathText></h3>}
 <b>السؤال {n(i+1)}</b><QuestionPreview question={{...q,prompt:n(q.prompt),options:q.options.map(n),solution:n(q.solution),explanation:n(q.explanation),points:n(q.points??1),grid:q.grid?.map(row=>row.map(n))}} worksheet={form.module==='worksheet'} answers={answers}/>
 </section>)}</article>,document.body)
}
