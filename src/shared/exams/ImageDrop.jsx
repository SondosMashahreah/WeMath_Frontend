import ExamInput from './ExamInput.jsx';
import {useRef,useState} from 'react';
import QuestionImage from './QuestionImage.jsx';
import './image-drop.css';

// Use the existing embedded drawing format shared with Word import and the bank.
async function prepare(file){
  if(!file||!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>8*1024*1024)
    throw Error('اختاري صورة PNG أو JPG أو WebP لا تتجاوز 8 ميغابايت.');
  const bitmap=await createImageBitmap(file);
  try{
    const canvas=document.createElement('canvas');
    const ctx=canvas.getContext('2d');
    for(let edge=1600;edge>=360;edge=Math.floor(edge*.8)){
      const scale=Math.min(1,edge/Math.max(bitmap.width,bitmap.height));
      canvas.width=Math.max(1,Math.round(bitmap.width*scale));
      canvas.height=Math.max(1,Math.round(bitmap.height*scale));
      ctx.fillStyle='#fff';
      ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
      const url=canvas.toDataURL('image/jpeg',.88);
      if(url.startsWith('data:image/jpeg;base64,')&&url.length<=240050)return url;
    }
    throw Error('الصورة كبيرة بعد الضغط. جرّبي قص الجزء المطلوب.');
  }finally{bitmap.close()}
}

export default function ImageDrop({q,patch}){
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),[over,setOver]=useState(false);
  const root=useRef(null),input=useRef(null);
  const present=!!(q.drawing||q.image_url);
  async function choose(file){
    if(!file||busy)return;
    setBusy(true);setError('');
    const el=root.current, form=el.closest('form');
    const wasInert=form?.inert;
    if(form)form.inert=true;
    try{
      const drawing=await prepare(file);
      if(el.isConnected)patch({drawing,image_url:''});
    }catch(e){setError(e.name==='Error'?e.message:'تعذّرت قراءة الصورة. اختاري صورة أخرى.')}
    finally{if(form)form.inert=wasInert;setBusy(false)}
  }
  return <div className="question-drop" ref={root}>
    <input ref={input} type="file" hidden accept="image/png,image/jpeg,image/webp"
      onChange={e=>{choose(e.target.files[0]);e.target.value=''}}/>
    <button type="button" className="question-zone" disabled={busy} data-over={over}
      onClick={()=>input.current.click()}
      onDragOver={e=>{if(e.dataTransfer.types.includes('Files')){e.preventDefault();e.stopPropagation();setOver(true)}}}
      onDragLeave={()=>setOver(false)}
      onDrop={e=>{if(e.dataTransfer.files.length){e.preventDefault();e.stopPropagation();setOver(false);choose(e.dataTransfer.files[0])}}}>
      {present&&<QuestionImage question={q}/>}
      <strong>{busy?'جارٍ تجهيز الصورة…':present?'استبدال الصورة':'اسحبي صورة السؤال هنا أو اضغطي لاختيارها'}</strong>
      <small>PNG · JPG · WebP · حتى 8 ميغابايت</small>
    </button>
    {error&&<p role="alert">{error}</p>}
    {present&&<><label>وصف الصورة<ExamInput maxLength={300} value={q.image_alt||''} onChange={e=>patch({image_alt:e.target.value})}/></label>
      <button type="button" onClick={()=>patch({drawing:'',image_url:'',image_alt:''})}>إزالة الصورة</button></>}
  </div>
}
