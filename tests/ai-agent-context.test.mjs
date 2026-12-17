import test from "node:test";
import assert from "node:assert/strict";
import { parentChatScope } from "../src/features/platform/domain/agentContext.js";

test("parent scope stays within child routes, resets for another child or parent home", () => {
  assert.equal(parentChatScope("/parent/children/12"), "child:12");
  assert.equal(parentChatScope("/parent/children/12/curriculum/books/book1"), "child:12");
  assert.notEqual(parentChatScope("/parent/children/13/progress"), parentChatScope("/parent/children/12"));
  assert.equal(parentChatScope("/parent/menu"), "parent");
  assert.equal(parentChatScope("/parent/children/12evil"), "parent");
});

import { selectedWorksheet, ownNameReply } from "../src/features/platform/domain/agentContext.js";
import { conversationHistory } from "../src/features/platform/domain/agentRole.js";

test("worksheet selection is limited to the student's worksheet route", () => {
  assert.equal(selectedWorksheet("/student/books/book1/units/unit1/lessons/l1/activities/worksheet", "?resource=12&secret=x"), "12");
  assert.equal(selectedWorksheet("/student/books/book1", "?resource=12"), undefined);
  assert.equal(selectedWorksheet("/student/books/book1/activities/worksheet", "?resource=abc"), undefined);
});
test("own-name responses remain in local UI and out of provider history", () => {
  assert.equal(ownNameReply("مين أنا شو اسمي؟", "سندس"), "اسمك سندس.");
  assert.equal(ownNameReply("شو اسم صاحبي؟", "سندس"), null);
  assert.deepEqual(conversationHistory([{message:"شو اسمي",reply:"اسمك سندس.",localOnly:true}]), []);
});
