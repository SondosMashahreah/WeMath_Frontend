const endpoints = Object.freeze({
  visitor: "/api/ai/chat",
  student: "/api/ai/student/chat",
  teacher: "/api/ai/teacher/chat",
  parent: "/api/ai/parent/chat",
});

export const agentLabels = Object.freeze({
  student: { title: "Algo • مساعد الطالب", intro: "كيف أقدر أساعدك في الرياضيات؟", suggestions: ["اشرح لي جمع الكسور", "كيف أفتح الأنشطة التعليمية؟"] },
  teacher: { title: "Algo • مساعد المعلّم", intro: "خلّينا نجهّز أفكارًا لدروس الرياضيات.", suggestions: ["اقترح نشاطًا صفيًا عن الكسور", "ساعدني في إعداد ورقة عمل"] },
  parent: { title: "Algo • مساعد الأهل", intro: "كيف أقدر أساعدك في متابعة تعلّم أبنائك؟", suggestions: ["كيف أتابع تقدّم ابني؟", "كيف أساعد طفلي في الرياضيات؟"] },
});

export function agentEndpoint(role) {
  if (!Object.hasOwn(endpoints, role)) throw new Error("Unknown AI agent role");
  return endpoints[role];
}

export function conversationHistory(turns) {
  return turns.filter(turn => !turn.localOnly).slice(-5).flatMap(turn => [
    { role: "user", content: turn.message.trim().slice(0, 1500) },
    { role: "assistant", content: turn.reply.trim().slice(0, 1500) },
  ]).filter(turn => turn.content);
}
