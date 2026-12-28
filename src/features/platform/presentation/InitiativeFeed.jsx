import {Link} from 'react-router-dom';
import MediaGallery from '../../../shared/media/MediaGallery.jsx';
import {CATEGORIES,PAGE_SIZE} from '../domain/navigation.js';
import './initiative-feed.css';

export default function InitiativeFeed({base,category,rows,total,offset,filters,update,entry}){
  const title=CATEGORIES.initiatives[category];
  const list=base+'/'+category;
  const query=new URLSearchParams({page:String(filters.page),q:filters.q||''}).toString();
  return <main className="initiative-page" dir="rtl">
    <div className="initiative-inner">
      <nav><Link to={base}>المبادرات وقصص النجاح</Link> / <Link to={list+'?'+query}>{title}</Link></nav>
      <header><h1>{entry?entry.title:title}</h1>
        {!entry&&<form key={filters.q} onSubmit={e=>{e.preventDefault();update({q:e.currentTarget.elements.keyword.value.trim()||null,page:1})}}>
          <input type="search" aria-label="البحث في القسم" name="keyword" defaultValue={filters.q||''} maxLength={100} placeholder="ابحث في المنشورات"/>
          <button>بحث</button>
          {filters.q&&<Link to={list}>مسح البحث</Link>}
        </form>}
      </header>
      {!entry&&!rows.length&&<p>{filters.q?'لا توجد نتائج لهذا البحث.':'لا توجد منشورات في هذا القسم بعد.'}</p>}
      <div className="initiative-grid" data-detail={!!entry}>
        {(entry?[entry]:rows).map(row=>{
          const media=(row.details?.media||[]).filter(m=>['image','video'].includes(m.kind));
          const path=list+'/'+encodeURIComponent(row.id)+'?'+query;
          return <article key={row.id}>
            {row.is_demo&&<small>محتوى تجريبي</small>}
            <MediaGallery items={entry?media:media.slice(0,1)}/>
            {!entry&&<h2><Link to={path}>{row.title}</Link></h2>}
            <p>{row.body||row.summary}</p>
            <Link to={entry?list+'?'+query:path}>{entry?'→ العودة للمنشورات':'قراءة المنشور كاملًا ←'}</Link>
          </article>;
        })}
      </div>
      {!entry&&<footer>
        {offset>0&&<button onClick={()=>update({page:filters.page-1})}>السابق</button>}
        {offset+PAGE_SIZE<total&&<button onClick={()=>update({page:filters.page+1})}>التالي</button>}
      </footer>}
    </div>
  </main>
}
