import {useState} from 'react';
import {usePapers,submitMark} from './materialsApi.js';
import QuestionPreview from '../../../shared/exams/QuestionPreview.jsx';
import MathText from '../../../shared/exams/MathText.jsx';

export default function AssessmentReview({id}){
 const [rev,set]=useState(0),[error,fail]=useState('');
 const {data,error:problem}=usePapers(id,rev);
 if(!data)return <p>{problem||'تحميل النتائج…'}</p>;
 const {questions,wrong,pending,count}=data;
 async function grade(e,a){
   e.preventDefault();
   const points=Number(e.currentTarget.elements.points.value);
   try{
     await submitMark(id,a,points);
     fail('');set(v=>v+1);
   }catch(err){fail(err.message)}
 }
 return <section><h3>الأخطاء في النسخة المنشورة · {count} محاولات مكتملة</h3>
 {count>0&&wrong.map((value,i)=>({value,i})).sort((a,b)=>b.value-a.value).map(({value,i})=>{
   const graded=count-pending.filter(a=>a.index===i).length;
   return <p key={i}><MathText>{questions[i].prompt}</MathText> · {graded?value+' من '+graded+' دون العلامة الكاملة':'بانتظار التصحيح'}</p>
 })}
 <h3>إجابات بانتظار التصحيح · {pending.length}</h3>{error&&<p role="alert">{error}</p>}
 {pending.map(a=><form key={a.id+'-'+a.index} onSubmit={e=>grade(e,a)}>
   <b>{a.name} · السؤال {a.index+1}</b>
   <QuestionPreview question={questions[a.index]}/>
   <p>إجابة الطالب</p>
   {typeof a.answer==='object'&&a.answer!==null?Array.isArray(a.answer)?a.answer.join('، '):Object.entries(a.answer).map(([key,v])=><p key={key}>خلية {key.split('-').map(i=>Number(i)+1).join(' / ')} · {String(v)}</p>):<MathText>{String(a.answer??'بلا إجابة')}</MathText>}
   <label>العلامة من {questions[a.index].points}<input type="number" name="points" min="0" max={questions[a.index].points} required/></label>
   <button>اعتماد العلامة</button></form>)}</section>
}
