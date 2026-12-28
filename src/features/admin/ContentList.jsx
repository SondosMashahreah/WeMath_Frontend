import SectionManager from './SectionManager.jsx';
import { Feedback, ask } from '../../shared/feedback/ActionDialog.jsx';
import { SectionLinks } from './Dashboard.jsx';
const symbols = {parent_guide:'▤',parent_quiz:'✓',assistant:'✦',quiz:'▤', plan:'▣',class_activity:'✎',worksheet:'▧', film:'▷', activity:'✧', game:'◇', story_video:'▻', workshops:'◷', competitions:'♜', initiatives:'✦'};
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { cmsRequest, download } from './api.js';
import { templateColumns, parseCSV } from './csv.js';
import { useCmsData } from './useCmsData.js';
import { STATUS } from './constants.js';
import { Pager } from './Team.jsx';
export default function ContentList({me}){
  const [params]=useSearchParams();
  const section=params.get('area');
  return ['workshops','competitions','initiatives'].includes(section)
    ? <SectionManager me={me} section={section}/> : <Materials me={me}/>;
}
function Materials({ me }) {
  const [params, setParams] = useSearchParams(), [revision, setRevision] = useState(0), [error, setError] = useState(''), [importRows, setImportRows] = useState(null), [busy, setBusy] = useState(false), [notice, setNotice] = useState('');
  const workspace = params.get('workspace_id') || '', offset = Math.max(0, Number(params.get('offset')) || 0);
  const data = useCmsData(`/api/cms/content?${params.toString()}`, revision);
  const area=me.is_admin ? params.get('area') : '';
  const lessonArea=['teachers','students'].includes(area);
  const matches=key=>!area || (lessonArea ? me.team_modules?.[area]?.includes(key) : area==='parents'?key.startsWith('parent_'):area===key);
  const boards = me.workspaces.filter(w=>!area || w.team_type==='admin' || (lessonArea?w.team_type===area:w.modules.some(matches)));
  const selected = boards.find(w => String(w.id) === workspace) || (!workspace && boards.length===1 ? boards[0] : null);
  const main = boards.find(w => w.team_type === 'admin');
  const allowedModules = (area==='teachers'?me.team_modules.teachers:Object.keys(me.modules)).filter(key =>
    !['competition_guide','workshop_guide'].includes(key) && matches(key) && me.modules[key] && (selected ? selected.modules.includes(key) : boards.some(w => w.modules.includes(key))));
  const module = allowedModules.includes(params.get('module')) ? params.get('module') : '';
  function destination(key) {
    const candidates = boards.filter(w => w.active && w.modules.includes(key));
    const target = selected || main || (candidates.length === 1 && candidates[0]);
    if(['workshops','competitions','initiatives'].includes(key))
      return '?area='+key+'&workspace_id='+(target||candidates[0]).id;
    return target ? '/admin/content/new?workspace='+target.id+'&module='+key+(lessonArea?'&audience='+area:'') :
      '?workspace_id='+candidates[0].id+'&module='+key;
  }
  function filter(key, value) { const next = new URLSearchParams(params); value ? next.set(key, value) : next.delete(key); if (key !== 'offset') next.delete('offset'); if (key === 'workspace_id') next.delete('module'); setImportRows(null); setParams(next); }
  async function readImport(file) {
    setError(''); setImportRows(null); if (!file) return;
    if (file.size > 2 * 1024 * 1024) { setError('الحد الأقصى للملف 2 ميغابايت'); return; }
    try { setImportRows(parseCSV(await file.text())); } catch (e) { setError(e.message); }
  }
  async function importBatch() {
    if (!await ask('استيراد المواد المحددة كمسودات؟', 'استيراد')) return;
    setBusy(true); setError('');
    try { const result = await cmsRequest('/api/cms/import', { method: 'POST', body: { items: importRows.map(({ title, ...payload }) => ({ title, payload: lessonArea?{...payload,lesson_audience:area}:payload, module, workspace_id: selected.id })) } }); setNotice(`تم استيراد ${result.created} مادة كمسودات.`); setImportRows(null); setRevision(v => v + 1); }
    catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  return <>
    <div className="cms-heading"><div>{me.is_admin?<SectionLinks area={area}/>:<h1>محتوى المنصة</h1>}</div>
      {boards.length>1 && <label>عرض المحتوى
        <select value={workspace} onChange={e=>filter('workspace_id',e.target.value)}>
          <option value="">الكل</option>
          {boards.map(w=><option key={w.id} value={w.id}>{w.name}{w.active?'':' (متوقفة)'}</option>)}
        </select>
      </label>}
    </div>
    <div className="cms-module-grid cms-entry-cards">
      {allowedModules.map(key=><Link key={key} to={destination(key)}>
        <span className="cms-module-icon" aria-hidden="true">{symbols[key] || '▥'}</span>
        <strong>{key==='quiz'?(area==='teachers'?'اختبار':'إضافة اختبار'):me.modules[key].label}</strong>
      </Link>)}
    </div>
    {!allowedModules.length && <p className="cms-empty">لا توجد أقسام متاحة في هذه اللوحة حاليًا.</p>}
    <section className="cms-panel"><div className="cms-row"><h2>قائمة المواد</h2><button onClick={()=>filter('status',params.get('status')==='archived'?'':'archived')}>{params.get('status')==='archived'?'عودة للمواد':'سلة المحذوفات'}</button><span className="cms-muted">{data.data && `${data.data.total} مادة · ${data.data.counts?.draft||0} مسودة · ${data.data.counts?.review||0} للمراجعة · ${data.data.counts?.published||0} منشورة`}</span></div><div className="cms-filters"><input aria-label="البحث في المحتوى" placeholder="ابحثي بعنوان المادة…" value={params.get('q') || ''} onChange={e => filter('q', e.target.value)} /><select aria-label="القسم" value={module} onChange={e => filter('module', e.target.value)}><option value="">كل الأقسام</option>{allowedModules.map(key => <option key={key} value={key}>{me.modules[key]?.label}</option>)}</select><select aria-label="الحالة" value={params.get('status') || ''} onChange={e => filter('status', e.target.value)}><option value="">كل الحالات</option>{Object.entries(STATUS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></div>{data.loading && <p role="status">جاري تحميل المواد…</p>}{data.error && <p><Feedback message={data.error}/><button onClick={() => setRevision(v => v + 1)}>إعادة المحاولة</button></p>}<div className="cms-table-wrap"><table><thead><tr><th>المادة</th><th>القسم</th><th>الحالة</th><th>آخر تحديث</th><th>الإجراء</th></tr></thead><tbody>{data.data?.items.map(row => <tr key={row.id}><td><strong>{row.title}</strong><small>#{row.id} · نسخة {row.version}</small></td><td>{me.modules[row.module]?.label}</td><td><span className={`cms-badge ${row.status}`}>{STATUS[row.status]}</span></td><td>{new Date(row.updated_at).toLocaleDateString('ar')}</td><td><Link to={`/admin/content/${row.id}`}>فتح المادة ←</Link></td></tr>)}</tbody></table></div>{data.data && !data.data.total && <p className="cms-empty">لا توجد مواد تطابق الفلاتر. أضيفي أول مادة من النماذج أعلاه.</p>}<Pager offset={offset} total={data.data?.total || 0} setOffset={value => filter('offset', String(value))} /></section>
    <details className="cms-panel"><summary>إدخال دفعة كبيرة</summary><p>اختاري لوحة وقسمًا من الفلاتر، ثم نزّلي القالب واملئيه في Excel واحفظيه بصيغة CSV UTF-8. كل دفعة حتى 100 مادة، وتُحفظ كمسودات للمراجعة.</p><p className="cms-muted">القالب للحقول النصية والروابط والتواريخ. أضيفي أسئلة الامتحان والمرفقات المتعددة من نموذج المادة بعد الاستيراد. معرّف الدرس والتصنيف متاحان في دليل الربط.</p><div className="cms-actions"><button disabled={!selected || !module} onClick={() => download(`wemath-${module}-empty.csv`, '\uFEFF' + templateColumns(me.modules[module].resource).join(',') + '\r\n')}>تنزيل قالب CSV فارغ</button><button disabled={!selected || !module} onClick={async () => { try { const catalog = await cmsRequest('/api/curriculum/catalog', { token: null }); const rows = [['lesson_id', 'grade', 'book', 'unit', 'lesson'], ...catalog.books.flatMap(b => b.units.flatMap(u => u.lessons.map(l => [l.id, b.grade, b.title, u.title, l.title])))]; download('wemath-lesson-reference.csv', '\uFEFF' + rows.map(row => row.map(v => `"${String(v).replaceAll('"', '""')}"`).join(',')).join('\r\n')); } catch (e) { setError(e.message); } }}>دليل معرّفات الدروس</button><label className="cms-file">اختيار ملف CSV<input type="file" accept=".csv,text/csv" disabled={!selected || !module || busy} onChange={e => { readImport(e.target.files[0]); e.target.value = ''; }} /></label></div>{module && !me.modules[module]?.resource && <p>التصنيفات: {Object.entries(me.modules[module]?.categories || {}).map(([k, v]) => `${k} = ${v}`).join(' · ')}</p>}{error && <Feedback message={error} clear={setError} tone="error"/>}{notice && <Feedback message={notice} clear={setNotice} tone="success"/>}{importRows && <div className="cms-import-preview"><h3>معاينة {importRows.length} مادة قبل الحفظ</h3><ul>{importRows.slice(0, 8).map((row, i) => <li key={i}>{row.title}</li>)}</ul><button className="cms-primary" disabled={busy} onClick={importBatch}>{busy ? 'جاري الاستيراد…' : 'تأكيد استيراد الدفعة كمسودات'}</button><button disabled={busy} onClick={() => setImportRows(null)}>إلغاء</button></div>}</details>
  </>;
}
