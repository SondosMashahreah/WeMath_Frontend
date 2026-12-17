import { useEffect, useRef, useState } from "react";
import { detectVerdict } from "../domain/algoVerdict.js";
import { apiRequest } from "../../../shared/api/client.js";
import { request as teacherRequest } from "../infrastructure/client.js";
import { ownNameReply } from "../domain/agentContext.js";
import { navigationTurn } from "../domain/agentActions.js";
import { agentEndpoint, conversationHistory, replyTurn } from "../domain/agentRole.js";

export function useWeMathAI(role = "visitor") {
  const [turns, setTurns] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef(null);

  useEffect(() => () => pending.current?.abort(), []);

  async function send(message, contextPath, resourceKey, accountName) {
    const value = message.trim();
    if (!value || pending.current) return false;

    const navigation = navigationTurn(value, role, contextPath || "");
    if (navigation) {
      setTurns(previous => [...previous, navigation].slice(-5));
      setError("");
      return navigation;
    }

    const local = role !== "visitor" && ownNameReply(value, accountName);
    if (local) {
      const turn = { message: value, reply: local, localOnly: true };
      setTurns(previous => [...previous, turn].slice(-5));
      setError("");
      return turn;
    }

    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    setError("");

    const endpoint = agentEndpoint(role);
    const options = {
      method: "POST",
      body: { message: value, history: conversationHistory(turns), ...(contextPath ? { context_path: contextPath } : {}), ...(resourceKey ? { resource_key: resourceKey } : {}) },
      signal: controller.signal,
    };

    try {
      const result = role === "teacher"
        ? await teacherRequest(endpoint, { ...options, teacher: true })
        : await apiRequest(endpoint, { ...options, auth: role !== "visitor" });
      if (controller.signal.aborted) return false;
      if (typeof result?.reply !== "string" || !result.reply.trim()) {
        throw new Error("لم يصل رد صالح من Algo. حاول مرة أخرى.");
      }
      const turn = replyTurn(value, result, detectVerdict(result.reply, result.verdict), role, contextPath);
      setTurns(previous => [...previous, turn].slice(-5));
      return turn;
    } catch (failure) {
      if (!controller.signal.aborted) setError(failure.message);
      return false;
    } finally {
      if (pending.current === controller) {
        pending.current = null;
        if (!controller.signal.aborted) setBusy(false);
      }
    }
  }

  return { turns, busy, error, send };
}
