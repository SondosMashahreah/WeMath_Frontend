
import { useState } from "react";
import { apiRequest } from "../../../shared/api/client.js";

export function useWeMathAI() {
  const [turns, setTurns] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function send(message) {
    if (!message.trim() || busy) return false;

    setBusy(true);
    setError("");

    const history = turns.flatMap(turn => [
      {
        role: "user",
        content: turn.message,
      },
      {
        role: "assistant",
        content: turn.reply,
      },
    ]).slice(-10);

    try {
      const result = await apiRequest(
        "/api/ai/chat",
        {
          method: "POST",
          body: {
            message: message.trim(),
            history,
          },
        }
      );

      setTurns(previous => [
        ...previous,
        {
          message: message.trim(),
          reply: result.reply,
        },
      ].slice(-5));

      return true;

    } catch (failure) {
      setError(failure.message);
      return false;

    } finally {
      setBusy(false);
    }
  }

  return {
    turns,
    busy,
    error,
    send,
  };
}
