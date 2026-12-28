import ResponseField from './ResponseField.jsx';
import MathText from './MathText.jsx';
import QuestionImage from './QuestionImage.jsx';
export default function QuestionPreview({ question: q, worksheet=false, answers = true }) {
  return <div className="exam-preview" dir="rtl"><p><MathText>{q.prompt || 'نص السؤال'}</MathText> {!worksheet&&<small>({q.points || 1} علامة)</small>}</p><QuestionImage question={q} />{q.options.length?<ol>{q.options.map((option, i) => <li key={i}><MathText>{option || '…'}</MathText>{answers && q.correct === i && <strong> ✓</strong>}</li>)}</ol>:<ResponseField q={q}/>}{q.correction&&<small>صحّحي العبارة إن كانت خاطئة.</small>}{answers&&q.solution&&<p><MathText>{q.solution}</MathText></p>}{answers && q.explanation && <p><MathText>{q.explanation}</MathText></p>}</div>;
}
