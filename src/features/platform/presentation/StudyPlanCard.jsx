import { Link } from "react-router-dom";
import { validateStudyPlan } from "../domain/studyPlan.js";

const labels = { review: "مراجعة", resume: "إكمال درس", new: "درس جديد", refresh: "تثبيت الفهم" };

export default function StudyPlanCard({ plan, role, contextPath, onOpen, fallback }) {
  const valid = validateStudyPlan(plan, role, contextPath);
  if (!valid) return fallback;
  return <section className="algo-study-plan" aria-label="خطة التعلم المقترحة">
    <div className="algo-plan-header">
      <span>خطة {role === "parent" ? "تعلم ابنك" : "تعلمك"}</span>
      <span className="algo-plan-duration">{valid.minutes} دقيقة</span>
    </div>
    <ol className="algo-plan-steps">
      {valid.steps.map(step => <li key={step.path} className="algo-plan-step">
        <div className="algo-plan-meta"><span>{labels[step.kind]}</span><span>{step.minutes} دقائق</span></div>
        <div className="algo-plan-title">{step.title}</div>
        <div className="algo-plan-reason">{step.reason}</div>
        <div>{step.instruction}</div>
        <Link to={step.path} onClick={onOpen} className="algo-plan-link">افتح الدرس <span aria-hidden="true">←</span></Link>
      </li>)}
    </ol>
    <small>خطة مقترحة تتجدد حسب تقدمك، وليست اختبار إتقان.</small>
  </section>;
}
