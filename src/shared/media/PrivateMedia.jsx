import { useState,useEffect } from 'react';
import { API_BASE_URL } from '../api/client.js';
import HtmlPlayer from './HtmlPlayer.jsx';
export default function PrivateMedia({asset,endpoint,token}) {
  if (asset.kind === 'html') return <HtmlPlayer src={API_BASE_URL + endpoint + encodeURIComponent(asset.asset_id)}
    token={token} title={asset.caption || 'محتوى الدرس التفاعلي'} />;
  return <PrivateFile asset={asset} endpoint={endpoint} token={token} />;
}
function PrivateFile({asset,endpoint,token}) {
  const [url,setUrl] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    let objectUrl;
    fetch(API_BASE_URL + endpoint + encodeURIComponent(asset.asset_id), {
      signal:controller.signal, headers:{Authorization:'Bearer '+token}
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
  }, [asset.asset_id,endpoint,token]);
  if (!url) return <p>{url === null ? 'تعذّر تحميل الملف' : 'تحميل الملف…'}</p>;
  if(asset.kind==='audio')return <figure><audio controls preload="metadata" src={url} aria-label={asset.caption || 'تسجيل صوتي'}/>{asset.caption && <figcaption>{asset.caption}</figcaption>}</figure>;
  if(asset.kind==='document')return <p><a href={url} download={'document.'+(asset.extension||'pdf')}>{asset.caption || 'تحميل المستند'} ↓</a></p>;
  return <figure>{asset.kind === 'video'
    ? <video controls src={url} aria-label={asset.caption || 'فيديو الدرس'}/>
    : <img src={url} alt={asset.alt || ''}/>}
    {asset.caption && <figcaption>{asset.caption}</figcaption>}
  </figure>;
}
