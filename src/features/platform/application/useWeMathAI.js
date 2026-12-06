
import { useState } from "react";
import { detectVerdict } from "../domain/algoVerdict.js";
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

      const turn = {
        message: message.trim(),
        reply: result.reply,
        verdict: detectVerdict(result.reply, result.verdict),
      };

      setTurns(previous => [...previous, turn].slice(-5));

      return turn;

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
