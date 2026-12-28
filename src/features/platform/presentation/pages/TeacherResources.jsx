import { useState } from 'react';
import { usePlatformData } from '../../application/usePlatformData.js';
import { teacherToken } from '../../infrastructure/client.js';
import PrivateMedia from '../../../../shared/media/PrivateMedia.jsx';
import PublishedItem from '../../../student/presentation/activity/PublishedItem.jsx';

export default function TeacherResources({lessonId}) {
  const {data,error,retry} = usePlatformData('/api/platform/teachers/lessons/'+encodeURIComponent(lessonId)+'/resources',true);
  const [active,setActive] = useState('worksheet');
  if (error) return <p role="alert">{error.message} <button onClick={retry}>إعادة المحاولة</button></p>;
  if (!data) return <p>تحميل موارد الدرس…</p>;
  const group = data.resources.find(row => row.id === active);
  return <section>
    <h2>موارد المعلّم</h2>
    <div className="platform-actions">{data.resources.map(row =>
      <button key={row.id} aria-pressed={active===row.id} onClick={()=>setActive(row.id)}
        style={active===row.id ? {outline:'2px solid currentColor',outlineOffset:2} : undefined}>
        {row.label} ({row.items.length})
      </button>)}</div>
    <h3>{group?.label}</h3>
    {!group?.items.length && <p>لا توجد مواد منشورة في هذا القسم بعد.</p>}
    {group?.items.map(item => <PublishedItem worksheet={active==='worksheet'} key={item.content_id} item={item}
      media={['film','story_video'].includes(active)}
      gallery={<div className="wm-media-gallery">{item.media?.map(asset =>
        <PrivateMedia endpoint="/api/platform/teachers/lesson-media/" token={teacherToken()} key={asset.asset_id} asset={asset}/>)}</div>}/>)}
  </section>;
}
