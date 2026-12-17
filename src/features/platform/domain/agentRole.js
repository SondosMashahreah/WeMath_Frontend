const endpoints = Object.freeze({
  visitor: "/api/ai/chat",
  student: "/api/ai/student/chat",
  teacher: "/api/ai/teacher/chat",
  parent: "/api/ai/parent/chat",
});

export const agentLabels = Object.freeze({
  student: { title: "Algo • مساعد الطالب", intro: "كيف أقدر أساعدك في الرياضيات؟", suggestions: ["اشرح لي جمع الكسور", "شو تقدمي الدراسي؟", "شو لازم أراجع؟", "اعمللي خطة دراسة", "افتحلي المنهاج"] },
  teacher: { title: "Algo • مساعد المعلّم", intro: "خلّينا نجهّز أفكارًا لدروس الرياضيات.", suggestions: ["اقترح نشاطًا صفيًا عن الكسور", "ساعدني في إعداد ورقة عمل", "افتحلي دفتر التحضير"] },
  parent: { title: "Algo • مساعد الأهل", intro: "كيف أقدر أساعدك في متابعة تعلّم أبنائك؟", suggestions: ["شو تقدم ابني؟", "اعمللي خطة لابني", "كيف أساعد طفلي في الرياضيات؟", "افتحلي نتائج ابني"] },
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

// Private learning replies are rendered in chat but never copied to provider history.
export function replyTurn(message, result, verdict, role, contextPath) {
  return { message, reply: result.reply, verdict, localOnly: result.private_reply === true,
    ...(result.private_reply === true && result.study_plan ? { studyPlan: result.study_plan } : {}),
    ...(result.private_reply === true && Array.isArray(result.navigation_options) && result.navigation_options.length
      ? { navigationOptions: result.navigation_options, navigationOrigin: { role, from: contextPath || "" } } : {}) };
}
