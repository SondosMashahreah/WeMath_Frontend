import { useState, useEffect } from 'react';
import { usePlatformData } from '../../application/usePlatformData.js';
import { teacherToken } from '../../infrastructure/client.js';
import { API_BASE_URL } from '../../../../shared/api/client.js';
import PublishedItem from '../../../student/presentation/activity/PublishedItem.jsx';

function TeacherMedia({asset}) {
  const [url,setUrl] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    let objectUrl;
    fetch(API_BASE_URL + '/api/platform/teachers/lesson-media/' + encodeURIComponent(asset.asset_id), {
      signal:controller.signal, headers:{Authorization:'Bearer '+teacherToken()}
    }).then(response => {
      if (!response.ok) throw new Error();
      return response.blob();
    }).then(blob => {
      if (controller.signal.aborted) return;
      objectUrl = URL.createObjectURL(blob);
      setUrl(objectUrl);
    }).catch(() => { if (!controller.signal.aborted) setUrl(null); });
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [asset.asset_id]);
  if (!url) return <p>{url === null ? 'تعذّر تحميل الملف' : 'تحميل الملف…'}</p>;
  return <figure>{asset.kind === 'video'
    ? <video controls src={url} aria-label={asset.caption || 'فيديو الدرس'}/>
    : <img src={url} alt={asset.alt || ''}/>}
    {asset.caption && <figcaption>{asset.caption}</figcaption>}
  </figure>;
}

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
    {group?.items.map(item => <PublishedItem key={item.content_id} item={item}
      media={['film','story_video'].includes(active)}
      gallery={<div className="wm-media-gallery">{item.media?.map(asset =>
        <TeacherMedia key={asset.asset_id} asset={asset}/>)}</div>}/>)}
  </section>;
}
