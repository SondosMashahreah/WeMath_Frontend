import {useState} from 'react';
import {easternDigits,westernDigits} from '../i18n/easternDigits.js';

// One digit in either alphabet occupies one UTF-16 code unit, so offsets stay stable.
export function localizeInput(event){
  const node=event.currentTarget;
  const text=easternDigits(westernDigits(node.value));
  if(text!==node.value){
    const {selectionStart,selectionEnd}=node;
    node.value=text;
    node.setSelectionRange(selectionStart,selectionEnd);
  }
  return text;
}

export default function ExamInput({value,onChange,...props}){
  return <input {...props} dir="rtl" value={easternDigits(westernDigits(value))}
    onChange={e=>{localizeInput(e);onChange(e)}}/>;
}

export function ExamNumber({value,min,max,onChange}){
  const [draft,setDraft]=useState(null);
  return <ExamInput inputMode={min<0?'text':'numeric'} value={draft??value}
    onBlur={()=>setDraft(null)} onChange={e=>{
      const text=westernDigits(e.target.value).replace('−','-');
      if(!/^-?[0-9]*$/.test(text)||min>=0&&text.startsWith('-'))return;
      setDraft(text);
      const n=Number(text);
      if(text&&text!=='-'&&n>=min&&n<=max)onChange(n);
    }}/>;
}
