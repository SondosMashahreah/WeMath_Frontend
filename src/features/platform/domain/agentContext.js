// Only the pathname is sent to FastAPI (never query strings, fragments or identity data).
// Server-side authorization is independent of this scope; this only isolates UI memory.
export function parentChatScope(pathname) {
  const match = /^\/parent\/children\/([1-9][0-9]*)(?:\/|$)/.exec(pathname);
  return match ? `child:${match[1]}` : "parent";
}
