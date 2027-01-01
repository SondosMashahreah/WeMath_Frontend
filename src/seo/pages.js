import {CATEGORIES} from '../features/platform/domain/navigation.js';

export const defaultOrigin = 'https://wemath.onrender.com';
export const pages = new Map();

function page(path, label, description, type='CollectionPage') {
  // Render serves directory indexes only for requests ending with a slash.
  const href = path === '/' ? '/' : path + '/';
  pages.set(path, {path, href, label, title:label+' | WE MATH', description, type});
}
page('/', 'تعلّم الرياضيات في فلسطين', 'استكشف الرياضيات مع WE MATH عبر الأنشطة التفاعلية والمسابقات والورشات والمبادرات التعليمية للطلاب والمعلمين في فلسطين.', 'WebPage');
page('/workshops', 'ورشات الرياضيات', 'تصفّح تقويم ورشات الرياضيات للوزارة والمديريات والجامعات والمؤسسات، واطّلع على الورشات العالمية وأرشيف اللقاءات.');
page('/competitions', 'مسابقات الرياضيات', 'اكتشف مسابقات الرياضيات المحلية في فلسطين والمسابقات العالمية، وتابع تقويم الفعاليات وأرشيفها وأدلة المشاركة المتاحة.');
page('/initiatives', 'المبادرات وقصص النجاح', 'تعرّف إلى مبادرات تعليم الرياضيات في المدارس والجامعات والمديريات، واقرأ قصص نجاح الطلاب والمعلمين والمدارس.');
page('/assistant', 'Algo مساعد الرياضيات', 'اطرح سؤالك على Algo لفهم فكرة رياضية أو مراجعة خطوات الحل. تجنّب مشاركة بياناتك الشخصية وراجع الإجابات مع معلّمك.', 'WebPage');
page('/assistant/guide', 'دليل استخدام المساعد Algo', 'تعرّف إلى طريقة طرح الأسئلة على مساعد الرياضيات Algo، واستعرض تعليمات الاستخدام والصور التوضيحية المتاحة.', 'WebPage');

for (const [key,name] of Object.entries(CATEGORIES.workshops)) {
  const label = key==='scientific' ? 'ورشات الرياضيات العالمية' : 'ورشات الرياضيات · '+name;
  page('/workshops/'+key,label,'تابع مواعيد '+label+'، وتصفّح تفاصيل اللقاءات والمواد المرفقة وأرشيف الفعاليات السابقة.');
}
for (const [key,name] of Object.entries(CATEGORIES.initiatives)) {
  page('/initiatives/'+key,name+' في الرياضيات','استكشف '+name+' في تعليم الرياضيات وتعلّمها، وتصفّح التجارب المنشورة والصور ومقاطع الفيديو المرافقة.');
}
page('/competitions/scientific','مسابقات الرياضيات المحلية في فلسطين','تعرّف إلى سوبر باي فلسطين ومسابقات إنتاج وسائل الرياضيات التعليمية، بما فيها الوسائل المخصّصة لذوي الإعاقة.');
page('/competitions/international','مسابقات الرياضيات العالمية','استعرض تقويم مسابقات الرياضيات الدولية، ومواعيد المشاركة والمواد المنشورة في الأرشيف والأدلة عند توفرها.');
export const localCompetitions = {
  'local-inclusive-math-tools':'مسابقة إنتاج وسائل الرياضيات التعليمية لذوي الإعاقة',
  'local-math-tools':'مسابقة إنتاج وسائل الرياضيات التعليمية',
  'local-super-pi':'سوبر باي فلسطين',
};
for (const [key,name] of Object.entries(localCompetitions)) {
  page('/competitions/scientific/'+key,name,'تابع مواعيد '+name+' في فلسطين، واستعرض أرشيف المسابقة وتعليمات المشاركة المتاحة.');
}

export const privateRoots = ['student','parent','teachers','admin','privacy','terms'];
export function lookup(pathname) {
  return pages.get(pathname.replace(/\/+$/, '') || '/');
}

export function children(path) {
  const prefix = path==='/' ? '/' : path+'/';
  return [...pages.values()].filter(p => p.path.startsWith(prefix) && p.path!==path &&
    !p.path.slice(prefix.length).includes('/'));
}

export function metadata(pathname, origin) {
  const current = lookup(pathname);
  const index = Boolean(origin && current);
  const policy = index ? 'index, follow, max-image-preview:large' : 'noindex, nofollow, nosnippet';
  const result = {title:current?.title || 'WE MATH', names:{robots:policy}, properties:{}};
  if (!current) return result;
  result.names.description = current.description;
  if (!index) return result;
  const url = origin + current.href;
  result.canonical = url;
  result.properties = {
    'og:type':'website', 'og:locale':'ar_PS', 'og:site_name':'WE MATH',
    'og:url':url, 'og:title':current.title, 'og:description':current.description,
    'og:image':origin+'/wemath-share.png', 'og:image:width':'1200','og:image:height':'630',
    'og:image:alt':'WE MATH · تعلّم الرياضيات في فلسطين',
  };
  result.names['twitter:card']='summary_large_image';
  const site = {'@type':'WebSite','@id':origin+'/#website',url:origin+'/',name:'WE MATH',inLanguage:'ar-PS'};
  const doc = {'@type':current.type,'@id':url+'#page',name:current.label,url,
    description:current.description,inLanguage:'ar-PS',isPartOf:{'@id':site['@id']}};
  result.schema = {'@context':'https://schema.org','@graph':[site,doc]};
  return result;
}
