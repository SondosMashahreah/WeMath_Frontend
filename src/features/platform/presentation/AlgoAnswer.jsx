import {lazy, Suspense} from 'react';
const Formula = lazy(()=>import('../../../shared/exams/MathText.jsx'));
function MathText({children}){
  return children.includes('$')?<Suspense fallback={children}><Formula>{children}</Formula></Suspense>:children;
}
import "./algo-answer.css";

function inline(text) {
  const normalized = text.replace(/\\\(([\s\S]*?)\\\)/g, (_, formula) => "$" + formula + "$");
  return normalized.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**")
      ? <b key={i}><MathText>{part.slice(2, -2)}</MathText></b>
      : <MathText key={i}>{part}</MathText>);
}

export default function AlgoAnswer({ text }) {
  const value = String(text || "").replace(/\\\[([\s\S]*?)\\\]/g, (_, formula) => "$$" + formula.replace(/\n/g, " ") + "$$");
  return <div className="algo-answer-content">
    {value.split(/\r?\n/).map((line, i) => {
      if (!line.trim()) return <div className="algo-answer-gap" key={i} />;
      if (/^\s*---+\s*$/.test(line)) return <hr key={i} />;
      const heading = /^\s*#{1,6}\s+(.+)$/.exec(line);
      if (heading) return <div key={i} className="algo-answer-heading">{inline(heading[1])}</div>;
      const bullet = /^\s*[-*]\s+(.+)$/.exec(line);
      if (bullet) return <div className="algo-answer-bullet" key={i}>• {inline(bullet[1])}</div>;
      return <div key={i}>{inline(line)}</div>;
    })}
  </div>;
}
