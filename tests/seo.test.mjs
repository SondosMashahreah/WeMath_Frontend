import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync,copyFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {JSDOM} from 'jsdom';
import {emitSeo,productionOrigin} from '../ops/seo.mjs';
import {pages,metadata,children} from '../src/seo/pages.js';
import {connectSeo} from '../src/seo/client.js';

const origin='https://wemath.onrender.com';
function build(t,env) {
  const dir=mkdtempSync(join(tmpdir(),'wm-seo-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  copyFileSync('index.html',join(dir,'index.html'));
  emitSeo(dir,env);
  return name=>readFileSync(join(dir,name),'utf8');
}

test('only public routes have distinct, linked static documents and schema',t=>{
  const read=build(t,{WM_ENV:'production'});
  const sitemap=read('sitemap.xml');
  const xml=new JSDOM(sitemap,{contentType:'application/xml'}).window.document;
  const urls=[...xml.querySelectorAll('loc')].map(loc=>loc.textContent);
  assert.equal(urls.length,22);
  assert.equal(new Set(urls).size,urls.length);
  assert.ok(read('robots.txt').includes('Sitemap: '+origin+'/sitemap.xml'));
  const seen=new Set(),descriptions=new Set();
  for (const url of urls) {
    const href=new URL(url).pathname;
    assert.ok(href.endsWith('/'),href);
    const path=href.slice(0,-1)||'/';
    assert.ok(/^\/(?:$|assistant|workshops|competitions|initiatives)/.test(path));
    assert.equal(new URL(url).origin,origin);
    const file=path==='/'?'index.html':path.slice(1)+'/index.html';
    const dom=new JSDOM(read(file));
    const d=dom.window.document;
    assert.equal(d.querySelector('link[rel=canonical]').href,url);
    assert.equal(d.querySelector('[property="og:url"]').content,url);
    assert.equal(d.querySelector('[property="og:title"]').content,d.title);
    assert.equal(d.querySelector('[property="og:image"]').content,origin+'/wemath-share.png');
    assert.equal(d.querySelector('main h1').textContent,pages.get(path).label);
    assert.equal(JSON.parse(d.querySelector('script[type="application/ld+json"]').textContent)['@graph'][1].url,url);
    assert.match(d.querySelector('[name=robots]').content,/^index,/);
    for (const a of d.querySelectorAll('main nav a')) assert.ok(urls.includes(origin+a.getAttribute('href')));
    seen.add(d.title);
    descriptions.add(d.querySelector('[name=description]').content);
    dom.window.close();
  }
  assert.equal(seen.size,urls.length);
  assert.equal(descriptions.size,urls.length);
  const reached=new Set(['/']);
  for (const path of reached) for (const child of children(path)) reached.add(child.path);
  assert.equal(reached.size,urls.length);
});

test('private paths, legal drafts, unknown routes and test builds stay unindexed',t=>{
  for (const p of ['/admin','/admin/content','/teachers','/parent/children/15/results',
    '/student/login','/student/account','/privacy','/terms','/missing','/initiatives/students/person']) {
    const meta=metadata(p,origin);
    assert.match(meta.names.robots,/^noindex/);
    assert.equal(meta.canonical,undefined);
    assert.equal(meta.schema,undefined);
  }
  for(const env of [{},{WM_ENV:'staging'},{WM_ENV:'production',RENDER_GIT_BRANCH:'dev'}]){
    assert.equal(productionOrigin(env),'');
    const read=build(t,env);
    assert.match(read('index.html'),/noindex/);
    assert.doesNotMatch(read('sitemap.xml'),/<loc>/);
    assert.doesNotMatch(read('robots.txt'),/Sitemap/);
  }
  assert.throws(()=>productionOrigin({WM_ENV:'production',WM_SITE_ORIGIN:'http://example.org/'}));
  const prod=build(t,{WM_ENV:'production'});
  assert.match(prod('wm-shell.html'),/noindex/);
  assert.doesNotMatch(prod('wm-shell.html'),/canonical|og:url|application\/ld\+json/);
});

test('client navigation clears tags and never copies query values into head',t=>{
  const read=build(t,{WM_ENV:'production'});
  const dom=new JSDOM(read('index.html'));
  const d=dom.window.document;
  let update;
  const state=pathname=>({location:{pathname,search:'?q=private-value'}});
  connectSeo({state:state('/'),subscribe:fn=>{update=fn;}},d);
  for(const path of ['/workshops/','/student/books/1','/competitions/scientific','/admin/accounts','/']){
    update(state(path));
    assert.equal(d.querySelectorAll('meta[name=robots]').length,1);
    assert.equal(d.querySelectorAll('[rel=canonical]').length,/^\/(student|admin)/.test(path)?0:1);
    assert.doesNotMatch(d.head.innerHTML,/private-value/);
  }
  assert.equal(d.querySelector('link[rel=canonical]').href,origin+'/');
  dom.window.close();
});
