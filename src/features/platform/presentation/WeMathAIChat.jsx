import { useState } from "react";
import { useWeMathAI } from "../application/useWeMathAI.js";
import PlatformDialog from "./PlatformDialog.jsx";
import AlgoMascot from "./AlgoMascot.jsx";
import "./algo-mascot.css";

export default function WeMathAIChat({ onClose }) {
  const { turns, busy, error, send } = useWeMathAI();
  const [message, setMessage] = useState("");

  async function submit(event) {
    event.preventDefault();
    const value = message.trim();
    if (!value || busy) return;
    if (await send(value)) setMessage("");
  }

  return (
    <PlatformDialog
      title="Algo — مساعد WeMath الذكي"
      subtitle="اسألني عن المنصة وخدماتها ومحتواها التعليمي"
      onClose={onClose}
      wide
    >
      <div className={`platform-ai-scene${busy ? " is-thinking" : ""}`}>
        <div className="platform-ai-chat-panel">
          <div className="platform-ai-conversation" aria-live="polite">
            {turns.length === 0 && (
              <div className="platform-ai-welcome">
                <h3>أهلاً بك في WeMath!</h3>
                <p>أنا Algo، مساعدك الذكي. اسألني عن المنصة أو خدماتها أو محتواها التعليمي.</p>
              </div>
            )}
            {turns.map((turn, index) => (
              <div key={index}>
                <div className="platform-ai-message user">
                  <strong>أنت:</strong><p>{turn.message}</p>
                </div>
                <div className="platform-ai-message assistant">
                  <strong>Algo:</strong><p>{turn.reply}</p>
                </div>
              </div>
            ))}
            {busy && <p className="platform-ai-loading">Algo يفكر...</p>}
          </div>

          <form className="platform-form" onSubmit={submit}>
            <label>
              اكتب سؤالك
              <textarea
                value={message}
                onChange={event => setMessage(event.target.value)}
                placeholder="كيف بقدر أستخدم منصة WeMath؟"
                maxLength={2000}
                rows={3}
                required
              />
            </label>
            {error && <p role="alert">{error}</p>}
            <button className="student-primary-button" disabled={busy || !message.trim()}>
              {busy ? "جاري التفكير..." : "إرسال"}
            </button>
          </form>
        </div>
        <AlgoMascot busy={busy} hasTurns={turns.length > 0} />
      </div>
    </PlatformDialog>
  );
}
