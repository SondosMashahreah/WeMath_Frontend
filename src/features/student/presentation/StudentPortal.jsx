import StudentLibrary from "./StudentLibrary.jsx";
import { lessonTiles } from './lesson/model.js';
import LessonDesk from './lesson/LessonDesk.jsx';
import { Link, Navigate } from 'react-router-dom';
import { useCallback, useEffect, useMemo, useRef } from "react";
import { useStudentJourney } from "../application/useStudentJourney.js";
import StudentHive from "../../../shared/hive/StudentHive.jsx";
import LessonResourceDialog from "./LessonResourceDialog.jsx";
import HexDialog from "../../account/presentation/HexDialog.jsx";
import AccountDialog from "../../account/presentation/AccountDialog.jsx";
import { useStudentProgress } from "../application/useStudentProgress.js";
import { usePageNavigation } from "../../../shared/routing/usePageNavigation.js";
import { studentPath } from "../../../shared/routing/paths.js";
import RouteFeedback from "../../../shared/presentation/RouteFeedback.jsx";
export default function StudentPortal({ curriculum, profile, onHome, onLogout, readOnlyChildId, basePath = "/student", accountOpen = false }) {
  const { state, view, select, activity, valid } = useStudentJourney(curriculum, profile.grade, profile.track, basePath);
  const { go, close, location } = usePageNavigation();
  const { notice, save: saveActivity, dismiss, saving } = useStudentProgress(valid ? state.lesson : null, activity, Boolean(readOnlyChildId));
  const heading = useRef(null), scroll = useRef(null);
  const back = useCallback(() => {
    const pathname = location.pathname.replace(/\/+$/, "");

    // activity -> lesson
    if (/\/activities\/[^/]+$/.test(pathname)) {
      go(pathname.replace(/\/activities\/[^/]+$/, ""), { replace: true });
      return;
    }

    // lesson -> unit
    if (/\/lessons\/[^/]+$/.test(pathname)) {
      go(pathname.replace(/\/lessons\/[^/]+$/, ""), { replace: true });
      return;
    }

    // unit -> book
    if (/\/units\/[^/]+$/.test(pathname)) {
      go(pathname.replace(/\/units\/[^/]+$/, ""), { replace: true });
      return;
    }

    // Parent previews can auto-open a sole book. Students return to grade cells.
    if (/\/books\/[^/]+$/.test(pathname)) {
      if (readOnlyChildId && curriculum.listBooks(profile.grade, profile.track).length === 1) {
        onHome();
        return;
      }
      go(basePath, { replace: true });
      return;
    }

    // account -> student root
    if (pathname === `${basePath}/account`) {
      go(basePath, { replace: true });
      return;
    }

    // student root -> main platform
    if (pathname === basePath || pathname === "/student/curriculum" || pathname === "/student/dashboard") {
      onHome();
      return;
    }

    // safety fallback
    go(basePath, { replace: true });
  }, [location.pathname, go, basePath, onHome, readOnlyChildId, curriculum, profile.grade, profile.track]);
  useEffect(() => { heading.current?.focus({ preventScroll: true }); scroll.current?.scrollTo({ top: 0, behavior: "instant" }); }, [view.key]);
  useEffect(() => {
    const onKey = event => { if (!event.defaultPrevented && !event.target.closest?.(".role-algo") && event.key === "Escape" && !document.querySelector("dialog[open]")) { event.preventDefault(); back(); } };
    window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey);
  }, [back]);
  const displayView = useMemo(() => {
    if (readOnlyChildId) return { ...view, items: view.items.filter(item => item.id !== "@completed") };
    if (state.lesson) {
      const resources = new Map(view.items.map(item => [item.id, item]));
      return { ...view, items: lessonTiles.map(id => resources.get("@" + id)).filter(Boolean) };
    }
    return { ...view, items: [...view.items, { id: "@account", label: "حسابي", lines: ["حسابي"], kind: "account" }] };
  }, [view, readOnlyChildId, state.lesson]);
function pick(id) {
  if (!id.startsWith("@")) return select(id);

  if (id === "@account") {
    return go(`${basePath}/account`);
  }

  const resource = id.slice(1);
  if (["quiz", "worksheet", "film", "activity", "game", "story_video"].includes(resource)) {
    return go(studentPath({ ...state, activity: resource }, basePath));
  }
}
  if (activity === 'class_activity' && state.lesson) return <Navigate replace to={studentPath(state, basePath)} />;
  if (!valid) return <RouteFeedback back={basePath} message="هذا الدرس أو النشاط لا يتبع المنهاج المتاح لهذا الحساب." />;
  if (state.lesson && activity && !readOnlyChildId && !accountOpen) return <>
    <LessonDesk key={state.lesson} state={state} activity={activity} profile={profile} title={view.title}
      onVideoPlay={saveActivity} onComplete={()=>saveActivity('completed')} saving={saving}/>
    {notice && <HexDialog title={notice.title} onClose={dismiss}><p role="status">{notice.text}</p><button className="student-primary-button" onClick={dismiss}>متابعة</button></HexDialog>}
  </>;
  if (activity) return <><LessonResourceDialog key={`${state.lesson}-${activity}`} lessonId={state.lesson} activity={activity} title={view.title} readOnlyChildId={readOnlyChildId} activities={view.items.filter(item => item.id.startsWith("@"))} onSelectActivity={pick} onVideoPlay={() => saveActivity(activity)} onClose={() => close(studentPath(state, basePath))} />{notice && <HexDialog title={notice.title} onClose={dismiss}><p role="status">{notice.text}</p><button className="student-primary-button" onClick={dismiss}>متابعة</button></HexDialog>}</>;
  return <main className="student-portal" dir="rtl" ref={scroll}>
    {!readOnlyChildId && !accountOpen && !state.semester && <Link className="wm-events-entry" to="?panel=activities">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M4 5h16v16H4zM8 2v6M16 2v6M4 10h16M8 14h3M13 14h3M8 17h3"/></svg>
      فعاليات الرياضيات
    </Link>}
    {!readOnlyChildId && !accountOpen && <StudentLibrary state={state}/>}
    <h1 className="sr-only" ref={heading} tabIndex={-1}>{view.title} — {view.hint}</h1>
    {!activity && <StudentHive aboveCenter={!readOnlyChildId && !accountOpen &&
      <Link className="student-continue" to="?panel=resume">أكمل من حيث توقفت <span aria-hidden="true">←</span></Link>}
      view={displayView} selectedLesson={state.lesson} onSelect={id => {
      if (id === "@account") {
        go(`${basePath}/account`);
        return;
      }

      pick(id);
    }} onBack={back} />}
    {!activity && readOnlyChildId && <span className="parent-preview-label">معاينة منهج {profile.full_name} · لا تُسجَّل كإنجاز للطفل</span>}
    {accountOpen && <AccountDialog profile={profile} onClose={() => close(location.state?.from?.startsWith("/student/books/") ? location.state.from : basePath)} onLogout={onLogout} />}
    {notice && <HexDialog title={notice.title} onClose={dismiss}><p role="status">{notice.text}</p><button className="student-primary-button" onClick={dismiss}>متابعة</button></HexDialog>}
  </main>;
}
