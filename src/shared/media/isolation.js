// The wrapper's frame-src blocks network navigation of its srcdoc child.
// Both frames have opaque origins. The uploaded markup is never wrapper markup.
export const policy = "default-src 'none'; connect-src 'none'; frame-src 'none'; worker-src 'none'; object-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data: blob:; base-uri 'none'; form-action 'none'; manifest-src 'none'";
export const maximum = 10 * 1024 * 1024;

export function lessonUrl(src, base) {
  const url = new URL(src, location.origin);
  const api = new URL(base || '/', location.origin);
  if (url.origin !== api.origin || url.search || url.hash || url.username || url.password ||
      !/^\/api\/(?:cms\/media|media|platform\/teachers\/lesson-media)\/[a-f0-9-]{36}$/i.test(url.pathname)) {
    throw new Error('Invalid media location');
  }
  return url.href;
}

export async function readLesson(response) {
  const type = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  if (response.status !== 200 || type !== 'application/octet-stream' ||
      Number(response.headers.get('content-length')) > maximum || !response.body) {
    await response.body?.cancel();
    throw new Error('Invalid media response');
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8',{fatal:true});
  let size = 0, text = '';
  try {
    for (;;) {
      const {value,done} = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maximum) throw new Error('Media limit exceeded');
      text += decoder.decode(value,{stream:true});
    }
    text += decoder.decode();
    if (!text.trim() || text.includes('\0')) throw new Error('Empty or invalid lesson');
    return text;
  } finally {
    await reader.cancel().catch(()=>{});
  }
}

export function isolatedLesson(source) {
  const escaped = source.replaceAll('&','&amp;').replaceAll('"','&quot;')
    .replaceAll('<','&lt;').replaceAll('>','&gt;');
  return `<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${policy}">
<meta name="referrer" content="no-referrer">
<style>html,body,iframe{margin:0;border:0;width:100%;height:100%;display:block}</style>
<script>
addEventListener('message', e=>{
  const child=document.querySelector('iframe')?.contentWindow;
  if (!child) return;
  const data=e.data;
  if (e.source===parent) {
    if (data?.wmOrbit==='init' || typeof data?.wmFit==='boolean') child.postMessage(data,'*');
    return;
  }
  if (e.source!==child || e.origin!=='null') return;
  if (data?.wmOrbit==='ready') parent.postMessage({wmOrbit:'ready'},'*');
  if (data?.wmOrbit==='save') {
    const {seed,level,seen,solved,hints}=data.value||{};
    if ([seed,level,seen,hints].every(Number.isInteger) && typeof solved==='boolean')
      parent.postMessage({wmOrbit:'save',value:{seed,level,seen,solved,hints}},'*');
  }
});
</script>
<iframe title="النشاط التفاعلي" sandbox="allow-scripts" referrerpolicy="no-referrer" srcdoc="${escaped}"></iframe>`;
}
