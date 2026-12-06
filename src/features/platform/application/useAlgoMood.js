import { useCallback, useEffect, useRef, useState } from "react";

const REACTION_MS = 3600;
const JUMP_MS = 950;
const WALK_MS = 3400;

// حالة Algo الحالية مشتقة من حالة المحادثة الفعلية:
// busy -> thinking | رد نعم/لا -> yes/no | ضغطة -> jump ثم walk | غير ذلك idle
export function useAlgoMood(busy) {
  const [reaction, setReaction] = useState(null);
  const [action, setAction] = useState(null);
  const timers = useRef([]);

  const later = useCallback((fn, ms) => { timers.current.push(setTimeout(fn, ms)); }, []);
  const clearTimers = useCallback(() => { timers.current.forEach(clearTimeout); timers.current = []; }, []);
  useEffect(() => clearTimers, [clearTimers]);

  const react = useCallback(verdict => {
    if (verdict !== "yes" && verdict !== "no") return;
    clearTimers();
    setAction(null);
    setReaction(verdict);
    later(() => setReaction(null), REACTION_MS);
  }, [clearTimers, later]);

  const poke = useCallback(() => {
    if (busy) return;
    clearTimers();
    setReaction(null);
    setAction("jump");
    later(() => setAction("walk"), JUMP_MS);
    later(() => setAction(null), JUMP_MS + WALK_MS);
  }, [busy, clearTimers, later]);

  const mood = busy ? "thinking" : reaction || action || "idle";
  return { mood, react, poke };
}
