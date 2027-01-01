// Smoke-test the actual production bundle with Render's static-file-first rewrite.
import {chromium} from 'playwright';
import {readFileSync,statSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,sep} from 'node:path';
import assert from 'node:assert/strict';
import {pages,lookup} from '../src/seo/pages.js';

const dir=fileURLToPath(new URL('../dist/',import.meta.url));
const xml=readFileSync(resolve(dir,'sitemap.xml'),'utf8');
const origin=new URL(xml.match(/<loc>([^<]+)<\/loc>/)?.[1] || 'invalid-build').origin;
const browser=await chromium.launch({executablePath:process.env.QA_CHROMIUM || undefined});
try {
  const page=await browser.newPage({reducedMotion:'reduce',serviceWorkers:'block'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  function targetFor(pathname) {
    const path=resolve(dir,'.'+decodeURIComponent(pathname));
    if(path!==resolve(dir) && !path.startsWith(resolve(dir)+sep)) throw Error('Invalid path');
    const candidate=pathname.endsWith('/')?resolve(path,'index.html'):path;
    return statSync(candidate,{throwIfNoEntry:false})?.isFile()?candidate:resolve(dir,'wm-shell.html');
  }
  await page.route('**/*',async route=>{
    const url=new URL(route.request().url());
    if(url.origin!==origin || url.pathname.startsWith('/api/')) return route.abort();
    await route.fulfill({path:targetFor(url.pathname)});
  });
  const urls=[...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match=>match[1]);
  assert.equal(urls.length,pages.size);
  for(const url of urls) {
    const path=new URL(url).pathname;
    assert.ok(path.endsWith('/'),path);
    const meta=lookup(path);
    const html=readFileSync(targetFor(path),'utf8');
    assert.ok(html.includes('<title>'+meta.title+'</title>'),path);
    assert.ok(html.includes('rel="canonical" href="'+origin+path+'"'),path);
    assert.ok(html.includes('property="og:image"'),path);
    assert.ok(!html.includes('noindex'),path);
  }
  for(const path of ['/competitions?utm_source=qa','/competitions/scientific/','/workshops/','/initiatives/','/assistant/guide/','/terms/','/privacy','/admin/accounts','/student/login','/missing']){
    await page.goto(origin+path,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>!document.querySelector('#root > main > nav[aria-label="أقسام المنصة"]') && document.querySelector('#root > *'));
    const pathname=new URL(origin+path).pathname;
    const meta=lookup(pathname);
    if(meta) await page.waitForURL(origin+meta.href+new URL(origin+path).search);
    const head=await page.evaluate(()=>({
      canonical:document.querySelector('link[rel="canonical"]')?.href,
      robots:document.querySelector('meta[name="robots"]')?.content,
      graph:document.querySelectorAll('script[type="application/ld+json"]').length,
      title:document.title,
    }));
    assert.equal(head.canonical,meta?origin+meta.href:undefined,path);
    assert.equal(head.graph,meta?1:0,path);
    assert.ok(head.robots.startsWith(meta?'index,':'noindex,'),path);
    if(meta)assert.equal(head.title,meta.title,path);
    console.log(path,head.robots);
  }
  assert.deepEqual(errors,[]);
}finally{await browser.close();}
