import {PlanSheet} from '../../../platform/presentation/Notebook.jsx';
import ImportedPractice from '../../../../shared/exams/ImportedPractice.jsx';
import GamePlayer from '../../../../shared/games/GamePlayer.jsx';
import MediaGallery from '../../../../shared/media/MediaGallery.jsx';
import MathText from '../../../../shared/exams/MathText.jsx';

import { safeExternalUrl } from '../../../../shared/api/client.js';
import { useCheckpointState, useCheckpointStore } from '../../../../shared/activity/checkpoint.js';
import TrackedVideo from './TrackedVideo.jsx';
export default function PublishedItem({ attempt, worksheet=false, story, item, media, onVideoPlay, gallery }) {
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
    {item.questions?.length > 0 && <div>{!worksheet&&<p>تظهر نتيجة الاختيارات عند التحقق من الإجابات.</p>}<ImportedPractice seed={attempt?.id} rules={item.rules} worksheet={worksheet} questions={item.questions} answers={answers} checked={attempt?attempt.status==='completed':checked}
      change={(i,v)=>{setAnswers({...answers,[i]:v});setChecked(false);store?.write('workspace.ready',false);}}
      check={()=>{setChecked(true);store?.write('workspace.ready',true);}} /></div>}
  </article>;
}
