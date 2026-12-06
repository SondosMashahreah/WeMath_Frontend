import { useEffect, useRef } from "react";
import "./content-workspace.css";

export default function ContentWorkspace({ role, title, subtitle, onBack, children, navigation, note }) {
  const heading = useRef(null);
  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, [title]);
  return <main className="content-workspace" dir="rtl">
    <header className="content-workspace-header">
      <div className="content-workspace-brand" dir="ltr"><span aria-hidden="true">+</span> WE MATH</div>
      <span>{role}</span>
    </header>
    <div className="content-workspace-layout">
      <aside className="content-workspace-sidebar" aria-label="محتوى الدرس">
        <p className="content-workspace-eyebrow">{role}</p>
        {navigation || <p>كل ما تحتاجه في مكان واحد.</p>}
        {note && <p className="content-workspace-note">{note}</p>}
      </aside>
      <div className="content-workspace-main">
        <div className="content-workspace-title">
          <div><p className="content-workspace-eyebrow">{role}</p><h1 tabIndex={-1} ref={heading}>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>
          <button className="workspace-hex workspace-back" type="button" onClick={onBack}>العودة ←</button>
        </div>
        {note && <p className="content-workspace-mobile-note">{note}</p>}
        <section className="content-workspace-card">{children}</section>
      </div>
    </div>
  </main>;
}
