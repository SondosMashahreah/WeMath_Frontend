import {test,expect,vi,afterEach} from 'vitest';
import {lessonUrl,readLesson,maximum,isolatedLesson} from '../../src/shared/media/isolation.js';
const api='https://api.example.org', key='12345678-1234-1234-1234-123456789abc';
afterEach(()=>vi.unstubAllGlobals());
test('only dedicated app routes can receive lesson requests',()=>{
  vi.stubGlobal('location',{origin:api});
  for(const part of ['media','cms/media','platform/teachers/lesson-media']){
    const url=api+'/api/'+part+'/'+key;
    expect(lessonUrl(url,api)).toBe(url);
  }
  for(const url of ['https://example.invalid/api/media/'+key,api+'/api/auth/me',api+'/api/media/'+key+'?q=1'])
    expect(()=>lessonUrl(url,api)).toThrow();
});
test('rejects error pages, invalid UTF-8, and oversized bodies without a length',async()=>{
  const headers={'Content-Type':'application/octet-stream'};
  await expect(readLesson(new Response('page',{headers}))).resolves.toEqual('page');
  for(const response of [new Response('text'),new Response(new Uint8Array([255]),{headers}),
      new Response(new Uint8Array(maximum+1),{headers}),new Response('x',{headers,status:206})])
    await expect(readLesson(response)).rejects.toThrow();
});
test('the wrapper never parses the upload as its own HTML',()=>{
  const html=isolatedLesson('<p title="تعليم">قصة & لعبة</p>');
  expect(html).not.toContain('<p title=');
  expect(html).toContain('frame-src \'none\'');
  expect(html).not.toContain('allow-same-origin');
});
