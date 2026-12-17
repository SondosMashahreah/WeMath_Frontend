// Only the pathname is sent to FastAPI (never query strings, fragments or identity data).
// Server-side authorization is independent of this scope; this only isolates UI memory.
export function parentChatScope(pathname) {
  const match = /^\/parent\/children\/([1-9][0-9]*)(?:\/|$)/.exec(pathname);
  return match ? `child:${match[1]}` : "parent";
}

export function selectedResource(pathname, search) {
  const match = /^\/(?:student|parent\/children\/[1-9][0-9]*\/curriculum|teachers\/curriculum\/grades\/(?:[1-9]|1[0-2]))\/books\/[^/]+\/units\/[^/]+\/lessons\/[^/]+\/activities\/(worksheet|class_activity|activity|film|story_video|game|quiz|plan)\/?$/.exec(pathname);
  if (!match) return undefined;
  const key = new URLSearchParams(search).get("resource");
  if (/^(?:resource|[1-9][0-9]{0,9})$/.test(key || "")) return key;
  if (match[1] === "game" && /^teacher-game-[1-9][0-9]{0,9}$/.test(key || "")) return key;
  return undefined;
}

// Compatibility for earlier callers/tests.
export function selectedWorksheet(pathname, search) {
  return /^\/student\/.*\/activities\/worksheet\/?$/.test(pathname) ? selectedResource(pathname, search) : undefined;
}

export function ownNameReply(message, accountName) {
  if (typeof accountName !== "string" || !accountName.trim()) return null;
  const text = message.trim().replace(/[؟?،,!?.]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g,"ي").replace(/\s+/g, " ");
  if (!/^(?:(?:مين|من) انا(?: (?:شو|ايش|ما) اسمي)?|(?:شو|ايش|ما) اسمي|اسمي شو)$/.test(text)) return null;
  return `اسمك ${accountName.trim()}.`;
}
