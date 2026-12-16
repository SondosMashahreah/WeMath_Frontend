import { Link } from 'react-router-dom';
import { FiGrid, FiPlus, FiLayers, FiUsers, FiArrowRight, FiLogOut } from 'react-icons/fi';
import './choices.css';

export default function AdminChoices({ creating, logout }) {
  const choices = creating
    ? [['workspaces', 'اللوحات الفرعية', FiLayers], ['team', 'فريق إدخال البيانات', FiUsers]]
    : [['mine', 'لوحتي', FiGrid], ['create', 'إنشاء لوحة جديدة', FiPlus]];
  return <div className="cms-root cms-gate" dir="rtl">
    <header>
      {creating ? <Link to="/admin"><FiArrowRight/> رجوع</Link> : <strong dir="ltr">WE MATH</strong>}
      <button type="button" aria-label="تسجيل الخروج" title="تسجيل الخروج" onClick={logout}><FiLogOut/></button>
    </header>
    <main aria-label={creating ? 'إنشاء لوحة جديدة' : 'إدارة المنصة'}>
      {choices.map(([path, label, Icon]) =>
        <Link key={path} to={'/admin/'+path}><span><Icon aria-hidden="true"/></span>{label}</Link>)}
    </main>
  </div>;
}
