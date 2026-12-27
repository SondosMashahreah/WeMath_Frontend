export default function FamilyFields({module,config,payload,field,catalog,bookLabel}) {
  const weekly = module === 'parent_weekly';
  const path = payload.library || {};
  const books = catalog.data?.books || [];
  const book = books.find(b=>b.id===path.book);
  const unit = book?.units.find(u=>u.id===path.unit);
  const days = Array.from({length:7}, (_,i)=>payload.week?.[i] || '');
  if(module==='parent_lesson') return <fieldset>
    <legend>الدرس الذي سيشرحه ولي الأمر</legend>
    {catalog.error && <p role="alert">{String(catalog.error.message || catalog.error)}</p>}
    <div className="cms-grid two">
      <label>الصف والفصل والمسار<select value={path.book || ''} onChange={e=>field('library',{book:e.target.value,unit:'',lesson:''})}>
        <option value="">اختاري الكتاب</option>{books.map(b=><option key={b.id} value={b.id}>{bookLabel(b)}</option>)}</select></label>
      <label>الوحدة<select disabled={!book} value={path.unit || ''} onChange={e=>field('library',{...path,unit:e.target.value,lesson:''})}>
        <option value="">اختاري الوحدة</option>{book?.units.map(u=><option value={u.id} key={u.id}>{u.title}</option>)}</select></label>
      <label>الدرس<select disabled={!unit} value={path.lesson || ''} onChange={e=>field('library',{...path,lesson:e.target.value})}>
        <option value="">اختاري الدرس</option>{unit?.lessons.map(l=><option value={l.id} key={l.id}>{l.title}</option>)}</select></label>
    </div>
    <p>اكتبي في التفاصيل خطوات الشرح ومثالًا من البيت وسؤالًا للتأكد من الفهم.</p>
  </fieldset>;
  return <fieldset><legend>{config.label}</legend>
    <label>الصف<select value={payload.family_grade || ''} onChange={e=>field('family_grade',Number(e.target.value)||null)}>
      <option value="">{weekly?'اختاري الصف':'جميع الصفوف'}</option>
      {Array.from({length:12},(_,i)=><option value={i+1} key={i}>{i+1}</option>)}</select></label>
    {module==='parent_video' && <p>أرفقي فيديو أو ضعي رابط المشاهدة.</p>}
    {module==='parent_games' && <p>أضيفي قواعد اللعبة أو ملف HTML تفاعليًا أو رابط اللعبة.</p>}
    {weekly && <>
      <label>مستوى الخطة<select value={payload.category} onChange={e=>field('category',e.target.value)}>
        <option value="">اختاري المستوى</option>
        {Object.entries(config.categories).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
      <div className="cms-grid two">{days.map((day,i)=><label key={i}>اليوم {i+1}
        <textarea rows={3} maxLength={1200} placeholder="هدف اليوم، المهمة ومدتها، وكيفية متابعة الفهم" value={day}
          onChange={e=>field('week',days.map((d,j)=>j===i?e.target.value:d))}/></label>)}</div>
    </>}
  </fieldset>;
}
