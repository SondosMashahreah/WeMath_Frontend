import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useRemote } from '../../../shared/api/useRemote.js';
import { getToken } from '../../../shared/api/client.js';
import PrivateMedia from '../../../shared/media/PrivateMedia.jsx';
import PublishedItem from '../../student/presentation/activity/PublishedItem.jsx';
import './material-feed.css';

export default function MaterialFeed({family=false}){
  const [offset,setOffset]=useState(0);
  const {data,error,reload}=useRemote('/api/cms/'+(family?'family':'assistant')+'-materials?offset='+offset);
  return <main dir="rtl" className="wm-feed">
    <div>
      <Link to={family?'/parent':'/assistant'}>→ العودة إلى {family?'لوحة الأهل':'Algo'}</Link>
      <h1>{family?'أدلة واختبارات الأهل':'دليل المساعد الذكي'}</h1>
      {error?<p role="alert">تعذّر تحميل المواد <button onClick={reload}>إعادة المحاولة</button></p>:
        !data?<p>تحميل…</p>:!data.items.length?<p>لا توجد مواد منشورة حاليًا.</p>:null}
      {data?.items.map(item=><details key={item.content_id}>
        <summary>{item.module==='parent_quiz'?'اختبار · ':''}{item.title}</summary>
        <p>{item.summary}</p>
        <PublishedItem item={item} gallery={family?<div className="wm-media-gallery">{item.media.map(asset=>
          <PrivateMedia key={asset.asset_id} asset={asset} endpoint="/api/parents/material-media/" token={getToken()}/>)}</div>:undefined}/>
      </details>)}
      {offset>0&&<button onClick={()=>setOffset(offset-10)}>السابق</button>}
      {offset+10<data?.total&&<button onClick={()=>setOffset(offset+10)}>التالي</button>}
    </div>
  </main>;
}
