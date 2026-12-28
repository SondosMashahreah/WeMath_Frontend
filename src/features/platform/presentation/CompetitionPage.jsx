import { Link, useParams, useSearchParams } from 'react-router-dom';
import { CATEGORIES, hiveItem } from '../domain/navigation.js';
import { contentPath } from '../../../shared/routing/paths.js';
import { usePageNavigation } from '../../../shared/routing/usePageNavigation.js';
import { usePlatformData } from '../application/usePlatformData.js';
import RouteFeedback from '../../../shared/presentation/RouteFeedback.jsx';
import HivePage from './HivePage.jsx';
import LoadDialog from './LoadDialog.jsx';
import EntryDetail from './EntryDetail.jsx';
import WorkshopCalendar from '../../../shared/calendar/WorkshopCalendar.jsx';

import './competition-guide.css';

const LOCAL = [
  hiveItem('local-inclusive-math-tools', 'مسابقة إنتاج وسائل الرياضيات التعليمية لذوي الإعاقة', {
    kind: 'competition-logo', logo: '/competitions/inclusive-math-tools.png', frontLines: [],
    backLines: ['مسابقة إنتاج وسائل', 'الرياضيات التعليمية', 'لذوي الإعاقة'],
  }),
  hiveItem('local-math-tools', 'مسابقة إنتاج وسائل الرياضيات التعليمية', {
    kind: 'competition-logo', logo: '/competitions/math-tools.png', frontLines: [],
    backLines: ['مسابقة إنتاج وسائل', 'الرياضيات التعليمية'],
  }),
  hiveItem('local-super-pi', 'سوبر باي فلسطين', {
    kind: 'competition-logo', logo: '/competitions/super-pi-palestine.png', frontLines: [],
    backLines: ['سوبر باي فلسطين'],
  }),
];

function CompetitionGuide({ competition, back }) {
  const file = '/competitions/2027/' + competition.id + '.pdf';
  return <main className="wm-local-guide" dir="rtl" lang="ar">
    <Link to={back}>→ العودة إلى المسابقة</Link>
    <header>
      <p>متحف الرياضيات · جامعة القدس</p>
      <h1>{competition.label}</h1>
      <h2>الدليل التنظيمي ٢٠٢٧</h2>
      <p>{competition.id === 'local-super-pi'
        ? 'المشاركة والاختبار، مواعيد التسجيل والتكريم، ومصدر التدريب.'
        : 'شروط المشاركة، محاور التحكيم، المواعيد ومادة الكتاب. ضوابط المعرض والتحكيم في الصفحة الأخيرة.'}</p>
      <nav aria-label="خيارات الدليل">
        <a href={file} download>تحميل دليل المسابقة (PDF)</a>
        <a href={file} target="_blank" rel="noopener noreferrer">فتح في تبويب جديد ↗</a>
        <a href="/competitions/2027/national-guide.pdf" target="_blank" rel="noopener noreferrer">الدليل الكامل والروزنامة الموحّدة ↗</a>
      </nav>
    </header>
    <iframe key={file} title={'دليل ٢٠٢٧ · ' + competition.label} src={file + '#view=FitH'} />
  </main>;
}

function CalendarEvent({ entryId, category, competitionKey, close }) {
  const result = usePlatformData(`/api/platform/entries/${encodeURIComponent(entryId)}`);
  if (!result.data) return <LoadDialog state={result} onClose={close} />;
  if (result.data.section !== 'competitions' || result.data.category !== category || (competitionKey && result.data.details?.competition_key !== competitionKey)) return <RouteFeedback back='/competitions/scientific' />;
  return <EntryDetail entry={result.data} onClose={close} />;
}

export default function CompetitionPage({ base = '/competitions', home = '/' }) {
  const { category, entryId } = useParams();
  const { go } = usePageNavigation();
  const [params, setParams] = useSearchParams();
  const screen = params.get('screen');
  const chosen = LOCAL.find(item => item.id === entryId);
  const eventId = params.get('event');

  if (category && !Object.hasOwn(CATEGORIES.competitions, category)) return <RouteFeedback back={base} />;
  if (!category) return <HivePage title="المسابقات" items={Object.entries(CATEGORIES.competitions).map(([id, name])=>hiveItem(id,name))}
    onSelect={id=>go(contentPath(base,id))} onBack={()=>go(home)}/>;
  const local=category==='scientific', branch=contentPath(base,category);
  if (local&&!entryId) return <HivePage title="محلية" items={LOCAL} onSelect={id=>go(contentPath(base,category,id))} onBack={()=>go(base)}/>;
  if (local&&!chosen || !local&&entryId) return <RouteFeedback back={branch}/>;
  const path=local?contentPath(base,category,chosen.id):branch;
  const title=chosen?.label||'المسابقات العالمية';
  if(local&&screen==='guide')return <CompetitionGuide competition={chosen} back={path}/>;
  if(screen!=='calendar'&&screen!=='archive')return <HivePage title={title}
    items={[hiveItem('calendar','التقويم'),hiveItem('archive','الأرشيف'),...(local?[hiveItem('guide','الدليل التنظيمي')]:[])]}
    onSelect={id=>go(path+'?screen='+id+(id==='archive'?'&view=past':''))} onBack={()=>go(local?branch:base)}/>;
  function event(id){
    const next=new URLSearchParams(params);
    if(id)next.set('event',id);else next.delete('event');
    setParams(next);
  }
  return <main className="wm-workshops-page wm-competitions-page" dir="rtl">
    <div className="wm-workshops-container">
      <nav className="wm-breadcrumb"><Link to={home}>الرئيسية</Link> / <Link to={base}>المسابقات</Link> /
        {local&&<><Link to={branch}>محلية</Link> / </>}<Link to={path}>{title}</Link>
      </nav>
      <WorkshopCalendar section="competitions" category={category} competitionKey={chosen?.id}
        title={title} onOpen={row=>event(row.id)}/>
      {eventId&&<CalendarEvent entryId={eventId} category={category} competitionKey={chosen?.id} close={()=>event(null)}/>}
    </div>
  </main>;
}
