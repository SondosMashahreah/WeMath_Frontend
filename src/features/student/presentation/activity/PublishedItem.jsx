import {PlanSheet} from '../../../platform/presentation/Notebook.jsx';
import ImportedPractice from '../../../../shared/exams/ImportedPractice.jsx';
import GamePlayer from '../../../../shared/games/GamePlayer.jsx';
import MediaGallery from '../../../../shared/media/MediaGallery.jsx';
import MathText from '../../../../shared/exams/MathText.jsx';
import QuestionImage from '../../../../shared/exams/QuestionImage.jsx';
import { safeExternalUrl } from '../../../../shared/api/client.js';
import { useCheckpointState, useCheckpointStore } from '../../../../shared/activity/checkpoint.js';
import TrackedVideo from './TrackedVideo.jsx';
export default function PublishedItem({ worksheet=false, story, item, media, onVideoPlay, gallery }) {
  const [answers, setAnswers] = useCheckpointState('answers',{}), [checked, setChecked] = useCheckpointState('checked',false);
  const store = useCheckpointStore();
  const url = safeExternalUrl(item.url);
  return <article className="cms-published-resource"><h3>{item.title}</h3><p style={{ whiteSpace: 'pre-wrap' }}><MathText>{item.text || ''}</MathText></p>
    {item.preparation&&<PlanSheet value={item.preparation}/> }
    {url && <a href={url} target="_blank" rel="noopener noreferrer">فتح المورد ↗</a>}
    {media && url && <TrackedVideo checkpointKey="source" src={url} onPlay={onVideoPlay} />}
    {(item.attachments || []).map((link, i) => safeExternalUrl(link) && <p key={i}><a href={safeExternalUrl(link)} target="_blank" rel="noopener noreferrer">المرفق {i + 1} ↗</a></p>)}
    {gallery ?? <MediaGallery story={story} items={item.media || []} VideoComponent={TrackedVideo} />}
    {item.game && <GamePlayer game={item.game} title={item.title} />}
    {item.questions?.length > 0 && <div>{!worksheet&&<p>تدريب ذاتي — النتيجة هنا لا تُسجل كعلامة رسمية.</p>}{worksheet||item.questions.some(q=>q.section||q.correction||!q.options.length)?<ImportedPractice worksheet={worksheet} questions={item.questions} answers={answers} checked={checked}
      change={(i,v)=>{setAnswers({...answers,[i]:v});setChecked(false);store?.write('workspace.ready',false);}}
      check={()=>{setChecked(true);store?.write('workspace.ready',true);}}/>:<>{item.questions.map((q, i) => <fieldset key={i}><legend>{i + 1}. <MathText>{q.prompt}</MathText> <small>({q.points || 1} علامة)</small></legend><QuestionImage question={q} />{q.options.map((option, j) => <label key={j} style={{ display: 'block' }}><input type="radio" name={`cms-${item.content_id}-${i}`} checked={answers[i] === j} onChange={() => { setAnswers({ ...answers, [i]: j }); setChecked(false); store?.write('workspace.ready',false); }} /> <MathText>{option}</MathText></label>)}{checked && <p role="status">{answers[i] === q.correct ? 'إجابة صحيحة' : <>الإجابة الصحيحة: <MathText>{q.options[q.correct]}</MathText></>} <MathText>{q.explanation}</MathText></p>}</fieldset>)}<span>{checked && <p role="status">العلامة: {item.questions.reduce((sum, q, i) => sum + (answers[i] === q.correct ? q.points || 1 : 0), 0)} / {item.questions.reduce((sum, q) => sum + (q.points || 1), 0)}</p>}</span><button className="student-primary-button" disabled={Object.keys(answers).length !== item.questions.length} onClick={() => {setChecked(true);store?.write('workspace.ready',true);}}>تحقق من الإجابات</button></>}</div>}
  </article>;
}
