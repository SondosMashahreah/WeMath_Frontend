import { parentChatScope } from "./agentContext.js";
import { safeLessonPath } from "./studyPlan.js";

// Navigation only. All destinations are fixed routes or derived from the
// existing validated lesson route. Never accept a URL from the user/model.
function normalize(value) {
  return value.trim().replace(/[أإآ]/g, "ا").replace(/ى/g, "ي")
    .replace(/[\u064B-\u065F\u0670]/g, "").replace(/ـ/g, "")
    .replace(/[؟?!،.]+$/g, "").replace(/\s+/g, " ");
}
const COMMAND = /^(?:(?:ممكن|لو سمحت) )?(?:افتح(?:لي)?|فرجيني|وديني(?: (?:علي|ع))?|خذني(?: الي)?|روح(?: (?:علي|ع))?|اذهب الي|وين(?: بلاقي)?|اين)\s+(.+)$/;

const COMMON = [
  [/^(?:الرئيسية|الصفحة الرئيسية)$/, "/", "الصفحة الرئيسية"],
  [/^(?:المسابقات|مسابقات)$/, "/competitions", "المسابقات"],
  [/^(?:المبادرات|قصص النجاح)$/, "/initiatives", "المبادرات"],
  [/^(?:الورش|الورشات|ورش العمل)$/, "/workshops", "الورش"],
];

const DESTINATIONS = {
  visitor: [
    [/^(?:تسجيل دخول الطالب|تسجيل الدخول كطالب|دخول الطالب|بوابة الطالب)$/, "/student/login", "دخول الطالب"],
    [/^(?:تسجيل دخول المعلم|تسجيل الدخول كمعلم|دخول المعلم|بوابة المعلم)$/, "/teachers/login", "دخول المعلم"],
    [/^(?:تسجيل دخول الاهل|تسجيل الدخول كولي امر|دخول الاهل|بوابة الاهل)$/, "/parent/access", "بوابة الأهل"],
    [/^(?:تسجيل طالب|انشاء حساب طالب)$/, "/student/register", "تسجيل طالب"],
    [/^(?:تسجيل معلم|انشاء حساب معلم)$/, "/teachers/register", "تسجيل معلم"],
    [/^(?:تسجيل الاهل|انشاء حساب ولي امر)$/, "/parent/register", "تسجيل ولي أمر"],
  ],
  student: [
    [/^(?:لوحة (?:الطالب|التقدم)|تقدمي|تقدمي الدراسي)$/, "/student/dashboard", "لوحة الطالب"],
    [/^(?:المنهاج|الكتب|الدروس)$/, "/student/curriculum", "المنهاج"],
    [/^(?:حسابي|ملفي الدراسي)$/, "/student/account", "حساب الطالب"],
  ],
  teacher: [
    [/^(?:دفتر التحضير|التحضير)$/, "/teachers/plans", "دفتر التحضير"],
    [/^(?:الاختبارات|التقييمات|بنك الاختبارات)$/, "/teachers/assessments", "التقييمات"],
    [/^(?:الالعاب|العاب)$/, "/teachers/games", "الألعاب"],
    [/^(?:الصفوف|لوحة المعلم)$/, "/teachers", "لوحة المعلم"],
    [/^(?:المنهاج|الدروس)$/, "/teachers/curriculum", "منهاج المعلم"],
    [/^(?:الورش|الورشات|ورش العمل)$/, "/teachers/workshops", "ورش المعلم"],
    [/^(?:حسابي|حساب المعلم)$/, "/teachers/account", "حساب المعلم"],
  ],
  parent: [
    [/^(?:الابناء|اولادي|حسابات الابناء|لوحة الاهل)$/, "/parent", "حسابات الأبناء"],
    [/^(?:حسابي|حساب الاهل)$/, "/parent/account", "حساب ولي الأمر"],
    [/^(?:ربط حساب ابن|ربط حساب ابني)$/, "/parent/children/link", "ربط حساب ابن"],
  ],
};
const CHILD_ROUTES = [
  [/^(?:تقدم ابني|تقدم ابنتي|التقدم|لوحة التقدم)$/, "progress", "تقدم الابن"],
  [/^(?:نتائج ابني|نتائج ابنتي|النتائج)$/, "results", "نتائج الابن"],
  [/^(?:منهاج ابني|منهاج ابنتي|المنهاج)$/, "curriculum", "منهاج الابن"],
];
const ACTIVITIES = [
  [/^(?:ورقة العمل|ورقة عمل)$/, "worksheet", "ورقة العمل"],
  [/^(?:النشاط الصفي|نشاط صفي)$/, "class_activity", "النشاط الصفي"],
  [/^(?:النشاط|نشاط)$/, "activity", "النشاط"],
  [/^(?:الفيديو|فيديو|الفلم|الفيلم)$/, "film", "الفيديو"],
  [/^(?:القصة|قصة)$/, "story_video", "القصة"],
  [/^(?:اللعبة|لعبة|الالعاب)$/, "game", "اللعبة"],
  [/^(?:الاختبار|اختبار)$/, "quiz", "الاختبار"],
];

export function navigationAction(message, role, pathname = "") {
  if (typeof message !== "string" || !Object.hasOwn(DESTINATIONS, role)) return null;
  const target = COMMAND.exec(normalize(message))?.[1];
  if (!target) return null;
  for (const [pattern, path, label] of [...DESTINATIONS[role], ...COMMON]) {
    if (pattern.test(target)) return { path, label };
  }

  const scope = parentChatScope(pathname);
  const childRoot = scope.startsWith("child:") ? "/parent/children/" + scope.slice(6) : null;
  if (role === "parent") {
    const entry = CHILD_ROUTES.find(([pattern]) => pattern.test(target));
    if (entry) {
      if (!childRoot) return { path: "/parent", label: "اختيار الابن أولاً" };
      return { path: childRoot + "/" + entry[1], label: entry[2] };
    }
  }

  if (role === "student" || role === "parent") {
    const base = pathname.replace(/\/$/, "").replace(/\/activities\/[^/]+$/, "");
    const current = safeLessonPath(base, role, pathname);
    const activity = ACTIVITIES.find(([pattern]) => pattern.test(target));
    const lesson = /^(?:الدرس|الدرس الحالي)$/.test(target);
    if (current && lesson) return { path: base, label: "الدرس الحالي" };
    if (current && activity) return { path: base + "/activities/" + activity[1], label: activity[2] };
    if (lesson || activity) {
      if (role === "parent" && !childRoot) return { path: "/parent", label: "اختيار الابن أولاً" };
      return { path: role === "student" ? "/student/curriculum" : childRoot + "/curriculum", label: "اختر الدرس أولاً من المنهاج" };
    }
  }
  return null;
}

export function navigationTurn(message, role, pathname) {
  const action = navigationAction(message, role, pathname);
  if (!action) return null;
  return { message, reply: "اضغط على الزر للانتقال إلى الصفحة.", localOnly: true,
    navigation: { ...action, from: pathname } };
}

// Recompute the destination at render time; reject stale context or tampering.
// This is a UI allow-list, not a substitute for backend authorization.
export function activeNavigation(turn, role, pathname) {
  if (turn?.localOnly !== true || turn.navigation?.from !== pathname) return null;
  const expected = navigationAction(turn.message, role, pathname);
  return expected && expected.path === turn.navigation.path && expected.label === turn.navigation.label
    ? expected : null;
}
