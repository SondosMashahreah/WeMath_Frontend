import MathField from './MathField.jsx';

export default function QuestionFields({q, patch}) {
  const binary=q.type==='true_false';
  return <>
    <div className="wm-question-meta">
      <label>نوع السؤال<select value={q.type||'mcq'} onChange={e=>patch({
        type:e.target.value, options:e.target.value==='true_false'?['صح','خطأ']:['','','',''],correct:-1,
      })}><option value="mcq">اختيار من متعدد</option><option value="true_false">صح أو خطأ</option></select></label>
      <label>العلامة<input type="number" min={1} max={100} value={q.points??1} onChange={e=>patch({points:Number(e.target.value)})}/></label>
    </div>
    <MathField label="نص السؤال" value={q.prompt} limit={1500} lines={2} placeholder="اكتبي السؤال أو أدرجي معادلة من ƒx" onChange={prompt=>patch({prompt})}/>
    {!binary && <>
      <div className="wm-options">{q.options.map((option,j)=>
        <MathField key={j} label={'الخيار '+(j+1)} limit={500} value={option}
          onChange={value=>patch({options:q.options.map((v,at)=>at===j?value:v)})}/>)}</div>
      <div className="cms-actions">
        <button type="button" disabled={q.options.length>=6} onClick={()=>patch({options:[...q.options,'']})}>إضافة خيار</button>
        <button type="button" disabled={q.options.length<=2} onClick={()=>patch({options:q.options.slice(0,-1),correct:q.correct>=q.options.length-1?-1:q.correct})}>حذف آخر خيار</button>
      </div>
    </>}
    <label>الإجابة الصحيحة<select value={q.correct} onChange={e=>patch({correct:Number(e.target.value)})}>
      <option value={-1}>اختاري الإجابة الصحيحة</option>
      {q.options.map((v,j)=><option key={j} value={j}>{binary?v:'الخيار '+(j+1)}</option>)}
    </select></label>
    <details open={!!q.image_url} className="wm-photo"><summary>صورة السؤال</summary>
      <div className="wm-options"><label>رابط صورة السؤال<input dir="ltr" maxLength={2000} value={q.image_url||''} onChange={e=>patch({image_url:e.target.value})} placeholder="https://…/image.png"/></label>
        <label>وصف الصورة<input maxLength={300} value={q.image_alt||''} onChange={e=>patch({image_alt:e.target.value})}/></label>
      </div>
    </details>
    <MathField label="تفسير الإجابة" limit={2000} lines={2} value={q.explanation||''} onChange={explanation=>patch({explanation})}/>
  </>;
}
