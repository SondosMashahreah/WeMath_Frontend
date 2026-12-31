import {test,expect} from '@playwright/test';

test('self-contained lesson runs with opaque origin, restricted network and scoped messages',async({page})=>{
  const outbound=[];
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.origin!=='http://127.0.0.1:4178'){
      outbound.push(url.href);
      return route.abort();
    }
    if(url.pathname==='/qa-lesson')return route.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'});
    return route.continue();
  });
  await page.goto('/qa-lesson');
  await page.evaluate(async()=>{
    const {isolatedLesson}=await import('/src/shared/media/isolation.js');
    const frame=document.createElement('iframe');
    frame.sandbox='allow-scripts';
    frame.referrerPolicy='no-referrer';
    window.signals=[];
    addEventListener('message',e=>{if(e.source===frame.contentWindow)window.signals.push(e.data)});
    frame.srcdoc=isolatedLesson(`<body><button>جمع</button><script>
      parent.postMessage({wmOrbit:'ready',extra:'ignored'},'*');
      let storage;
      try{sessionStorage.getItem('qa');storage='available'}catch{storage='isolated'}
      fetch('https://example.invalid/test').catch(()=>document.body.dataset.result=storage);
    </script></body>`);
    document.body.appendChild(frame);
  });
  const inner=page.frameLocator('iframe').frameLocator('iframe');
  await expect(inner.getByRole('button')).toHaveText('جمع');
  await expect(inner.locator('body')).toHaveAttribute('data-result','isolated');
  await expect.poll(()=>page.evaluate(()=>window.signals)).toEqual([{wmOrbit:'ready'}]);
  expect(outbound).toEqual([]);
});
