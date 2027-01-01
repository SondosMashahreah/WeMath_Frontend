import {useAccount} from "../../account/application/accountContext.js";
import { useLayoutEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useWeMathAI } from "../application/useWeMathAI.js";
import { useAlgoMood } from "../application/useAlgoMood.js";
import AlgoMascot from "./AlgoMascot.jsx";
import AlgoAnswer from "./AlgoAnswer.jsx";
import NavigationAction from "./NavigationAction.jsx";
import "./algo-mascot.css";

export default function WeMathAIChat() {
  const { profile } = useAccount();
  const student = Boolean(profile?.roles?.includes("student"));
  return <ChatSession key={`${profile?.id ?? "visitor"}:${student}`} student={student} />;
}

function ChatSession({ student }) {
  const { turns, busy, error, send } = useWeMathAI(student ? "student" : "visitor");
  const { mood, react, poke } = useAlgoMood(busy);
  const [message, setMessage] = useState("");
  const location = useLocation();
  const navigate = useNavigate();
  const mascotRef = useRef(null);
  const conversationRef = useRef(null);
  const origin = location.state?.algoOrigin;

  useLayoutEffect(() => {
    const mascot = mascotRef.current;
    if (!mascot || !origin) return;

    const target = mascot.getBoundingClientRect();
    const fromX = origin.left + origin.width / 2 - (target.left + target.width / 2);
    const fromY = origin.top + origin.height / 2 - (target.top + target.height / 2);
    const animation = mascot.animate(
      [
        { opacity: 0.15, transform: `translate(${fromX}px, ${fromY}px) scale(.24) rotate(24deg)` },
        { opacity: 1, transform: `translate(${fromX * .48}px, ${fromY * .48 - 75}px) scale(.82) rotate(-10deg)`, offset: .62 },
        { opacity: 1, transform: "translate(0, 0) scale(1) rotate(0deg)" },
      ],
      { duration: 1050, easing: "cubic-bezier(.18,.82,.22,1)" }
    );
    animation.onfinish = () => {
      mascot.style.transform = "";
      mascot.style.opacity = "";
    };
    return () => animation.cancel();
  }, [origin]);

  useLayoutEffect(() => {
    const node = conversationRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [turns, busy]);

  async function submit(event) {
    event.preventDefault();
    const value = message.trim();
    if (!value || busy) return;
    const turn = await send(value, student ? "/student" : location.pathname);
    if (turn) {
      setMessage("");
      react(turn.verdict);
    }
  }

  return (
    <main className="algo-ai-page" dir="rtl">
      <header className="algo-ai-topbar">
        <button className="algo-ai-back" type="button" onClick={() => navigate("/")}>
          <span aria-hidden="true">→</span> العودة للرئيسية
        </button>
        <button className="algo-ai-back" type="button" onClick={()=>navigate('/assistant/guide')}>دليل الاستخدام</button>
        <div className="algo-ai-brand">
          <span className="algo-ai-brand-mark">A</span>
          <span>WE MATH <small>SMART LEARNING</small></span>
        </div>
      </header>

      <section className="algo-ai-content">
        <div className="algo-ai-heading">
          <span className="algo-ai-eyebrow">رفيقك الذكي في التعلّم</span>
          <h1>اسأل Algo AI</h1>
          <p>أنا Algo، موجود حتى أساعدك. اسألني عن منصة WeMath أو أي شيء بدك تفهمه.</p>
        </div>

        <div className={`algo-ai-workspace${busy ? " is-thinking" : ""}`}>
          <section className="algo-ai-chat-card" aria-label="محادثة Algo">
            <div className="algo-ai-chat-card-head">
              <div className="algo-ai-status-dot" />
              <div><strong>محادثتك مع Algo</strong><small>{busy ? "Algo بجهّز الإجابة..." : "متصل وجاهز لمساعدتك"}</small></div>
            </div>

            <div className="platform-ai-conversation algo-ai-conversation" ref={conversationRef} aria-live="polite">
              {turns.length === 0 && (
                <div className="platform-ai-welcome algo-ai-welcome">
                  <span className="algo-ai-welcome-icon">✦</span>
                  <h3>أهلاً فيك! كيف بقدر أساعدك؟</h3>
                  <p>اكتب سؤالك هون، ومنبلّش سوا خطوة بخطوة.</p>
                  <div className="algo-ai-suggestions">
                    <span>كيف أستخدم WeMath؟</span>
                    <span>وين بلاقي المحتوى التعليمي؟</span>
                  </div>
                </div>
              )}
              {turns.map((turn, index) => (
                <article className="algo-ai-turn" key={index}>
                  <div className="platform-ai-message user"><strong>أنت</strong><p>{turn.message}</p></div>
                  <div className="platform-ai-message assistant"><strong>Algo</strong><AlgoAnswer text={turn.reply} /><NavigationAction turn={turn} role={student ? "student" : "visitor"} contextPath={student ? "/student" : location.pathname} /></div>
                </article>
              ))}
              {busy && <p className="platform-ai-loading">Algo يفكّر شوي... ✨</p>}
            </div>

            <form className="algo-ai-composer" onSubmit={submit}>
              <textarea
                disabled={busy}
                value={message}
                onChange={event => setMessage(event.target.value)}
                placeholder="اكتب سؤالك لـ Algo..."
                maxLength={2000}
                rows={2}
                required
                aria-label="اكتب سؤالك"
              />
              <button type="submit" disabled={busy || !message.trim()} aria-label="إرسال السؤال">
                {busy ? "..." : "إرسال ↑"}
              </button>
              {error && <p role="alert">{error}</p>}
            </form>
            <p className="algo-ai-footnote">قد يخطئ Algo. لا تشارك معلوماتك الشخصية أو كلمات المرور.</p>
          </section>

          <div className="algo-ai-mascot-stage">
            <AlgoMascot mascotRef={mascotRef} mood={mood} onActivate={poke} hasTurns={turns.length > 0} />
          </div>
        </div>
      </section>
    </main>
  );
}
