import {useCheckpointState} from '../activity/checkpoint.js';
import { API_BASE_URL } from '../api/client.js';
import './media.css';
import HtmlPlayer from './HtmlPlayer.jsx';
export default function MediaGallery({ story, items = [], VideoComponent = 'video' }) {
  const [page, setPage] = useCheckpointState('story.page',0);
  if (story && items.length > 1 && items.every(item => item.kind === 'image')) {
    const index = Math.min(page, items.length - 1);
    const item = items[index];
    return <div className="wm-media-gallery wm-pages">
      <figure>
        <img src={API_BASE_URL+'/api/media/'+encodeURIComponent(item.asset_id)} alt={item.alt?.trim() || item.caption?.trim() || ('صفحة القصة ' + (index + 1))}/>
        {item.caption && <figcaption>{item.caption}</figcaption>}
      </figure>
      <nav aria-label="صفحات القصة">
        <button type="button" disabled={!index} onClick={() => setPage(index-1)}>السابق</button>
        <span aria-live="polite">{(index+1).toLocaleString('ar-EG')} من {items.length.toLocaleString('ar-EG')}</span>
        <button type="button" disabled={index===items.length-1} onClick={() => setPage(index+1)}>التالي</button>
      </nav>
    </div>;
  }
  return <div className="wm-media-gallery">{items.map(item => <figure key={item.asset_id}>{item.kind==='html' ?
    <HtmlPlayer src={API_BASE_URL+'/api/media/'+encodeURIComponent(item.asset_id)} title={item.caption || 'محتوى الدرس التفاعلي'} />
    :item.kind==='document'?<a href={API_BASE_URL+'/api/media/'+encodeURIComponent(item.asset_id)} download>تحميل المستند ↓</a>:item.kind === 'video' ? <VideoComponent {...(VideoComponent !== 'video' ? { checkpointKey: item.asset_id } : {})} controls preload="metadata" src={`${API_BASE_URL}/api/media/${encodeURIComponent(item.asset_id)}`} aria-label={item.caption || 'فيديو المادة'} /> : <img loading="lazy" src={`${API_BASE_URL}/api/media/${encodeURIComponent(item.asset_id)}`} alt={item.alt?.trim() || item.caption?.trim() || ''} />}{item.caption && <figcaption>{item.caption}</figcaption>}</figure>)}</div>;
}
