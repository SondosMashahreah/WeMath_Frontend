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

import { selectedResource } from "../src/features/platform/domain/agentContext.js";
test("resource selection supports verified lesson route shapes and game keys", () => {
  const base = "/books/book1/units/u/lessons/l/activities/";
  assert.equal(selectedResource("/student"+base+"game", "?resource=teacher-game-12&token=secret"), "teacher-game-12");
  assert.equal(selectedResource("/student"+base+"film", "?resource=42"), "42");
  assert.equal(selectedResource("/student"+base+"worksheet", "?resource=teacher-game-12"), undefined);
  assert.equal(selectedResource("/parent/children/8/curriculum"+base+"activity", "?resource=resource"), "resource");
  assert.equal(selectedResource("/teachers/curriculum/grades/1"+base+"plan", "?resource=12"), "12");
  assert.equal(selectedResource("/student/activities/game", "?resource=42"), undefined);
});
