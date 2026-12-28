import { useEffect, useRef, useState } from 'react';
import katex from 'katex';
import MathText from '../../../shared/exams/MathText.jsx';
import { easternDigits, westernDigits } from '../../../shared/i18n/easternDigits.js';

// The same $...$ format is consumed by the bank, question preview and student player.
const layouts = [
  ['كسر','١⁄٢',['البسط','المقام'],([a,b])=>`\\frac{${a}}{${b}}`],
  ['جذر','√',['تحت الجذر'],([a])=>`\\sqrt{${a}}`],
  ['أس','xⁿ',['الأساس','الأس'],([a,b])=>`{${a}}^{${b}}`],
  ['جذر نوني','ⁿ√',['رتبة الجذر','تحت الجذر'],([a,b])=>`\\sqrt[${a}]{${b}}`],
  ['قيمة مطلقة','|x|',['القيمة'],([a])=>`\\left|${a}\\right|`],
  ['لوغاريتم','log',['الأساس','العدد'],([a,b])=>`\\log_{${a}}(${b})`],
  ['نهاية','lim',['المتغيّر','عندما يقترب من','الدالة'],([a,b,c])=>`\\lim_{${a}\\to ${b}} ${c}`],
  ['تكامل','∫',['من','إلى','الدالة','المتغيّر'],([a,b,c,d])=>`\\int_{${a}}^{${b}} ${c}\\,d${d}`],
  ['مجموع','∑',['البداية','النهاية','الحد'],([a,b,c])=>`\\sum_{${a}}^{${b}} ${c}`],
  ['مصفوفة','[⋮]',['أ١١','أ١٢','أ٢١','أ٢٢'],([a,b,c,d])=>`\\begin{bmatrix}${a}&${b}\\\\${c}&${d}\\end{bmatrix}`],
];
const commands = {
  '×':'\\times ', '÷':'\\div ', '≤':'\\le ', '≥':'\\ge ', '≠':'\\ne ', '≈':'\\approx ',
  '±':'\\pm ', 'π':'\\pi ', '∞':'\\infty ', 'θ':'\\theta ', 'α':'\\alpha ', 'β':'\\beta ',
  '°':'^{\\circ}', '∠':'\\angle ', '△':'\\triangle ', '⊥':'\\perp ', '∥':'\\parallel ',
  '∈':'\\in ', '∉':'\\notin ', '∪':'\\cup ', '∩':'\\cap ', '∅':'\\emptyset ', 'ℝ':'\\mathbb{R}',
  '→':'\\to ', '٪':'\\%', '−':'-', '²':'^{2}', '³':'^{3}',
};
const palettes = {
  'أساسيات': [...'789÷()456×²³123−=≠0.٪+<>'],
  'عربي': [...'سصعلكمنهـأبجدرزطت', 'جا','جتا','ظا','لو','نها'],
  'لاتيني': [...'xyzabcnmkt', 'sin','cos','tan','π','θ','α','β'],
  'رموز': [...'≤≥≠≈±∞π∠△⊥∥°∈∉∪∩∅ℝ→'],
};
function symbol(key) {
  if(commands[key])return commands[key];
  if(['sin','cos','tan'].includes(key))return '\\'+key+' ';
  if(/[ء-ي]/.test(key))return '\\text{'+key+'}';
  return key;
}
function rangeFor(text,start,end) {
  for(const match of text.matchAll(/\$\$([\s\S]*?)\$\$|\$([^$\n]+)\$/g)){
    const stop=match.index+match[0].length;
    if((start>match.index && start<stop && end<=stop) || (start===match.index && end===stop)){
      return {start:match.index,end:stop,source:match[1]??match[2],marker:match[1]!=null?'$$':'$'};
    }
  }
  return {start,end,source:text.slice(start,end),marker:'$'};
}

// Localize the visible input without moving the caret during mid-expression edits.
function localizeInput(event){
  const node=event.currentTarget;
  const text=easternDigits(westernDigits(node.value));
  if(text===node.value)return text;
  const {selectionStart,selectionEnd}=node;
  node.value=text;
  node.setSelectionRange(selectionStart,selectionEnd);
  return text;
}

function Keyboard({range, commit, close, room}) {
  const modal=useRef(null), source=useRef(null), fields=useRef([]);
  const [expression,setExpression]=useState(()=>easternDigits(westernDigits(range.source)));
  const [palette,setPalette]=useState('أساسيات');
  const [draft,setDraft]=useState(null);
  const [active,setActive]=useState(0);
  useEffect(()=>{
    const dialog=modal.current;
    if(dialog.showModal)dialog.showModal();else dialog.setAttribute('open','');
    source.current.focus();
    return ()=>dialog.close?.();
  },[]);
  const parts=draft?.values;
  const complete=!draft || parts.every(v=>v.trim());
  const combined=draft ? expression.slice(0,draft.start)+draft.layout[3](parts.map(v=>v.trim()||'\\square'))+expression.slice(draft.end) : expression;
  const formula=westernDigits(combined).trim();
  let error='';
  if(formula.length>Math.min(2000,room))error='المعادلة أطول من المساحة المتبقية.';
  else if(formula.includes('$'))error='اكتبي المعادلة دون علامات الدولار.';
  else if(formula){
    try { katex.renderToString(formula,{throwOnError:true,strict:'ignore',trust:false,maxExpand:100,maxSize:10}); }
    catch {error='راجعي الأقواس والرموز في المعادلة.';}
  }
  function changePart(index,value){
    setDraft({...draft,values:parts.map((v,i)=>i===index?value:v)});
  }
  function focusAt(node,at){
    window.requestAnimationFrame(()=>{node?.focus();node?.setSelectionRange(at,at);});
  }
  function insert(key){
    const node=draft?fields.current[active]:source.current;
    const value=node.value, end=node.selectionEnd;
    let start=node.selectionStart;
    if(key==='⌫' && start===end){
      const command=westernDigits(value.slice(0,end)).match(/(?:\\text\{[^{}]*\}|\\mathbb\{R\}|\\[a-z]+ ?|\^\{(?:2|3|\\circ)\})$/);
      start=Math.max(0,end-(command?.[0].length||1));
    }
    const token=key==='⌫'?'':easternDigits(symbol(key));
    const updated=value.slice(0,start)+token+value.slice(end);
    if(updated.length>2000)return;
    if(draft)changePart(active,updated);else setExpression(updated);
    focusAt(node,start+token.length);
  }
  function startLayout(layout){
    const {selectionStart:start,selectionEnd:end}=source.current;
    setActive(0);
    setDraft({layout,start,end,values:layout[2].map((_,i)=>i===0?expression.slice(start,end):'')});
    window.requestAnimationFrame(()=>fields.current[0]?.focus());
  }
  function append(){
    const cursor=combined.length-(expression.length-draft.end);
    setExpression(combined);setDraft(null);focusAt(source.current,cursor);
  }
  return <dialog data-math-digits="" ref={modal} className="wm-keyboard" aria-label="لوحة الرياضيات" dir="rtl"
    onCancel={e=>{e.preventDefault();close();}}
    onKeyDown={e=>{if(e.key==='Enter' && e.target.tagName==='INPUT'){e.preventDefault();if(complete && !error && formula)commit(formula);}}}>
    <header><strong>لوحة الرياضيات</strong><button type="button" onClick={close} aria-label="إغلاق لوحة الرياضيات">×</button></header>
    <div className="wm-formula-live" aria-live="polite">
      {formula && !error ? <MathText>{'$'+formula+'$'}</MathText> : error || 'اختاري قالبًا أو اكتبي معادلة'}
    </div>
    <input dir="ltr" aria-label="المعادلة" placeholder="x + ٢ = ٥" ref={source} maxLength={2000}
      value={expression} readOnly={!!draft} onChange={e=>setExpression(localizeInput(e))}/>
    {!draft ? <div className="wm-layouts">{layouts.map(layout=>
      <button type="button" key={layout[0]} onClick={()=>startLayout(layout)}><b dir="ltr">{layout[1]}</b>{layout[0]}</button>)}</div> :
      <div className="wm-slots">
        {draft.layout[2].map((label,i)=><label key={label}>{label}
          <input ref={el=>{fields.current[i]=el;}} dir="ltr" maxLength={2000} value={parts[i]}
            onFocus={()=>setActive(i)} onChange={e=>changePart(i,localizeInput(e))}/></label>)}
        <button type="button" disabled={!complete || !!error} onClick={append}>إكمال القالب</button>
        <button type="button" onClick={()=>setDraft(null)}>إلغاء القالب</button>
      </div>}
    <div className="wm-palettes">{Object.keys(palettes).map(name=>
      <button type="button" key={name} aria-pressed={palette===name} onClick={()=>setPalette(name)}>{name}</button>)}
      <button type="button" aria-label="حذف الرمز السابق" onClick={()=>insert('⌫')}>⌫</button>
    </div>
    <div className="wm-math-keys" dir={palette==='عربي'?'rtl':'ltr'}>{palettes[palette].map(key=>
      <button type="button" key={key} onMouseDown={e=>e.preventDefault()} onClick={()=>insert(key)}>{key==='²'||key==='³'?<span dir="ltr">x<sup>{key==='²'?'٢':'٣'}</sup></span>:easternDigits(key)}</button>)}</div>
    <footer><button type="button" className="cms-primary" disabled={!complete || !formula || !!error} onClick={()=>commit(formula)}>إدراج المعادلة</button>
      <button type="button" onClick={()=>{setExpression('');setDraft(null);}}>مسح</button></footer>
  </dialog>;
}

export default function MathField({label,value='',onChange,limit,lines,placeholder}){
  const ref=useRef(null),[range,setRange]=useState(null);
  const Control=lines?'textarea':'input';
  function open(){
    const field=ref.current;
    setRange(rangeFor(value,field.selectionStart,field.selectionEnd));
  }
  function commit(formula){
    const chunk=range.marker+formula+range.marker;
    onChange(value.slice(0,range.start)+chunk+value.slice(range.end));
    setRange(null);
    const pos=range.start+chunk.length;
    window.requestAnimationFrame(()=>{ref.current?.focus();ref.current?.setSelectionRange(pos,pos);});
  }
  return <div className="wm-math-field">
    <label>{label}<Control ref={ref} rows={lines} maxLength={limit} value={value} placeholder={placeholder} onChange={e=>onChange(e.target.value)}/></label>
    <button type="button" aria-label={'رياضيات · '+label} title="إدراج معادلة أو تعديلها عند المؤشر" onClick={open} dir="ltr">ƒx</button>
    {value.includes('$') && <div className="wm-inline-preview"><MathText>{value}</MathText></div>}
    {range && <Keyboard range={range} room={limit-value.length+range.end-range.start-range.marker.length*2}
      close={()=>setRange(null)} commit={commit}/>}
  </div>;
}
