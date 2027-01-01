import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {children,defaultOrigin,metadata,pages,privateRoots} from '../src/seo/pages.js';

const escape = text => text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export function productionOrigin(env) {
  if (env.WM_ENV!=='production' || (env.RENDER_GIT_BRANCH && env.RENDER_GIT_BRANCH!=='main') ||
      env.IS_PULL_REQUEST==='true' || env.RENDER_SERVICE_TYPE==='preview') return '';
  const value=env.WM_SITE_ORIGIN || defaultOrigin;
  const url=new URL(value);
  if (url.protocol!=='https:' || url.origin!==value) throw Error('WM_SITE_ORIGIN must be an HTTPS origin without a trailing slash');
  return value;
}

function head(meta,origin) {
  const parts=['<title>'+escape(meta.title)+'</title>',
    '<meta name="wm-origin" content="'+escape(origin)+'">'];
  for (const [attr,tags] of [['name',meta.names],['property',meta.properties]]) {
    for (const [name,value] of Object.entries(tags)) {
      parts.push('<meta data-wm-seo '+attr+'="'+name+'" content="'+escape(value)+'">');
    }
  }
  if (meta.canonical) {
    parts.push('<link data-wm-seo rel="canonical" href="'+escape(meta.canonical)+'">');
    parts.push('<script data-wm-seo type="application/ld+json">'+JSON.stringify(meta.schema).replaceAll('<','\\u003c')+'</script>');
  }
  return parts.join('\n    ');
}

function summary(page) {
  if (!page) return '';
  const links=children(page.path);
  if (page.path!=='/') links.unshift(pages.get('/'));
  return '<main><h1>'+escape(page.label)+'</h1><p>'+escape(page.description)+'</p>'+
    '<nav aria-label="أقسام المنصة"><ul>'+links.map(item=>'<li><a href="'+item.href+'">'+escape(item.label)+'</a></li>').join('')+'</ul></nav></main>';
}

export function emitSeo(dir, env) {
  const origin=productionOrigin(env);
  const template=readFileSync(join(dir,'index.html'),'utf8');
  const marker=/<title>WE MATH<\/title>\s*<meta [^>]*name="robots"[^>]*>/;
  if (!marker.test(template) || !template.includes('<div id="root"></div>')) throw Error('Missing SEO template slots');
  function save(name,body) {
    const file=join(dir,name);
    mkdirSync(dirname(file),{recursive:true});
    writeFileSync(file,body);
  }
  function render(path) {
    return template.replace(marker,()=>head(metadata(path,origin),origin))
      .replace('<div id="root"></div>',()=>'<div id="root">'+summary(pages.get(path))+'</div>');
  }
  const shell=render('/wm-shell');
  save('wm-shell.html',shell);
  for (const root of privateRoots) save(root+'/index.html',shell);
  for (const path of pages.keys()) save(path==='/'?'index.html':path.slice(1)+'/index.html',render(path));
  const urls=origin?[...pages.values()].map(page=>'  <url><loc>'+escape(origin+page.href)+'</loc></url>'):[];
  save('sitemap.xml',['<?xml version="1.0" encoding="UTF-8"?>','<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',...urls,'</urlset>',''].join('\n'));
  // Crawlers must be able to see the noindex response on private routes.
  save('robots.txt','User-agent: *\nAllow: /\n'+(origin?'Sitemap: '+origin+'/sitemap.xml\n':''));
}
