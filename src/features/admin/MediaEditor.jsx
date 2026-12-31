import { optimizedPhoto } from './optimizedPhoto.js';
import { Feedback, ask, notify } from '../../shared/feedback/ActionDialog.jsx';
import { useEffect, useRef, useState } from 'react';
import { API_BASE_URL } from '../../shared/api/client.js';
import { uploadVideo, videoUsage, cancelVideo } from './videoUpload.js';
import { getAdminToken } from './api.js';
import HtmlPlayer from '../../shared/media/HtmlPlayer.jsx';
const isHtml = file => /\.html?$/i.test(file.name);
const documents=['application/pdf',...['wordprocessingml.document','spreadsheetml.sheet','presentationml.presentation'].map(t=>'application/vnd.openxmlformats-officedocument.'+t)];
export function Preview({ item }) {
  if (item.kind === 'html') return <HtmlPlayer preview token={getAdminToken()}
    src={API_BASE_URL+'/api/cms/media/'+encodeURIComponent(item.asset_id)} title="معاينة المحتوى التفاعلي" />;
  return <FilePreview item={item} />;
}
function FilePreview({ item }) {
  const [result, setResult] = useState(null);
  useEffect(() => {
    const abort = new AbortController(); let url;
    fetch(`${API_BASE_URL}/api/cms/media/${encodeURIComponent(item.asset_id)}`, { signal: abort.signal, headers: { 'X-WeMath-Preview':'url', Authorization: `Bearer ${getAdminToken()}` } }).then(async response => {
      if (!response.ok) throw new Error('تعذر تحميل المعاينة');
      if (response.headers.get('content-type')?.includes('application/json')) {
        const data=await response.json();
        if (!abort.signal.aborted) setResult({ id:item.asset_id, url:data.url });
        return;
      }
      const blob = await response.blob(); if (abort.signal.aborted) return;
      url = URL.createObjectURL(blob); setResult({ id: item.asset_id, url });
    }).catch(e => { if (!abort.signal.aborted) setResult({ id: item.asset_id, error: e.message }); });
    return () => { abort.abort(); if (url) URL.revokeObjectURL(url); };
  }, [item.asset_id]);
  if (result?.id !== item.asset_id) return <p>تحميل المعاينة…</p>;
  if (result.error) return <p role="alert">{result.error}</p>;
  if(item.kind==='audio') return <audio controls preload="metadata" src={result.url} aria-label="معاينة التسجيل"/>;
  if(item.kind==='document')return <a download={'document.'+(item.extension||'pdf')} href={result.url}>تنزيل المستند</a>;
  return item.kind === 'video' ? <video src={result.url} controls preload="metadata" /> : <img decoding="async" src={result.url} alt={item.alt || 'معاينة الصورة'} />;
}
export default function MediaEditor({ value = [], onChange, workspaceId, module, teacherLibrary, onBusy }) {
  const [busy, setBusy] = useState(false), [dragging, setDragging] = useState(false), [progress, setProgress] = useState(0), [error, setError] = useState(''), [localPreview, setLocalPreview] = useState(null);
  const [usage,setUsage]=useState(null), [detail,setDetail]=useState(''), [version,refresh]=useState(0);
  const [webPhoto, setWebPhoto] = useState(false);
  const [removing,setRemoving]=useState(false);
  const guide=['competition_guide','workshop_guide'].includes(module);
  const photoOnly = ['workshops','competitions','assistant'].includes(module);
  const htmlOnly = ['game','parent_games'].includes(module);
  const videoOnly = ['film','parent_video'].includes(module);
  const [finishing,setFinishing]=useState(false);
  useEffect(()=>{
    if(teacherLibrary||guide||photoOnly||htmlOnly||module==='plan'||!workspaceId||busy)return;
    const abort=new AbortController();
    videoUsage(workspaceId,module,abort.signal).then(data=>{
      if(!abort.signal.aborted)setUsage(data);
    }).catch(()=>{if(!abort.signal.aborted)setUsage(null);});
    return ()=>abort.abort();
  },[workspaceId,module,busy,version,teacherLibrary,htmlOnly,photoOnly,guide]);
  async function removePending(id){
    if (!await ask('سيُحذف الرفع المعلّق ولن تتمكّني من استكماله.', 'إلغاء الرفع')) return;
    setRemoving(true);
    try{await cancelVideo(id);notify('تم إلغاء الرفع المعلّق.','info');setError('');refresh(v=>v+1);}
    catch(e){setError(e.message);}
    finally{setRemoving(false);}
  }
  const uploading = useRef(false), active = useRef(null), mounted = useRef(true), input = useRef(null);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; active.current?.abort(); }; }, []);
  useEffect(() => () => { if (localPreview?.url) URL.revokeObjectURL(localPreview.url); }, [localPreview]);
  const library = teacherLibrary;
  const allowHtml = ['game','activity','story_video','parent_games'].includes(module);
  const images = ['image/jpeg','image/png','image/webp'];
  const videos = ['video/mp4','video/webm'];
  const types = guide?[...documents,...images]:photoOnly ? images : module==='t_slides' ? [documents[3]] : library || module==='plan' ? [...documents,...images]
    : videoOnly ? videos : htmlOnly ? [] : [...images,...videos];
  function upload(file) {
    setDetail('');setFinishing(false);
    if(!library && !isHtml(file) && file.type.startsWith('video/') && usage?.enabled!==false){
      const controller=new AbortController();
      active.current=controller;
      return uploadVideo(file,workspaceId,module,controller,(n,label)=>{
        if(mounted.current){setProgress(n);setDetail(label);setFinishing(Boolean(controller.finishing));}
      });
    }
    if(!library && !isHtml(file) && file.type.startsWith('video/') && file.size>64*1024*1024)
      throw new Error('فعّلي إعدادات R2 في الباك لرفع فيديو أكبر من 64 ميغابايت.');

    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest(); active.current = xhr;
      xhr.open('POST', `${API_BASE_URL}/api/cms/media?${new URLSearchParams({ workspace_id: workspaceId, module, filename: file.name })}`);
      xhr.setRequestHeader('Authorization', `Bearer ${getAdminToken()}`); xhr.setRequestHeader('Content-Type', isHtml(file) ? 'application/octet-stream' : file.type);
      xhr.upload.onprogress = e => { if (e.lengthComputable && mounted.current) setProgress(Math.round(e.loaded / e.total * 100)); };
      xhr.onload = () => { let body; try { body = JSON.parse(xhr.responseText); } catch { reject(new Error('تعذر قراءة نتيجة الرفع')); return; } if (xhr.status >= 200 && xhr.status < 300) resolve(body); else reject(new Error(typeof body.detail === 'string' ? body.detail : 'تعذر الرفع؛ تحقق من الجلسة والملف')); };
      xhr.timeout = 300000;
      xhr.ontimeout = () => reject(new Error("انتهت مهلة الرفع. راجعي المرفقات قبل المحاولة مجددًا."));
      xhr.onerror = () => reject(new Error('انقطع الاتصال أثناء الرفع. حاول مجددًا.'));
      xhr.onabort = () => reject(new Error('تم إلغاء الرفع.'));
      xhr.send(file);
    });
  }
  const [retryFiles,setRetryFiles]=useState([]);
  async function select(files) {
    if (uploading.current || removing || !files.length) return;
    setError(''); setDragging(false);
    if (value.length + files.length > 20) { setError('الحد الأقصى 20 ملفًا في المادة'); return; }
    if (files.some(file => isHtml(file) && (!allowHtml || !file.size || file.size > 10 * 1024 * 1024))) {
      setError(allowHtml ? 'اختاري ملف HTML غير فارغ بحجم لا يتجاوز 10 ميغابايت.' : 'هذا القسم لا يدعم HTML.');
      return;
    }
    if (files.filter(file => !isHtml(file)).some(file => !types.includes(file.type) || file.size > (file.type.startsWith('video/') ? 2_000_000_000 : (library && file.type==='application/pdf' ? 64 : documents.includes(file.type)?25:8)*1024*1024) || file.size === 0)) { setError(library ? 'تحققي من نوع الملف وحجمه حسب الحدود الموضحة في قسم الرفع.' : 'اختر النوع المدعوم: المستند حتى 25 ميغابايت والصورة حتى 8 ميغابايت والفيديو MP4 أو WebM حتى 2 GB، دون ملفات فارغة.'); return; }
    const pending = files.find(file => file.type.startsWith('video/') &&
      usage?.pending?.some(row => row.filename === file.name));
    if (pending && !await ask('يوجد رفع معلّق باسم «' + pending.name + '». عند تطابق الملف سيُستكمل الرفع من آخر جزء محفوظ.', 'متابعة الرفع')) return;
    if (!mounted.current || uploading.current) return;
    setRetryFiles([]);
    uploading.current = true; setBusy(true); onBusy(true); const added = [];
    try {
      for (const original of files) {
        const file = webPhoto && original.type === 'image/jpeg'
          ? await optimizedPhoto(original) : original;
        if (!mounted.current) return;
        setProgress(0); setLocalPreview(isHtml(file) ? {kind:'html', name:file.name} : { url: URL.createObjectURL(file), kind: documents.includes(file.type)?'document':file.type.startsWith('video/') ? 'video' : 'image', name: file.name });
        const saved = await upload(file);
        added.push({ asset_id: saved.asset_id, kind: saved.kind, ...(saved.kind==='document'?{extension:saved.extension}:{}), alt: '', caption: saved.kind==='document'?file.name:'' });
        if (!mounted.current) return;
      }
      notify('اكتمل الرفع. احفظي المسودة لتثبيت المرفقات.');
    } catch (e) { if (mounted.current) {
      if (/^(تم إلغاء الرفع|توقف الرفع)/.test(e.message)) notify(e.message, 'info');
      else { setRetryFiles(files.slice(added.length)); setError(e.message); }
    } }
    finally { active.current=null; uploading.current = false; if (mounted.current) { if (added.length) onChange([...value, ...added]); setBusy(false); onBusy(false); setLocalPreview(null); } }
  }
  async function stopUpload(cancel) {
    const current = active.current;
    if (!current || current.finishing) return;
    const label = cancel ? 'إلغاء الرفع' : 'إيقاف مؤقت';
    const question = cancel ? 'هل تريدين إلغاء رفع الملف الحالي؟' : 'يمكنك استكمال الرفع باختيار الملف نفسه لاحقًا.';
    if (!await ask(question,label) || current !== active.current || current.finishing) return;
    current.cancelled = cancel;
    current.abort();
  }
  const edit = (index, fields) => onChange(value.map((item, i) => i === index ? { ...item, ...fields } : item));
  function move(index, by) { const items = [...value]; [items[index], items[index + by]] = [items[index + by], items[index]]; onChange(items); }
  return <fieldset><legend>{guide?'مستندات وصور':module==='assistant'?'صور التعليمات':photoOnly?'صورة الحدث':module==='initiatives'?'صورة أو فيديو':['film','parent_video'].includes(module) ? 'رفع الفيديو ومعاينته' : teacherLibrary ? 'ملفات المعلّم' : module==='story_video'?'صور القصة أو فيديو':'محتوى تفاعلي'}</legend><p>احفظي المسودة بعد الرفع. يبقى الملف خاصًا بلوحتك حتى النشر.</p>
    {allowHtml && <section className="cms-media-item">
      <label>رفع ملف HTML تفاعلي
        <input type="file" accept=".html,.htm" disabled={busy || removing} onChange={e => {
          const file = e.target.files[0];
          e.target.value = '';
          if (!file) return;
          if (isHtml(file)) select([file]);
          else setError('اختاري ملفًا بامتداد .html أو .htm');
        }}/>
      </label>
      <small>ملف موثوق واحد لكل تجربة حتى 10 ميغابايت بترميز UTF-8. ضمّني الصور والتنسيقات والبرمجة داخله، فالروابط الخارجية لن تُحمّل.</small>
    </section>}
    {types.includes('video/mp4')&&usage?.enabled&&!busy&&<section className="cms-media-item">
      <strong>مساحة فيديوهات المنصة · R2</strong>
      <progress max={usage.limit} value={usage.used+usage.reserved} aria-label="المساحة المستخدمة والمحجوزة"/>
      <p>المستخدم {(usage.used/1e9).toFixed(3)} GB · المحجوز {(usage.reserved/1e9).toFixed(3)} GB · المتبقي {(usage.free/1e9).toFixed(3)} GB</p>
      {usage.pending.length>0&&<><p>لاستكمال الرفع اختاري الملف نفسه من جهازك.</p>
        {usage.pending.map(row=><div key={row.id} className="cms-actions">
          <bdi>{row.filename}</bdi>
          <button type="button" disabled={removing} onClick={()=>removePending(row.id)}>إلغاء الرفع المعلّق</button>
        </div>)}</>}
    </section>}
    {types.includes('image/jpeg') && <label className="cms-inline-check">
      <input type="checkbox" checked={webPhoto} disabled={busy} onChange={e=>setWebPhoto(e.target.checked)}/>
      تخفيف صور JPEG الجديدة إلى WebP إذا صغر الحجم (حتى ٢٥٦٠ بكسل، قد تتأثر الجودة)
    </label>}
    {!htmlOnly && <div className={`cms-media-drop ${dragging ? 'dragging' : ''}`} onDragOver={e => { e.preventDefault(); if (!busy) setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={e => { e.preventDefault(); select(Array.from(e.dataTransfer.files)); }}>
      <strong>{guide?'اسحبي الملفات هنا أو اختاريها من جهازك':photoOnly?'اسحبي الصورة هنا أو اختاريها من جهازك':videoOnly ? 'اسحبي الفيديو هنا أو اختاريه من جهازك' : module==='t_slides' ? 'اختاري عرض PowerPoint' :
        library || module==='plan' ? 'اختاري ملف المادة' : 'اسحبي صورة أو فيديو هنا أو اختاري من جهازك'}</strong>
      <small>{guide?'PDF · DOCX · XLSX · PPTX حتى 25 MB | JPG · PNG · WebP حتى 8 MB':photoOnly?'JPG · PNG · WebP حتى 8 MB':module==='t_slides' ? 'PPTX · 25 MB' : library || module==='plan' ? 'PDF · DOCX · XLSX · PPTX · JPG · PNG · WebP' :
        (videoOnly ? '' : 'JPG · PNG · WebP حتى 8 MB · ') + 'MP4 · WebM ' + (usage?.enabled===false?'64 MB':'2 GB')}</small>
      <input ref={input} type="file" multiple accept={types.join(',')} disabled={busy} aria-label="اختيار من الجهاز"
        onChange={e => { select(Array.from(e.target.files)); e.target.value = ''; }} />
    </div>}
    {!busy && retryFiles.length>0 && <div className="cms-actions">
      <button type="button" disabled={removing} onClick={()=>select(retryFiles)}>إعادة محاولة رفع الملفات المتبقية ({retryFiles.length})</button>
      <button type="button" onClick={()=>setRetryFiles([])}>تجاهل الملفات المتبقية</button>
    </div>}
    {busy && <><progress max={100} value={progress} aria-label="تقدم الرفع" /><span role="status">جاري رفع {localPreview?.name} — {progress}% {detail}</span>
      {localPreview?.kind==='video'&&usage?.enabled!==false&&
        <button type="button" disabled={finishing} onClick={()=>stopUpload(false)}>إيقاف مؤقت</button>}
      <button type="button" disabled={finishing} onClick={()=>stopUpload(true)}>إلغاء الرفع</button></>}{error && <Feedback message={error} clear={setError} tone="error"/>}{localPreview && <div className="cms-media-item"><p>معاينة الملف قبل اكتمال الرفع</p>{['audio','html','document'].includes(localPreview.kind)?localPreview.name:localPreview.kind === 'video' ? <video src={localPreview.url} controls /> : <img src={localPreview.url} alt="الملف المحدد" />}</div>}{value.length>0&&<fieldset disabled={busy}><legend>الملفات المضافة</legend>{value.map((item, i) => <section className="cms-media-item" key={item.asset_id}><div className="cms-actions"><strong>{item.kind === 'audio'?'تسجيل صوتي':item.kind === 'html'?'ملف HTML':item.kind === 'document'?'مستند':item.kind === 'video' ? 'فيديو' : 'صورة'} {i + 1}</strong><button type="button" disabled={i === 0} onClick={() => move(i, -1)}>رفع الترتيب</button><button type="button" disabled={i === value.length - 1} onClick={() => move(i, 1)}>خفض الترتيب</button><button type="button" onClick={async () => { if (await ask('إزالة الملف من المادة؟','إزالة')) onChange(value.filter((_, at) => at !== i)); }}>إزالة من المادة</button></div><Preview item={item} />{item.kind === 'image' && <label>وصف الصورة (مطلوب للنشر)<input maxLength={300} value={item.alt} onChange={e => edit(i, { alt: e.target.value })} /></label>}<label>النص المصاحب<textarea maxLength={1000} value={item.caption} onChange={e => edit(i, { caption: e.target.value })} /></label></section>)}</fieldset>}</fieldset>;
}
