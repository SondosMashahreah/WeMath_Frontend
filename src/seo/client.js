import {metadata} from './pages.js';

export function connectSeo(router, doc=document) {
  const origin=doc.querySelector('meta[name="wm-origin"]')?.content || '';
  let last;
  function sync({location}) {
    if (last === location.pathname) return;
    last = location.pathname;
    const meta=metadata(last, origin);
    doc.title=meta.title;
    doc.head.querySelectorAll('[data-wm-seo]').forEach(node=>node.remove());
    function add(tag,attributes,content) {
      const el=doc.createElement(tag);
      el.dataset.wmSeo='';
      for (const [key,value] of Object.entries(attributes)) el.setAttribute(key,value);
      if (content) el.textContent=content;
      doc.head.append(el);
    }
    for (const [name,content] of Object.entries(meta.names)) add('meta',{name,content});
    for (const [property,content] of Object.entries(meta.properties)) add('meta',{property,content});
    if (meta.canonical) {
      add('link',{rel:'canonical',href:meta.canonical});
      add('script',{type:'application/ld+json'},JSON.stringify(meta.schema));
    }
  }
  sync(router.state);
  return router.subscribe(sync);
}
