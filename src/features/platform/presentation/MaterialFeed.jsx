import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useRemote } from '../../../shared/api/useRemote.js';
import { getToken } from '../../../shared/api/client.js';
import { childPath } from '../../../shared/routing/paths.js';
import PrivateMedia from '../../../shared/media/PrivateMedia.jsx';
import PublishedItem from '../../student/presentation/activity/PublishedItem.jsx';
import { FamilyCard, FamilyFilters, useShelf } from '../../parent/presentation/FamilyShelf.jsx';
import './material-feed.css';

export default function MaterialFeed({family=false}) {
  return family ? <ParentFeed/> : <Feed/>;
}

function ParentFeed() {
  const shelf = useShelf();
  return <Feed shelf={shelf}/>;
}

function Feed({shelf}){
  const [page,setPage]=useState(0);
  const offset=shelf?.offset ?? page;
  const move=value=>shelf?shelf.change({offset:value}):setPage(value);
  const {data,error,reload}=useRemote(shelf?'/api/cms/family-materials?'+shelf.query:'/api/cms/assistant-materials?offset='+page);
  const back = shelf?.child ? childPath(shelf.child.id) : shelf ? '/parent' : '/assistant';
  return <main dir="rtl" className="wm-feed">
    <div>
      <Link to={back}>→ العودة إلى {shelf?'لوحة الأهل':'Algo'}</Link>
      <h1>{shelf?'محتوى الأهل':'دليل المساعد الذكي'}</h1>
      {shelf && data && <FamilyFilters data={data} shelf={shelf}/>}
      {error?<p role="alert">تعذّر تحميل المواد <button onClick={reload}>إعادة المحاولة</button>
        {shelf && <Link to="/parent/materials">كل المواد</Link>}</p>:
        !data?<p>تحميل…</p>:!data.items.length?<p>لا توجد مواد منشورة تطابق الاختيار حاليًا.</p>:null}
      {data?.items.map(item=>shelf?
        <FamilyCard key={item.content_id} data={data} item={item}>
          <PublishedItem item={item} gallery={<div className="wm-media-gallery">{item.media.map(asset=>
            <PrivateMedia key={asset.asset_id} asset={asset} endpoint="/api/parents/material-media/" token={getToken()}/>)}</div>}/>
        </FamilyCard>:
        <details key={item.content_id}><summary>{item.title}</summary><p>{item.summary}</p><PublishedItem item={item}/></details>)}
      {offset>0&&<button onClick={()=>move(Math.max(0,offset-10))}>السابق</button>}
      {offset+10<data?.total&&<button onClick={()=>move(offset+10)}>التالي</button>}
    </div>
  </main>;
}
