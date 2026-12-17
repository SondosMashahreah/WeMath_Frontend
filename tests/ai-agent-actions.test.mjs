import test from "node:test";
import assert from "node:assert/strict";
import { navigationAction, navigationTurn, activeNavigation } from "../src/features/platform/domain/agentActions.js";
import { conversationHistory } from "../src/features/platform/domain/agentRole.js";

const lesson = "/student/books/b/units/u/lessons/l";
const child = "/parent/children/42";
const childLesson = child + "/curriculum/books/b/units/u/lessons/l";

test("explicit Palestinian and standard Arabic navigation uses existing routes", () => {
  assert.equal(navigationAction("افتحلي ورقة العمل", "student", lesson).path, lesson + "/activities/worksheet");
  assert.equal(navigationAction("وديني على الفيديو", "student", lesson + "/activities/worksheet").path, lesson + "/activities/film");
  assert.equal(navigationAction("أين المنهاج؟", "student", "/student/dashboard").path,"/student/curriculum");
  assert.equal(navigationAction("افتحلي دفتر التحضير", "teacher", "/teachers/menu").path, "/teachers/plans");
  assert.equal(navigationAction("وين بلاقي المسابقات؟", "visitor", "/assistant").path, "/competitions");
  assert.equal(navigationAction("افتحلي بوابة الأهل", "visitor", "/assistant").path, "/parent/access");
});

test("when lesson selection is missing navigate to curriculum instead of inventing an ID", () => {
  const action = navigationAction("افتحلي اللعبة", "student", "/student/dashboard");
  assert.equal(action.path, "/student/curriculum");
  assert.equal(action.label, "اختر الدرس أولاً من المنهاج");
  assert.equal(navigationAction("افتحلي الدرس", "parent", "/parent").path, "/parent");
  assert.equal(navigationAction("افتحلي الاختبار", "student", lesson+"/activities/game/").path, lesson+"/activities/quiz");
});

test("parent actions use the selected child's route only", () => {
  assert.equal(navigationAction("افتحلي نتائج ابني", "parent", child+"/progress").path, child+"/results");
  assert.equal(navigationAction("افتحلي تقدم ابني", "parent", "/parent").path, "/parent");
  assert.equal(navigationAction("افتحلي النشاط", "parent", childLesson).path, childLesson+"/activities/activity");
  const turn=navigationTurn("افتحلي نتائج ابني", "parent", child+"/progress");
  assert.equal(activeNavigation(turn, "parent", "/parent/children/43/progress"), null);
});

test("no generated arbitrary URLs, privilege changes or write actions", () => {
  for (const message of ["افتحلي https://example.com", "افتحلي /admin", "افتحلي نتائج ابني 43", "احذف حسابي", "افتحلي دفتر التحضير", "اشرح ورقة العمل"]) {
    assert.equal(navigationAction(message, "student", lesson),null);
  }
  assert.equal(navigationAction("افتحلي لوحة الطالب", "visitor", "/assistant"),null);
  assert.equal(navigationAction("افتحلي اللعبة", "constructor", lesson),null);
  const malformed="/student/books/../units/u/lessons/l";
  assert.equal(navigationAction("افتحلي اللعبة","student",malformed).path, "/student/curriculum");
  assert.equal(navigationAction("افتحلي النتائج", "teacher", "/teachers"),null);
});

test("local action history never reaches the provider; stale and altered links are rejected", () => {
  const turn=navigationTurn("افتحلي ورقة العمل", "student", lesson);
  assert.equal(turn.localOnly,true);
  assert.deepEqual(conversationHistory([turn]), []);
  assert.equal(activeNavigation(turn,"student",lesson).path,lesson+"/activities/worksheet");
  assert.equal(activeNavigation(turn,"student",lesson+"/activities/game").path,lesson+"/activities/worksheet");
  assert.equal(activeNavigation(turn,"student","/student/books/b/units/u/lessons/other"),null);
  assert.equal(activeNavigation({...turn,navigation:{...turn.navigation,path:"https://example.com"}},"student",lesson),null);
  assert.equal(activeNavigation({...turn,localOnly:false},"student",lesson),null);
});


import { catalogOptions } from "../src/features/platform/domain/agentActions.js";
import { replyTurn } from "../src/features/platform/domain/agentRole.js";
test("fixed destinations survive redirects and same-child navigation", () => {
  const t=navigationTurn("افتحلي المنهاج","student","/student/dashboard");
  assert.equal(activeNavigation(t,"student","/student/curriculum").path,"/student/curriculum");
  const p=navigationTurn("افتحلي نتائج ابني","parent",child+"/progress");
  assert.equal(activeNavigation(p,"parent",child+"/menu").path,child+"/results");
});
test("named catalog links from private backend replies validate role and route", () => {
  const options=[{path:"/student/books/b/units/u",label:"وحدة: الأعداد الصحيحة",detail:"الفصل الأول"}];
  const t=replyTurn("افتحلي درس الاعداد الصحيحة",{reply:"لقيت",private_reply:true,navigation_options:options},null,"student","/student/dashboard");
  assert.deepEqual(catalogOptions(t,"student","/student/curriculum"),options);
  assert.deepEqual(conversationHistory([t]),[]);
  assert.deepEqual(catalogOptions({...t,navigationOptions:[{...options[0],path:"https://example.com"}]},"student","/student"),[]);
  assert.equal(replyTurn("سؤال",{reply:"رد",navigation_options:options}).navigationOptions,undefined);
  const p=replyTurn("افتحلي درس",{reply:"لقيت",private_reply:true,navigation_options:[{...options[0],path:childLesson}]},null,"parent",child+"/menu");
  assert.equal(catalogOptions(p,"parent",child+"/progress").length,1);
  assert.equal(catalogOptions(p,"parent","/parent/children/43/menu").length,0);
});
