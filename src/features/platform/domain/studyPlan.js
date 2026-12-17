// Study plans are private, server-generated. Never accept model-supplied URLs.
import { parentChatScope } from "./agentContext.js";

const KINDS = new Set(["review", "resume", "new", "refresh"]);
const safePart = part => /^[A-Za-z0-9_.-]{1,120}$/.test(part) && part !== "." && part !== "..";

export function safeLessonPath(path, role, contextPath) {
  if (typeof path !== "string") return false;
  const scope = parentChatScope(contextPath || "");
  const prefix = role === "student" ? "/student" :
    role === "parent" && scope.startsWith("child:") ? "/parent/children/" + scope.slice(6) + "/curriculum" : null;
  if (!prefix || !path.startsWith(prefix + "/")) return false;
  const pieces = path.slice(prefix.length + 1).split("/");
  return pieces.length === 6 && pieces[0] === "books" && pieces[2] === "units" &&
    pieces[4] === "lessons" && [pieces[1], pieces[3], pieces[5]].every(safePart);
}

export function validateStudyPlan(plan, role, contextPath) {
  if (!plan || !Number.isInteger(plan.minutes) || plan.minutes < 5 || plan.minutes > 60 ||
      !Array.isArray(plan.steps) || plan.steps.length < 1 || plan.steps.length > 3) return null;
  const seen = new Set();
  let total = 0;
  for (const step of plan.steps) {
    if (!step || !KINDS.has(step.kind) || !safeLessonPath(step.path, role, contextPath) ||
        seen.has(step.path) || !Number.isInteger(step.minutes) || step.minutes < 5 ||
        ![step.title, step.reason, step.instruction].every(value => typeof value === "string" && value.length > 0 && value.length <= 500)) return null;
    seen.add(step.path);
    total += step.minutes;
  }
  return total === plan.minutes ? plan : null;
}
