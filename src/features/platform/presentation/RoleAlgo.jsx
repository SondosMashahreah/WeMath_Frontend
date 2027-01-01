import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation } from "react-router-dom";
import { parentChatScope, selectedResource } from "../domain/agentContext.js";
import { useWeMathAI } from "../application/useWeMathAI.js";
import { useAlgoMood } from "../application/useAlgoMood.js";
import { agentLabels } from "../domain/agentRole.js";
import AlgoMascot from "./AlgoMascot.jsx";
import AlgoAnswer from "./AlgoAnswer.jsx";
import StudyPlanCard from "./StudyPlanCard.jsx";
import NavigationAction from "./NavigationAction.jsx";
import "./algo-mascot.css";
import "./role-algo.css";

export default function RoleAlgo({ role, accountName }) {
  const { pathname, search } = useLocation();
  // A parent must not carry chat history from one child to another.
  const scope = role === "parent" ? parentChatScope(pathname) : role;
  return <RoleAlgoPanel key={scope} role={role} contextPath={pathname} resourceKey={selectedResource(pathname, search)} accountName={accountName} />;
}

function RoleAlgoPanel({ role, contextPath, resourceKey, accountName }) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const { turns, busy, error, send } = useWeMathAI(role);
  const { mood, react, poke } = useAlgoMood(busy);
  const mascot = useRef(null);
  const composer = useRef(null);
  const conversation = useRef(null);
  const label = agentLabels[role];

  function close() {
    setOpen(false);
    mascot.current?.querySelector("button")?.focus();
  }

  useEffect(() => {
    if (open) composer.current?.focus();
  }, [open]);

  useEffect(() => {
    if (open && conversation.current) conversation.current.scrollTop = conversation.current.scrollHeight;
  }, [open, turns, busy]);

  useEffect(() => {
    if (!open) return;
    function escape(event) {
      if (event.key === "Escape" && event.target instanceof Node && event.target.closest?.(".role-algo-panel")) {
        event.stopPropagation();
        setOpen(false);
        mascot.current?.querySelector("button")?.focus();
      }
    }
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [open]);

  async function submit(event) {
    event.preventDefault();
    if (!message.trim() || busy) return;
    const turn = await send(message, contextPath, resourceKey, accountName);
    if (turn) { setMessage(""); react(turn.verdict); }
  }

  return createPortal(
    <div className="role-algo" dir="rtl" data-agent-role={role}>
      {open && <section className="role-algo-panel" role="region" aria-label={label.title}>
        <header className="role-algo-header">
          <div><strong>{label.title}</strong><small>{busy ? "جاري تجهيز الإجابة…" : "مساعد WeMath"}</small></div>
          <button className="role-algo-close" type="button" aria-label="إغلاق المحادثة" onClick={close}>×</button>
        </header>
        <div className="role-algo-messages" ref={conversation} role="log" aria-live="polite">
          {!turns.length && <div className="role-algo-welcome">
            <strong>{label.intro}</strong>
            {label.suggestions.map(suggestion => <button key={suggestion} type="button" disabled={busy} onClick={() => { setMessage(suggestion); composer.current?.focus(); }}>{suggestion}</button>)}
          </div>}
          {turns.map((turn, index) => <article key={index} className="role-algo-turn">
            <p className="role-algo-user" dir="auto"><strong>أنت</strong>{turn.message}</p>
            <div className="role-algo-answer"><strong>Algo</strong>{turn.studyPlan ? <StudyPlanCard plan={turn.studyPlan} role={role} contextPath={contextPath} onOpen={close} fallback={<AlgoAnswer text={turn.reply} />} /> : <AlgoAnswer text={turn.reply} />}<NavigationAction turn={turn} role={role} contextPath={contextPath} onOpen={close} /></div>
          </article>)}
          {busy && <p className="role-algo-wait">Algo يفكّر…</p>}
        </div>
        <form className="role-algo-compose" onSubmit={submit}>
          <textarea dir="auto" ref={composer} aria-label="اكتب سؤالك" placeholder="اكتب سؤالك هنا" rows={2} maxLength={2000} required disabled={busy} value={message} onChange={event => setMessage(event.target.value)} />
          <button type="submit" disabled={busy || !message.trim()}>إرسال</button>
        </form>
        {error && <p className="role-algo-error" role="alert">{error}</p>}
        <small className="role-algo-note">{role === "teacher" ? "مقترحات Algo مسودات. راجعها قبل النشر ولا ترسل بيانات الطلاب." : "قد يخطئ Algo. لا تشارك معلومات شخصية أو كلمات مرور."}</small>
      </section>}
      <div className="role-algo-launcher" data-open={open}>
        <AlgoMascot mascotRef={mascot} mood={mood} hasTurns={turns.length > 0}
          buttonLabel={open ? "إغلاق مساعد Algo" : "فتح مساعد Algo"} expanded={open}
          onActivate={() => { if (open) close(); else { poke(); setOpen(true); } }} />
      </div>
    </div>, document.body
  );
}
