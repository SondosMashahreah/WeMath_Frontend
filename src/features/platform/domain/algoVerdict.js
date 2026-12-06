// يحدّد إذا كان رد Algo "نعم" أو "لا" بناءً على أول كلمة في الرد،
// وبفضّل قيمة verdict القادمة من الخادم (yes | no) إذا كانت موجودة.
const YES = new Set(["نعم", "أجل", "اجل", "ايوه", "أيوه", "ايوا", "أيوا", "آه", "طبعا", "طبعاً", "أكيد", "اكيد", "بالتأكيد", "صحيح", "بالضبط", "yes", "yep", "sure", "correct"]);
const NO = new Set(["لا", "لأ", "لاء", "كلا", "no", "nope"]);
const NO_PHRASES = ["غير صحيح", "مش صحيح", "مش هيك", "ليس صحيحا", "ليس صحيحاً"];

const clean = text => String(text || "")
  .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
  .replace(/^[^\p{L}]+/u, "")
  .trim()
  .toLowerCase();

export function detectVerdict(reply, serverVerdict) {
  if (serverVerdict === "yes" || serverVerdict === "no") return serverVerdict;
  const text = clean(reply);
  if (!text) return null;
  if (NO_PHRASES.some(phrase => text.startsWith(phrase))) return "no";
  const first = text.split(/[^\p{L}]+/u)[0];
  if (YES.has(first)) return "yes";
  if (NO.has(first)) return "no";
  return null;
}
