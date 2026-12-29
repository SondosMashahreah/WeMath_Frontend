import {useEffect, useRef, useState} from 'react';
import {FiMenu, FiX, FiExternalLink} from 'react-icons/fi';
import {Link, useLocation} from 'react-router-dom';
import {SideMenu} from './Dashboard.jsx';
import {useModal} from '../../shared/ux/useModal.js';

function Drawer({me, close}) {
  const ref=useRef(null);
  useModal(ref);
  return <dialog ref={ref} aria-label="التنقّل في لوحة الإدارة" className="wm-drawer" dir="rtl"
    onCancel={event=>{event.preventDefault(); close();}}
    onClick={event=>{if(event.target===ref.current || event.target.closest('a')) close();}}>
    <div className="cms-sidebar">
      <div className="wm-drawer-title"><b dir="ltr">WE MATH</b>
        <button type="button" aria-label="إغلاق القائمة" onClick={close}><FiX/></button></div>
      <SideMenu me={me}/>
      <Link className="cms-back" to="/"><FiExternalLink/> فتح المنصة</Link>
    </div>
  </dialog>;
}

export default function CompactMenu({me}) {
  const [open,setOpen]=useState(false);
  const location=useLocation();
  useEffect(()=>setOpen(false),[location.key]);
  useEffect(()=>{
    const desktop=matchMedia('(min-width: 1001px)');
    const collapse=()=>{if(desktop.matches)setOpen(false);};
    desktop.addEventListener('change',collapse);
    return ()=>desktop.removeEventListener('change',collapse);
  },[]);
  return <>
    <button className="wm-open-nav" aria-haspopup="dialog" aria-expanded={open} type="button"
      onClick={()=>setOpen(true)}><FiMenu aria-hidden="true"/> القائمة</button>
    {open && <Drawer me={me} close={()=>setOpen(false)}/>}
  </>;
}
