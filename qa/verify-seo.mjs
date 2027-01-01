// Smoke-test the actual production bundle with Render's static-file-first rewrite.
import {chromium} from 'playwright';
import {readFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,sep} from 'node:path';
import assert from 'node:assert/strict';
import {pages} from '../src/seo/pages.js';

const dir=fileURLToPath(new URL('../dist/',import.meta.url));
const xml=readFileSync(resolve(dir,'sitemap.xml'),'utf8');
const origin=new URL(xml.match(/<loc>([^<]+)<\/loc>/)?.[1] || 'invalid-build').origin;
const browser=await chromium.launch({executablePath:process.env.QA_CHROMIUM || undefined});
try {
  const page=await browser.newPage({reducedMotion:'reduce',serviceWorkers:'block'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async route=>{
    const url=new URL(route.request().url());
    if(url.origin!==origin || url.pathname.startsWith('/api/')) return route.abort();
    const path=resolve(dir,'.'+decodeURIComponent(url.pathname));
    if(path!==resolve(dir) && !path.startsWith(resolve(dir)+sep)) return route.abort();
    const file=resolve(path,'index.html');
    const target=existsSync(file)?file:existsSync(path)?path:resolve(dir,'wm-shell.html');
    await route.fulfill({path:target});
  });
  for(const [path,meta] of pages) {
    const html=readFileSync(resolve(dir,'.'+path,'index.html'),'utf8');
    assert.ok(html.includes('<title>'+meta.title+'</title>'),path);
    assert.ok(html.includes('rel="canonical" href="'+origin+path+'"'),path);
    assert.ok(html.includes('property="og:image"'),path);
    assert.ok(!html.includes('noindex'),path);
  }
  for(const path of ['/competitions?utm_source=qa','/competitions/scientific','/workshops','/initiatives','/assistant/guide','/terms/','/privacy','/admin/accounts','/student/login','/missing']){
    await page.goto(origin+path,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>!document.querySelector('#root > main > nav[aria-label="أقسام المنصة"]') && document.querySelector('#root > *'));
    const pathname=new URL(origin+path).pathname;
    const meta=pages.get(pathname);
    const head=await page.evaluate(()=>({
      canonical:document.querySelector('link[rel="canonical"]')?.href,
      robots:document.querySelector('meta[name="robots"]')?.content,
      graph:document.querySelectorAll('script[type="application/ld+json"]').length,
      title:document.title,
    }));
    assert.equal(head.canonical,meta?origin+pathname:undefined,path);
    assert.equal(head.graph,meta?1:0,path);
    assert.ok(head.robots.startsWith(meta?'index,':'noindex,'),path);
    if(meta)assert.equal(head.title,meta.title,path);
    console.log(path,head.robots);
  }
  assert.deepEqual(errors,[]);
}finally{await browser.close();}
