// Only the pathname is sent to FastAPI (never query strings, fragments or identity data).
// Server-side authorization is independent of this scope; this only isolates UI memory.
export function parentChatScope(pathname) {
  const match = /^\/parent\/children\/([1-9][0-9]*)(?:\/|$)/.exec(pathname);
  return match ? `child:${match[1]}` : "parent";
}

export function selectedWorksheet(pathname, search) {
  if (!/^\/student\/.*\/activities\/worksheet\/?$/.test(pathname)) return undefined;
  const key = new URLSearchParams(search).get("resource");
  return /^(?:resource|[1-9][0-9]{0,9})$/.test(key || "") ? key : undefined;
}

export function ownNameReply(message, accountName) {
  if (typeof accountName !== "string" || !accountName.trim()) return null;
  const text = message.trim().replace(/[؟?،,!?.]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g,"ي").replace(/\s+/g, " ");
  if (!/^(?:(?:مين|من) انا(?: (?:شو|ايش|ما) اسمي)?|(?:شو|ايش|ما) اسمي|اسمي شو)$/.test(text)) return null;
  return `اسمك ${accountName.trim()}.`;
}
