export default function AlgoMascot({ busy, hasTurns }) {
  return (
    <aside className="platform-ai-mascot" aria-label="شخصية Algo">
      <div className="platform-ai-mascot-bubble" aria-live="polite">
        {busy ? "عم بفكّر..." : hasTurns ? "حلو! كمل، أنا معك ✨" : "أهلاً! أنا Algo 👋"}
      </div>
      <svg className="algo-mascot-art" viewBox="0 0 240 320" role="img" aria-label="روبوت Algo اللطيف">
        <defs>
          <linearGradient id="algo-shell" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fffdf7"/><stop offset="1" stopColor="#e8d5bc"/></linearGradient>
          <linearGradient id="algo-orange" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#ffb14e"/><stop offset="1" stopColor="#ed6b1d"/></linearGradient>
          <linearGradient id="algo-screen" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#242638"/><stop offset="1" stopColor="#090d1b"/></linearGradient>
        </defs>
        <ellipse cx="120" cy="305" rx="68" ry="9" fill="#68472f" opacity=".16"/>
        <g className="algo-mascot-body">
          <path d="M96 225l-9 45q-8 23 8 27h18q10-8 5-22l10-42m17-8l14 46q8 22-8 27h-18q-10-8-5-22l-11-43" fill="#39333b"/>
          <path d="M82 270q22-10 42 4l-2 24q-24 13-49 0-9-15 9-28m61 4q21-14 42-4 18 13 9 28-25 13-49 0z" fill="url(#algo-shell)" stroke="#b7a48e" strokeWidth="3"/>
          <path d="M74 291q26 10 50 1v11q-25 12-53 0zm69 1q25 9 51-1l4 12q-28 12-53 0z" fill="url(#algo-orange)"/>
          <path d="M91 281h20m39 0h20" stroke="#9ceaff" strokeWidth="4" strokeLinecap="round"/>
          <path d="M76 174l-30 49m118-49 32 44" stroke="#39333b" strokeWidth="24" strokeLinecap="round"/>
          <path d="M76 174l-30 49m118-49 32 44" stroke="url(#algo-shell)" strokeWidth="16" strokeLinecap="round"/>
          <circle cx="44" cy="228" r="14" fill="url(#algo-orange)"/><circle cx="197" cy="226" r="14" fill="url(#algo-orange)"/>
          <path d="M76 153q44-22 88 0l12 95q-56 29-112 0z" fill="url(#algo-shell)" stroke="#b7a48e" strokeWidth="3"/>
          <path d="M74 231q46 18 104 0l-2 17q-56 29-112 0z" fill="#39333b"/>
          <circle cx="120" cy="198" r="21" fill="url(#algo-orange)"/><circle cx="120" cy="198" r="13" fill="#fff1b0"/>
        </g>
        <g className="algo-mascot-head">
          <path d="M120 35V17" stroke="#39333b" strokeWidth="8" strokeLinecap="round"/><circle cx="120" cy="13" r="11" fill="url(#algo-orange)"/>
          <rect x="18" y="83" width="32" height="68" rx="15" fill="#39333b"/><rect x="23" y="91" width="24" height="52" rx="12" fill="url(#algo-orange)"/>
          <rect x="190" y="83" width="32" height="68" rx="15" fill="#39333b"/><rect x="193" y="91" width="24" height="52" rx="12" fill="url(#algo-orange)"/>
          <rect x="34" y="35" width="172" height="151" rx="52" fill="url(#algo-shell)" stroke="#b7a48e" strokeWidth="3"/>
          <path d="M59 52q61-30 122 0l9 84q-70 43-140 0z" fill="url(#algo-screen)"/>
          <path d="M78 77q12-10 24 0m37 0q12-10 24 0" stroke="#ffbd56" strokeWidth="5" fill="none" strokeLinecap="round"/>
          <ellipse cx="87" cy="105" rx="13" ry="18" fill="#fff"/><ellipse cx="153" cy="105" rx="13" ry="18" fill="#fff"/>
          <ellipse cx="90" cy="108" rx="8" ry="13" fill="#101522"/><ellipse cx="150" cy="108" rx="8" ry="13" fill="#101522"/>
          <circle cx="94" cy="101" r="3.5" fill="#fff"/><circle cx="154" cy="101" r="3.5" fill="#fff"/>
          <path d="M104 137q16 15 32 0" stroke="#ff9462" strokeWidth="7" fill="none" strokeLinecap="round"/><path d="M105 136q15 9 30 0" stroke="#fff" strokeWidth="2.5" fill="none" strokeLinecap="round"/>
          <path d="M61 45q59-24 118 0" stroke="#fff" strokeWidth="5" fill="none" opacity=".8" strokeLinecap="round"/>
        </g>
      </svg>
      <span className="platform-ai-mascot-caption">رفيقك الذكي في WeMath</span>
    </aside>
  );
}
