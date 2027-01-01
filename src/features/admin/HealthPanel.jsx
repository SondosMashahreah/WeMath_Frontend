import {useState} from 'react';
import {FiActivity, FiRefreshCw} from 'react-icons/fi';
import {useCmsData} from './useCmsData.js';
import './health.css';

const reasons = {server:'تكرار أخطاء الخادم',latency:'بطء الاستجابة',database:'بطء قاعدة البيانات',
  jobs:'فشل مهمة مجدولة',memory:'ارتفاع استهلاك الذاكرة',cpu:'ارتفاع استهلاك المعالج'};
const metrics = [
  ['requests','الطلبات'],['errors','أخطاء الخادم'],['slow','طلبات تجاوزت ثانيتين'],
  ['p95_ms','زمن استجابة ٩٥٪ من الطلبات','مللي ثانية'],
  ['queries','استعلامات قاعدة البيانات'],['sql_p95_ms','زمن تنفيذ ٩٥٪ من الاستعلامات','مللي ثانية'],
  ['sql_errors','أخطاء الاستعلامات'],['connections','اتصالات مستخدمة الآن'],
  ['browser_errors','بلاغات المتصفحات'],['job_errors','أخطاء المهام'],
  ['rss_mb','ذاكرة التطبيق','MB'],['cpu_pct','المعالج لكل نواة','٪']
];
export default function HealthPanel(){
  const [revision,refresh]=useState(0);
  const {loading,data,error}=useCmsData('/api/cms/observability',revision);
  return <section className="cms-panel wm-health" aria-label="صحة المنصة">
    <div className="wm-health-head">
      <h2><FiActivity aria-hidden="true"/> صحة المنصة</h2>
      <button type="button" disabled={loading} onClick={()=>refresh(v=>v+1)}>
        <FiRefreshCw aria-hidden="true"/> تحديث المؤشرات
      </button>
    </div>
    {loading && <p role="status">جارٍ فحص المؤشرات…</p>}
    {error && <p role="alert">تعذّر تحميل المؤشرات. {error}</p>}
    {data && <>
      <p role="status" className="wm-health-state" data-alert={!!data.alerts.length}>
        {data.alerts.length ? data.alerts.map(key=>reasons[key]||key).join(' · ') : 'لا توجد تنبيهات في العيّنة الحالية'}
      </p>
      <small>آخر ١٥ دقيقة من عملية الخادم الحالية، بحد أقصى ٥٠٠٠ طلب و٥٠٠٠ استعلام. مضى على التشغيل {Math.floor(data.uptime_s/60)} دقيقة.</small>
      <dl>{metrics.map(([key,label,unit])=><div key={key}>
        <dt>{label}</dt><dd>{data[key] == null ? '—' : <>{data[key]} <small>{unit}</small></>}</dd>
      </div>)}</dl>
      <small>الشرطة تعني أن القياس غير متاح. بلاغات المتصفحات تقديرية. الأوقات تقيس الاستجابة حتى بدء إرسال البيانات.</small>
      {data.recent.length>0 && <details>
        <summary>آخر أخطاء الخادم وأرقام التتبّع</summary>
        {data.recent.map(row=><p key={row.request_id}>قبل {row.age_s} ثانية · {row.status} <bdi dir="ltr">{row.route}</bdi>
          <code dir="ltr">{row.request_id}</code></p>)}
      </details>}
    </>}
  </section>;
}
