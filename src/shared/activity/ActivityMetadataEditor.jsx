export default function ActivityMetadataEditor({value,onChange}) {
  const hints=value.hints||[];
  return <fieldset><legend>رحلة التعلّم داخل النشاط</legend>
    <label>هدف التعلّم<textarea rows={2} maxLength={500} value={value.learning_goal||''} onChange={e=>onChange({...value,learning_goal:e.target.value})} placeholder="ما الفكرة التي سيكتشفها الطالب؟"/></label>
    {[0,1,2].map(i=><label key={i}>تلميح تدريجي {i+1}<textarea rows={2} maxLength={500} value={hints[i]||''} onChange={e=>{const next=[...hints];while(next.length<3)next.push('');next[i]=e.target.value;onChange({...value,hints:next});}}/></label>)}
    <label>رسالة المراجعة بعد الإكمال<textarea rows={2} maxLength={500} value={value.completion_message||''} onChange={e=>onChange({...value,completion_message:e.target.value})} placeholder="اطلب من الطالب تفسير ما لاحظه أو ربطه بفكرة أخرى."/></label>
    <p>حقول اختيارية. تظهر التلميحات واحدًا بعد الآخر بطلب الطالب. لا يعني الإكمال إتقان المهارة.</p>
  </fieldset>;
}
