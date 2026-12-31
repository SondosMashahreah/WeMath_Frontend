import test from "node:test";
import assert from "node:assert/strict";
import { validateStudyPlan, safeLessonPath } from "../src/features/platform/domain/studyPlan.js";
import { replyTurn, conversationHistory } from "../src/features/platform/domain/agentRole.js";
const student="/student/books/b/units/u/lessons/l";
const parent="/parent/children/5/curriculum/books/b/units/u/lessons/l";
const plan={minutes:15,steps:[{kind:"review",title:"جمع",reason:"نتيجة تدريب",instruction:"راجع",path:student,minutes:15}]};
test("only safe internal lesson links in matching active role/child are accepted",()=>{
  assert.ok(validateStudyPlan(plan,"student","/student/dashboard"));
  assert.equal(safeLessonPath(parent,"parent","/parent/children/5/progress"),false);
  assert.equal(safeLessonPath(parent,"parent","/parent/children/7/progress"),false);
  for (const path of ["https://example.com", "//example.com","/student/books/b/units/u/lessons/..", student+"?secret=1",student+"/activities/quiz"]) {
    assert.equal(safeLessonPath(path,"student","/student"),false);
  }
  assert.equal(validateStudyPlan({...plan,minutes:20},"student","/student"),null);
  assert.equal(validateStudyPlan({...plan,steps:[...plan.steps,...plan.steps]},"student","/student"),null);
});
test("structured study plan is accepted only from private response and never included in model history",()=>{
  const response={reply:"خطة شخصية",study_plan:plan};
  assert.equal(replyTurn("خطة",response).studyPlan,undefined);
  const turn=replyTurn("اعمللي خطة",{...response,private_reply:true});
  assert.equal(turn.studyPlan,plan);
  assert.deepEqual(conversationHistory([turn]),[]);
});
