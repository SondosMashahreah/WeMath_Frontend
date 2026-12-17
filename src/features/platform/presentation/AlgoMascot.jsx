const BUBBLE = {
  idle: (hasTurns) => (hasTurns ? "حلو! كمل، أنا معك ✨" : "أهلاً! أنا Algo 👋"),
  thinking: () => "عم بفكّر... 🤔",
  yes: () => "أكيد! صح 👍",
  no: () => "لا، مش هيك 🙅",
  jump: () => "هوب! 🤸",
  walk: () => "يلا نتمشى 🚶",
};

function Leg({ x, side }) {
  return (
    <g className={`algo-leg algo-leg-${side}`} style={{ transformOrigin: `${x}px 226px` }}>
      <rect x={x - 9} y="222" width="18" height="42" rx="9" fill="url(#algo-shell)" stroke="#c9b59c" strokeWidth="2" />
      <circle cx={x} cy="263" r="8.5" fill="#39333b" />
      <circle cx={x} cy="263" r="4" fill="url(#algo-orange)" />
      <rect x={x - 8} y="266" width="16" height="32" rx="8" fill="url(#algo-shell)" stroke="#c9b59c" strokeWidth="2" />
      <path d={`M${x - 21} 319q-2-19 14-23h20q11 4 8 23z`} fill="url(#algo-orange)" />
      <path d={`M${x - 22} 319h44`} stroke="#39333b" strokeWidth="5" strokeLinecap="round" />
      <ellipse cx={x - 4} cy="303" rx="9" ry="3" fill="#fff" opacity=".5" />
    </g>
  );
}

function Eye({ cx }) {
  return (
    <g className="algo-eye" style={{ transformOrigin: `${cx}px 90px` }}>
      <ellipse cx={cx} cy="90" rx="19" ry="23" fill="#ffb14e" opacity=".22" filter="url(#algo-glow)" />
      <ellipse cx={cx} cy="90" rx="15" ry="19" fill="url(#algo-eye)" />
      <g className="algo-pupil">
        <ellipse cx={cx} cy="93" rx="8" ry="11" fill="#2b1608" />
        <circle cx={cx + 4} cy="86" r="3.8" fill="#fff" />
        <circle cx={cx - 4} cy="98" r="1.8" fill="#fff" opacity=".8" />
      </g>
    </g>
  );
}

export default function AlgoMascot({ mood = "idle", hasTurns, mascotRef, onActivate, buttonLabel = "اضغط على Algo ليقفز ويمشي", expanded }) {
  const text = (BUBBLE[mood] || BUBBLE.idle)(hasTurns);
  return (
    <aside ref={mascotRef} className="platform-ai-mascot" data-mood={mood} aria-label="شخصية Algo">
      <div className="platform-ai-mascot-bubble" aria-live="polite" key={mood}>{text}</div>
      <button type="button" className="algo-mascot-button" onClick={onActivate} aria-label={buttonLabel} aria-expanded={expanded}>
        <div className="algo-mascot-walker">
          <svg className="algo-mascot-art" viewBox="0 0 260 340" role="img" aria-label="روبوت Algo ثلاثي الأبعاد">
            <defs>
              <radialGradient id="algo-shell" cx=".32" cy=".22" r=".95"><stop stopColor="#ffffff" /><stop offset=".55" stopColor="#f6ead8" /><stop offset="1" stopColor="#d3b896" /></radialGradient>
              <radialGradient id="algo-orange" cx=".3" cy=".25" r=".9"><stop stopColor="#ffd592" /><stop offset=".5" stopColor="#f58d34" /><stop offset="1" stopColor="#c4500e" /></radialGradient>
              <linearGradient id="algo-screen" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#2e3050" /><stop offset=".5" stopColor="#141728" /><stop offset="1" stopColor="#05070f" /></linearGradient>
              <radialGradient id="algo-eye" cx=".5" cy=".4" r=".75"><stop stopColor="#fff4d0" /><stop offset=".55" stopColor="#ffc263" /><stop offset="1" stopColor="#f28a35" /></radialGradient>
              <radialGradient id="algo-ground" cx=".5" cy=".5" r=".5"><stop stopColor="#68472f" stopOpacity=".38" /><stop offset="1" stopColor="#68472f" stopOpacity="0" /></radialGradient>
              <filter id="algo-glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="4" /></filter>
            </defs>

            <ellipse className="algo-shadow" cx="130" cy="323" rx="74" ry="10" fill="url(#algo-ground)" />

            <g className="algo-rig">
              <Leg x={105} side="l" />
              <Leg x={155} side="r" />

              <rect x="118" y="146" width="24" height="18" rx="6" fill="#39333b" />
              <path d="M96 156q34-16 68 0l10 62q-44 24-88 0z" fill="url(#algo-shell)" stroke="#c9b59c" strokeWidth="2.5" />
              <path d="M104 164q26-9 52 0" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" opacity=".8" />
              <path d="M86 214q44 20 88 0l1 12q-45 22-90 0z" fill="#39333b" />
              <circle className="algo-core-ring" cx="130" cy="190" r="17" fill="url(#algo-orange)" />
              <circle className="algo-core" cx="130" cy="190" r="9" fill="#fff1b0" />

              {/* الذراع اليسرى */}
              <g className="algo-arm algo-arm-l" style={{ transformOrigin: "90px 172px" }}>
                <path d="M90 172L80 206" stroke="#39333b" strokeWidth="22" strokeLinecap="round" />
                <path d="M90 172L80 206" stroke="#f6ebdb" strokeWidth="15" strokeLinecap="round" />
                <circle cx="90" cy="172" r="13" fill="url(#algo-orange)" />
                <g className="algo-forearm algo-forearm-l" style={{ transformOrigin: "80px 206px" }}>
                  <path d="M80 206L77 244" stroke="#39333b" strokeWidth="20" strokeLinecap="round" />
                  <path d="M80 206L77 244" stroke="#f6ebdb" strokeWidth="13" strokeLinecap="round" />
                  <circle cx="80" cy="206" r="8" fill="url(#algo-orange)" />
                  <circle cx="77" cy="246" r="12" fill="url(#algo-orange)" />
                  <ellipse cx="73" cy="241" rx="4" ry="3" fill="#fff" opacity=".6" />
                </g>
              </g>

              {/* الذراع اليمنى (إشارة نعم / لا) */}
              <g className="algo-arm algo-arm-r" style={{ transformOrigin: "170px 172px" }}>
                <path d="M170 172L180 206" stroke="#39333b" strokeWidth="22" strokeLinecap="round" />
                <path d="M170 172L180 206" stroke="#f6ebdb" strokeWidth="15" strokeLinecap="round" />
                <circle cx="170" cy="172" r="13" fill="url(#algo-orange)" />
                <path d="M180 206L183 244" stroke="#39333b" strokeWidth="20" strokeLinecap="round" />
                <path d="M180 206L183 244" stroke="#f6ebdb" strokeWidth="13" strokeLinecap="round" />
                <circle cx="180" cy="206" r="8" fill="url(#algo-orange)" />
                <g className="algo-hand-r" style={{ transformOrigin: "183px 246px" }}>
                  <rect className="algo-thumb" x="178.5" y="219" width="9" height="19" rx="4.5" fill="url(#algo-orange)" />
                  <g className="algo-fingers" fill="url(#algo-orange)">
                    <rect x="172" y="222" width="5" height="16" rx="2.5" /><rect x="178" y="219" width="5" height="19" rx="2.5" />
                    <rect x="184" y="219" width="5" height="19" rx="2.5" /><rect x="190" y="222" width="5" height="16" rx="2.5" />
                  </g>
                  <circle cx="183" cy="246" r="12" fill="url(#algo-orange)" />
                  <ellipse cx="179" cy="241" rx="4" ry="3" fill="#fff" opacity=".6" />
                </g>
              </g>

              {/* الرأس */}
              <g className="algo-head" style={{ transformOrigin: "130px 160px" }}>
                <path d="M130 38V20" stroke="#39333b" strokeWidth="7" strokeLinecap="round" />
                <circle className="algo-antenna" cx="130" cy="14" r="10" fill="url(#algo-orange)" />
                <circle cx="127" cy="10" r="3" fill="#fff" opacity=".7" />
                <rect x="34" y="82" width="26" height="60" rx="13" fill="#39333b" />
                <rect x="38" y="90" width="17" height="44" rx="8.5" fill="url(#algo-orange)" />
                <rect x="200" y="82" width="26" height="60" rx="13" fill="#39333b" />
                <rect x="205" y="90" width="17" height="44" rx="8.5" fill="url(#algo-orange)" />
                <rect x="50" y="36" width="160" height="126" rx="50" fill="url(#algo-shell)" stroke="#c9b59c" strokeWidth="3" />
                <path d="M72 52q58-24 116 0" stroke="#fff" strokeWidth="6" fill="none" strokeLinecap="round" opacity=".85" />
                <path d="M66 62q64-27 128 0l7 56q-71 34-142 0z" fill="url(#algo-screen)" stroke="#ffb14e" strokeOpacity=".3" strokeWidth="2" />
                <path d="M78 68q36-12 76-4l-4 11q-34-7-68 3z" fill="#fff" opacity=".09" />
                <circle cx="84" cy="112" r="8" fill="#ff8a4c" opacity=".22" /><circle cx="176" cy="112" r="8" fill="#ff8a4c" opacity=".22" />
                <g className="algo-eyes">
                  <Eye cx={102} /><Eye cx={158} />
                </g>
                <path className="algo-brow algo-brow-l" d="M84 64q18-12 34 0" stroke="#ffbd56" strokeWidth="5" fill="none" strokeLinecap="round" />
                <path className="algo-brow algo-brow-r" d="M142 64q18-12 34 0" stroke="#ffbd56" strokeWidth="5" fill="none" strokeLinecap="round" />
                <path className="algo-mouth algo-mouth-idle" d="M114 118q16 13 32 0" stroke="#ff9462" strokeWidth="7" fill="none" strokeLinecap="round" />
                <path className="algo-mouth algo-mouth-yes" d="M110 112q20 24 40 0z" fill="#ff9462" stroke="#ff9462" strokeWidth="4" strokeLinejoin="round" />
                <path className="algo-mouth algo-mouth-no" d="M116 127q14-11 28 0" stroke="#ff9462" strokeWidth="6" fill="none" strokeLinecap="round" />
                <path className="algo-mouth algo-mouth-think" d="M116 122q7-6 14 0t14 0" stroke="#ff9462" strokeWidth="5" fill="none" strokeLinecap="round" />
              </g>
            </g>

            <g className="algo-think-dots" fill="#f28a35">
              <circle cx="206" cy="36" r="4" /><circle cx="219" cy="23" r="5.5" /><circle cx="236" cy="10" r="7" />
            </g>
            <g className="algo-badge algo-badge-yes" style={{ transformOrigin: "240px 116px" }}>
              <circle cx="240" cy="116" r="15" fill="#5fb878" stroke="#fff" strokeWidth="3" />
              <path d="M233 116l5 5 10-11" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </g>
            <g className="algo-badge algo-badge-no" style={{ transformOrigin: "240px 116px" }}>
              <circle cx="240" cy="116" r="15" fill="#e0614f" stroke="#fff" strokeWidth="3" />
              <path d="M234 110l12 12m0-12l-12 12" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
            </g>
          </svg>
        </div>
      </button>
      <span className="platform-ai-mascot-caption">رفيقك الذكي في WeMath</span>
    </aside>
  );
}
