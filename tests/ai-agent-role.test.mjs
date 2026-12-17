import test from "node:test";
import assert from "node:assert/strict";
import { agentEndpoint, agentLabels, conversationHistory } from "../src/features/platform/domain/agentRole.js";

test("agent routes are fixed and separate", () => {
  assert.equal(agentEndpoint("visitor"), "/api/ai/chat");
  for (const role of ["student", "teacher", "parent"]) {
    assert.equal(agentEndpoint(role), `/api/ai/${role}/chat`);
    assert.ok(agentLabels[role].title);
  }
  assert.throws(() => agentEndpoint("admin"));
  assert.throws(() => agentEndpoint("constructor"));
});

test("history respects backend length and turn limits", () => {
  const turns = Array.from({ length: 7 }, (_, index) => ({ message: `${index}` + "a".repeat(2000), reply: "b".repeat(2500) }));
  const history = conversationHistory(turns);
  assert.equal(history.length, 10);
  assert.equal(history[0].content[0], "2");
  assert.ok(history.every(item => item.content.length <= 1500));
  assert.equal(history[1].role, "assistant");
});
