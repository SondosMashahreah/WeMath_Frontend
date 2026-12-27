import { cmsRequest } from './api.js';

const root='/api/cms/r2';
const post=(path,signal,body)=>cmsRequest(root+path,{method:'POST',signal,body});
export const cancelVideo=id=>cmsRequest(root+'/'+id,{method:'DELETE'});
export const videoUsage=(workspace_id,module,signal)=>
  cmsRequest(root+'/usage?'+new URLSearchParams({workspace_id,module}),{signal});

// Hash each 10 MiB slice separately, then hash the ordered list. This avoids
// mixing two files with the same name/size or loading a whole video into RAM.
async function fingerprint(file,signal,report){
  const step=10*1024*1024;
  const hashes=new Uint8Array(Math.ceil(file.size/step)*32);
  for(let offset=0,i=0;offset<file.size;offset+=step,i++){
    signal.throwIfAborted();
    const block=await file.slice(offset,offset+step).arrayBuffer();
    hashes.set(new Uint8Array(await crypto.subtle.digest('SHA-256',block)),i*32);
    report(0,'فحص الفيديو '+Math.round(100*Math.min(offset+step,file.size)/file.size)+'٪');
  }
  const digest=await crypto.subtle.digest('SHA-256',hashes);
  return Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('');
}

function put(url,blob,signal,progress){
  signal.throwIfAborted();
  return new Promise((resolve,reject)=>{
    const xhr=new XMLHttpRequest();
    const abort=()=>xhr.abort();
    xhr.open('PUT',url);
    xhr.timeout=600000;
    xhr.upload.onprogress=e=>progress(e.loaded);
    xhr.onload=()=>xhr.status>=200&&xhr.status<300?resolve():reject(new Error('رفض التخزين الجزء ('+xhr.status+')'));
    xhr.onabort=()=>reject(signal.reason);
    xhr.onerror=xhr.ontimeout=()=>reject(new Error('تعذر رفع الجزء. تحققي من الاتصال وإعدادات CORS في R2.'));
    xhr.onloadend=()=>signal.removeEventListener('abort',abort);
    signal.addEventListener('abort',abort,{once:true});
    // Never send an admin token to the storage host.
    xhr.send(blob);
  });
}

async function retry(fn,signal){
  for(let i=0;;i++){
    signal.throwIfAborted();
    try{return await fn();}
    catch(e){
      if(signal.aborted||i>=2) throw e;
      await new Promise(resolve=>setTimeout(resolve,1000*2**i));
    }
  }
}

export async function uploadVideo(file,workspace_id,module,control,report){
  const {signal}=control;
  let id;
  try{
    if(!globalThis.crypto?.subtle) throw new Error('افتحي المنصة عبر HTTPS أو localhost لرفع الفيديو.');
    const key=await fingerprint(file,signal,report);
    signal.throwIfAborted();
    const session=await post('/start',signal,{workspace_id,module,filename:file.name,
      mime:file.type,size:file.size,fingerprint:key});
    id=session.id;
    const size=session.part_size;
    const done=new Set(session.done);
    const initial=session.done.reduce((n,i)=>n+Math.min(size,file.size-(i-1)*size),0);
    const started=performance.now();
    let sent=initial;
    const update=bytes=>{
      const rate=(bytes-initial)/Math.max(.1,(performance.now()-started)/1000);
      const eta=rate>0?Math.ceil((file.size-bytes)/rate):0;
      report(Math.min(99,Math.floor(100*bytes/file.size)),rate>0?
        (rate/1e6).toFixed(2)+' MB/s · متبقٍ تقريبًا '+Math.floor(eta/60)+' د '+eta%60+' ث':
        (initial?'استكمال الأجزاء المحفوظة':'بدء الرفع'));
    };
    if(!session.finalize){
      update(initial);
      for(let i=1;i<=Math.ceil(file.size/size);i++){
        if(done.has(i)) continue;
        const blob=file.slice((i-1)*size,i*size);
        await retry(async()=>{
          const {url}=await post('/'+id+'/part/'+i,signal);
          await put(url,blob,signal,bytes=>update(sent+bytes));
        },signal);
        sent+=blob.size;
        update(sent);
      }
    }
    control.finishing=true;
    report(99,'التحقق من الفيديو…');
    const saved=await retry(()=>post('/'+id+'/complete',signal),signal);
    report(100,'اكتمل الرفع');
    return saved;
  }catch(e){
    if(signal.aborted){
      if(control.cancelled && id){
        try{await cancelVideo(id);}
        catch{throw new Error('تعذّر تأكيد الإلغاء. راجعي قائمة الرفع المعلّق.');}
      }
      throw new Error(control.cancelled?'تم إلغاء الرفع.':'توقف الرفع. اختاري الملف نفسه لاستكماله.');
    }
    throw new Error(e.message+' اختاري الملف نفسه لإعادة المحاولة.');
  }
}
