import {test} from 'node:test';
import assert from 'node:assert/strict';
import {apiRequest} from '../src/shared/api/client.js';
import {cmsRequest} from '../src/features/admin/api.js';
import {request} from '../src/features/platform/infrastructure/client.js';

test('temporary startup response retries one safe read', async t=>{
  let calls=0;
  t.mock.method(globalThis,'fetch',async()=>++calls===1?new Response('starting',{status:503}):Response.json({ready:true}));
  assert.deepEqual(await apiRequest('/health'),{ready:true});
  assert.equal(calls,2);
});

for (const client of [request,apiRequest,cmsRequest]){
  test(client.name+' handles outages without repeating writes',async t=>{
    let calls=0;
    t.mock.method(globalThis,'fetch',async()=>{calls++;return new Response('<html>gateway</html>',{status:502})});
    await assert.rejects(client('/test',{method:'POST',token:null}),/الخادم/);
    assert.equal(calls,1);
  });
  test(client.name+' handles invalid responses and cancellation',async t=>{
    t.mock.method(globalThis,'fetch',async()=>new Response('invalid'));
    await assert.rejects(client('/test',{token:null}),/غير متوقع/);
    const c=new AbortController();
    c.abort();
    await assert.rejects(client('/test',{signal:c.signal,token:null}),{name:'AbortError'});
  });
}
