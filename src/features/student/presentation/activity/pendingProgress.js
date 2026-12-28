// The server must first return this student's attempt. Never persist a login token.
const keyFor=row=>'wemath.pending.'+row.id;
const lifetime=7*24*60*60*1000;
function read(storage,key){
  try{return JSON.parse(window[storage].getItem(key))}catch{return null}
}
export function clearDraft(row,owner){
  const key=keyFor(row);
  for(const storage of ['localStorage','sessionStorage']){
    const draft=read(storage,key);
    if(!draft||owner&&draft.owner&&draft.owner!==owner)continue;
    try{window[storage].removeItem(key)}catch{/* private mode */}
  }
}
export function stash(row,store,stats,owner,request){
  if(!row||row.status==='completed')return true;
  const key=keyFor(row);
  const previous=read('localStorage',key);
  if(previous?.version>row.version)return false;
  const draft=JSON.stringify({version:row.version,revision:row.content_revision,
    checkpoint:store.snapshot(),seconds:Math.floor(stats.seconds),interactions:stats.interactions,
    hints:stats.hints,owner,request,saved:Date.now()});
  try{localStorage.setItem(key,draft);return true}
  catch{
    try{sessionStorage.setItem(key,draft)}catch{/* keep the in-memory edit */}
    return false;
  }
}
export function restore(row){
  const key=keyFor(row);
  const draft=['localStorage','sessionStorage'].map(s=>read(s,key)).filter(Boolean)
    .sort((a,b)=>(b.saved||0)-(a.saved||0))[0];
  if(!draft)return null;
  const acknowledged=draft.request&&draft.request===row.last_write_key&&draft.version+1===row.version;
  if(row.status==='completed'||(draft.saved&&Date.now()-draft.saved>lifetime)||
    (draft.revision&&draft.revision!==row.content_revision)){
    clearDraft(row);return null;
  }
  if(row.version!==draft.version&&!acknowledged)return {conflict:true};
  return draft;
}
