import { Link } from 'react-router-dom';
import { useRemote } from '../../../../shared/api/useRemote.js';
import './activity.css';
export default function ResumeActivity(){
  const {data}=useRemote('/api/learning/activities/recent');const row=data?.items.find(i=>i.status!=='completed');
  if(!row)return null;
  const url=`/student/books/${encodeURIComponent(row.book_id)}/units/${encodeURIComponent(row.unit_id)}/lessons/${encodeURIComponent(row.lesson_id)}/activities/${row.activity}?resource=${encodeURIComponent(row.resource_key)}`;
  return <aside className="activity-resume"><small>أكمل من حيث توقفت</small><strong> · {row.title}</strong><p>{row.lesson_title}{row.content_changed?' · المحتوى محدّث؛ ستبدأ نسخة جديدة':''}</p><Link to={url}>متابعة النشاط ←</Link></aside>;
}
