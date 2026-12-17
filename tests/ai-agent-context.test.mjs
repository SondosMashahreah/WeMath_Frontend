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
