import PanelState from '../../../shared/ux/PanelState.jsx';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useRemote } from '../../../shared/api/useRemote.js';
import PublishedItem from '../../student/presentation/activity/PublishedItem.jsx';
import './material-feed.css';

export default function MaterialFeed(){
  const [offset,move]=useState(0);
  const {data,error,reload}=useRemote('/api/cms/assistant-materials?offset='+offset);
  return <main dir="rtl" className="wm-feed">
    <div>
      <Link to="/assistant">→ العودة إلى Algo</Link>
      <h1>دليل المساعد الذكي</h1>
      {error?<p role="alert">تعذّر تحميل المواد <button onClick={reload}>إعادة المحاولة</button></p>:
        !data?<PanelState title="تحميل…"/>:!data.items.length?<PanelState kind="empty" title="لم يُنشر دليل المساعد بعد">ستظهر التعليمات هنا عند نشرها.</PanelState>:null}
      {data?.items.map(item=>
        <details key={item.content_id}><summary>{item.title}</summary><PublishedItem item={{...item,text:item.text||item.summary}}/></details>)}
      {offset>0&&<button onClick={()=>move(Math.max(0,offset-10))}>السابق</button>}
      {offset+10<data?.total&&<button onClick={()=>move(offset+10)}>التالي</button>}
    </div>
  </main>;
}
