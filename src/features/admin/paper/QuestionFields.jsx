import MathField from './MathField.jsx';

export default function QuestionFields({q, patch}) {
  const binary=q.type==='true_false';
  const choice=binary||!q.type||q.type==='mcq';
  const grid=q.grid||[];
  function resize(rows,cols){
    patch({grid:Array.from({length:rows},(_,i)=>Array.from({length:cols},(_,j)=>grid[i]?.[j]||''))});
  }
  return <>
    {q.section&&<label>عنوان المجموعة<input value={q.section} maxLength={1500} onChange={e=>patch({section:e.target.value})}/></label>}
    <div className="wm-question-meta">
      <label>نوع السؤال<select value={q.type||'mcq'} onChange={e=>patch({
        type:e.target.value, options:e.target.value==='true_false'?['صح','خطأ']:e.target.value==='mcq'?['','','','']:[],correct:-1,
        correction:false,solution:'',grid:e.target.value==='table'?[['',''],['','']]:[],
      })}><option value="mcq">اختيار من متعدد</option><option value="true_false">صح أو خطأ</option><option value="written">إجابة كتابية</option><option value="numeric">إجابة عددية</option><option value="table">جدول</option><option value="line">خط الأعداد</option></select></label>
      <label>العلامة<input type="number" min={1} max={100} value={q.points??1} onChange={e=>patch({points:Number(e.target.value)})}/></label>
    </div>
    <MathField label="نص السؤال" value={q.prompt} limit={1500} lines={2} placeholder="اكتبي السؤال أو أدرجي معادلة من ƒx" onChange={prompt=>patch({prompt})}/>
    {choice&&!binary && <>
      <div className="wm-options">{q.options.map((option,j)=>
        <MathField key={j} label={'الخيار '+(j+1)} limit={500} value={option}
          onChange={value=>patch({options:q.options.map((v,at)=>at===j?value:v)})}/>)}</div>
      <div className="cms-actions">
        <button type="button" disabled={q.options.length>=6} onClick={()=>patch({options:[...q.options,'']})}>إضافة خيار</button>
        <button type="button" disabled={q.options.length<=2} onClick={()=>patch({options:q.options.slice(0,-1),correct:q.correct>=q.options.length-1?-1:q.correct})}>حذف آخر خيار</button>
      </div>
    </>}
    {q.type==='table'&&<>
      <p>اتركي خلايا إجابة الطالب فارغة.</p>
      <div className="cms-actions">
        <button type="button" disabled={grid.length>=30} onClick={()=>resize(grid.length+1,grid[0].length)}>إضافة صف</button>
        <button type="button" disabled={grid[0]?.length>=15} onClick={()=>resize(grid.length,grid[0].length+1)}>إضافة عمود</button>
        <button type="button" disabled={grid.length<=1} onClick={()=>resize(grid.length-1,grid[0].length)}>حذف آخر صف</button>
        <button type="button" disabled={grid[0]?.length<=1} onClick={()=>resize(grid.length,grid[0].length-1)}>حذف آخر عمود</button>
      </div>
      <div className="wm-response"><table><tbody>{grid.map((row,i)=><tr key={i}>{row.map((v,j)=><td key={j}>
        <input aria-label={'خلية '+(i+1)+' '+(j+1)} maxLength={300} value={v} onChange={e=>patch({grid:grid.map((r,a)=>a===i?r.map((c,b)=>b===j?e.target.value:c):r)})}/>
      </td>)}</tr>)}</tbody></table></div>
    </>}
    {q.type==='line'&&<div className="wm-options">{['line_start','line_end'].map((k,i)=><label key={k}>{i?'نهاية الخط':'بداية الخط'}
      <input type="number" min={-1000} max={1000} value={q[k]??(i?6:-6)} onChange={e=>patch({[k]:Number(e.target.value)})}/></label>)}<small>حدّدي حتى ٤١ نقطة متتالية.</small></div>}
    {binary&&<label className="cms-inline-check"><input type="checkbox" checked={!!q.correction} onChange={e=>patch({correction:e.target.checked})}/>طلب تصحيح العبارة الخاطئة</label>}
    {choice?<label>الإجابة الصحيحة<select value={q.correct} onChange={e=>patch({correct:Number(e.target.value)})}>
      <option value={-1}>اختاري الإجابة الصحيحة</option>
      {q.options.map((v,j)=><option key={j} value={j}>{binary?v:'الخيار '+(j+1)}</option>)}
    </select></label>:<MathField label="إجابة نموذجية للمراجعة الذاتية (اختياري)" limit={1500} lines={2} value={q.solution||''} onChange={solution=>patch({solution})}/>}
    {q.drawing&&<button type="button" onClick={()=>patch({drawing:''})}>إزالة الرسم المستورد</button>}
    <details open={!!q.image_url} className="wm-photo"><summary>صورة السؤال</summary>
      <div className="wm-options"><label>رابط صورة السؤال<input dir="ltr" maxLength={2000} value={q.image_url||''} onChange={e=>patch({image_url:e.target.value})} placeholder="https://…/image.png"/></label>
        <label>وصف الصورة<input maxLength={300} value={q.image_alt||''} onChange={e=>patch({image_alt:e.target.value})}/></label>
      </div>
    </details>
    <MathField label="تفسير الإجابة" limit={2000} lines={2} value={q.explanation||''} onChange={explanation=>patch({explanation})}/>
  </>;
}
