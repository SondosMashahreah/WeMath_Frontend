import { Feedback } from '../../shared/feedback/ActionDialog.jsx';

const levels = { year:'السنة الدراسية', book:'الفصل', unit:'الوحدة', lesson:'الدرس' };
const hints = {
  textbook:'أرفقي الكتاب الرسمي بصيغة PDF.',
  past_exam:'أرفقي الامتحان ثم الحل كملف ثانٍ، أو اكتبي الحل أدناه.',
  dictionary:'اكتبي المصطلح العربي في العنوان، والتعريف في التفاصيل.',
  formula:'اكتبي القانون في التفاصيل وأضيفي مثالًا محلولًا.',
  mistake:'اكتبي الخطأ الشائع في التفاصيل والتصحيح أدناه.',
  solution:'أضيفي الحل في التفاصيل أو أرفقي ملفًا.',
  audio:'أرفقي الشرح أو القصة بصيغة MP3. يمكنك إضافة تفريغ نصي في التفاصيل.',
  map:'أرفقي صورة أو ملف HTML مستقلًا، أو أضيفي رابط الخريطة.',
};

export default function LibraryFields({ config, catalog, payload, change, bookLabel, busy }) {
  const { category, library: meta = {} } = payload;
  const data = meta || {};
  const books = catalog.data?.books || [];
  const book = books.find(item => item.id === data.book);
  const unit = book?.units?.find(item => item.id === data.unit);
  const level = config.scopes[category];
  const edit = fields => change({ ...payload, library:{...data,...fields} });
  function choose(next) {
    const keepUnit = ['unit','lesson'].includes(level) && ['unit','lesson'].includes(config.scopes[next]);
    const sameLesson = level === 'lesson' && config.scopes[next] === 'lesson';
    change({...payload, category:next, library:{book:data.book || '',
      unit:keepUnit ? data.unit || '' : '', lesson:sameLesson ? data.lesson || '' : ''}});
  }
  return <fieldset disabled={busy}>
    <legend>{config.label}</legend>
    <div className="cms-grid two">
      <label>{config.teacherLibrary ? "نطاق المادة" : "نوع المادة"}
        <select value={category} onChange={e=>choose(e.target.value)}>
          <option value="">اختاري النوع</option>
          {Object.entries(levels).filter(([id])=>Object.values(config.scopes).includes(id)).map(([scope,label])=><optgroup key={scope} label={'على مستوى '+label}>
            {Object.entries(config.categories).filter(([id])=>config.scopes[id]===scope)
              .map(([id,text])=><option key={id} value={id}>{text}</option>)}
          </optgroup>)}
        </select>
      </label>
      <label>الصف والفصل والمسار
        <select value={data.book || ''} onChange={e=>edit({book:e.target.value,unit:'',lesson:''})}>
          <option value="">اختاري الكتاب</option>
          {books.map(b=><option key={b.id} value={b.id}>{bookLabel(b)}</option>)}
        </select>
      </label>
      {['lesson','unit'].includes(level) && <label>الوحدة
        <select disabled={!book} value={data.unit || ''} onChange={e=>edit({unit:e.target.value,lesson:''})}>
          <option value="">اختاري الوحدة</option>
          {book?.units?.map(u=><option key={u.id} value={u.id}>{u.title}</option>)}
        </select>
      </label>}
      {level==='lesson' && <label>الدرس
        <select disabled={!unit} value={data.lesson || ''} onChange={e=>edit({lesson:e.target.value})}>
          <option value="">اختاري الدرس</option>
          {unit?.lessons?.map(l=><option key={l.id} value={l.id}>{l.title}</option>)}
        </select>
      </label>}
      {category==='solution' && <>
        <label>رقم الصفحة<input type="number" min="1" max="9999" value={data.page ?? ''} onChange={e=>edit({page:Number(e.target.value)||null})}/></label>
        <label>رقم السؤال والفرع<input maxLength={80} value={data.question || ''} onChange={e=>edit({question:e.target.value})}/></label>
      </>}
      {category==='past_exam' && <label>سنة الامتحان<input type="number" min="1900" max="2199" value={data.year ?? ''} onChange={e=>edit({year:Number(e.target.value)||null})}/></label>}
      {category==='dictionary' && <>
        <label>المصطلح بالإنجليزية<input dir="ltr" maxLength={180} value={data.english || ''} onChange={e=>edit({english:e.target.value})}/></label>
        <label>الرمز الرياضي<input dir="ltr" maxLength={100} value={data.symbol || ''} onChange={e=>edit({symbol:e.target.value})}/></label>
      </>}
    </div>
    {config.teacherLibrary && <p>متاح للمعلمين فقط بعد النشر. {level==='year' && 'اختاري كتاب أحد الفصلين لتحديد الصف والمسار.'}
      {config.label==='العروض التقديمية' && 'أرفقي ملف PPTX أو رابط العرض.'}</p>}
    {catalog.error && <Feedback message={catalog.error}/>}
    {!config.teacherLibrary && level && <p>تظهر المادة في مكتبة {levels[level]}. {hints[category]}</p>}
    {['formula','mistake','past_exam'].includes(category) && <label>
      {{formula:'مثال تطبيقي',mistake:'التصحيح',past_exam:'نموذج الإجابة'}[category]}
      <textarea rows={4} maxLength={15000} value={data.answer || ''} onChange={e=>edit({answer:e.target.value})}/>
    </label>}
  </fieldset>;
}
