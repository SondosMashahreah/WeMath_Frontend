import ExamInput,{localizeInput} from './ExamInput.jsx';
import MathText from './MathText.jsx';
import './response.css';

export default function ResponseField({q,value,onChange,locked=false}){
  const disabled=locked||!onChange;
  if(q.type==='table')return <div className="wm-response"><table><tbody>{q.grid.map((row,i)=><tr key={i}>{row.map((cell,j)=>{
    const key=i+'-'+j;
    return <td key={key}>{cell?<MathText>{cell}</MathText>:<ExamInput disabled={disabled} maxLength={100} aria-label={'الصف '+(i+1)+' العمود '+(j+1)} value={value?.[key]||''} onChange={e=>onChange({...value,[key]:e.target.value})}/>}</td>;
  })}</tr>)}</tbody></table></div>;
  if(q.type==='line'){
    const points=value||[],start=q.line_start??-6;
    return <div className="wm-response"><small>اختاري النقاط على الخط، واضغطي مرة أخرى لإلغاء النقطة.</small>
      <div dir="rtl" className="wm-ticks">{Array.from({length:Math.min(41,(q.line_end??6)-start+1)},(_,i)=>start+i).map(n=>
        <button type="button" key={n} aria-pressed={points.includes(n)} disabled={disabled}
          onClick={()=>onChange(points.includes(n)?points.filter(v=>v!==n):[...points,n])}>{n}</button>)}</div></div>;
  }
  return <textarea dir="rtl" rows={q.type==='numeric'?1:3} maxLength={1000} className="wm-response-text" disabled={disabled}
    aria-label={q.type==='numeric'?'إجابة عددية':'إجابة كتابية'} placeholder="اكتبي الإجابة هنا" value={value||''} onChange={e=>onChange(localizeInput(e))}/>;
}
