export const LABS = {
  fraction_lab: { title: 'مختبر الكسور', tag: 'الأجزاء تصنع الكل', icon: '◔', description: 'قسّم القرص، حرّك القطع، واكتشف الكسور المتكافئة.', fields: [['numerator','بسط الكسر المستهدف',0,12],['denominator','مقام الكسر المستهدف',1,12]] },
  area_lab: { title: 'معماري المساحات', tag: 'ابنِ · قِس · غيّر', icon: '▦', description: 'ارسم بالمربعات وابنِ أشكالًا لها المساحة نفسها ومحيطات مختلفة.', fields: [['width','عرض المستطيل المرجعي',1,8],['height','ارتفاع المستطيل المرجعي',1,8]] },
  balance_lab: { title: 'ميزان المعادلات', tag: 'التوازن يكشف المجهول', icon: '⚖', description: 'أضف أوزانًا واحذفها، ثم اعزل الصندوق المجهول مع بقاء الميزان متوازنًا.', fields: [['unknown','قيمة المجهول',1,10],['coefficient','عدد صناديق المجهول',1,3],['constant','الأوزان المضافة',0,6]] },
  motion_lab: { title: 'رحلة الأعداد', tag: 'لكل حركة اتجاه', icon: '↔', description: 'اسحب المستكشف على الخط، وابنِ قفزات موجبة وسالبة.', fields: [['start','نقطة البداية',-10,10],['destination','نقطة الوصول',-10,10]] },
  ratio_lab: { title: 'استوديو النِّسب', tag: 'وصفة واحدة، كميات مختلفة', icon: '◒', description: 'امزج اللونين وشاهد كيف تحافظ النسبة على اللون مهما تغيّرت الكمية.', fields: [['red','حصص اللون البرتقالي',1,6],['blue','حصص اللون الأزرق',1,6]] },
  function_lab: { title: 'آلة الدوال', tag: 'من المدخل إلى الأثر', icon: 'ƒ', description: 'مرّر الأعداد في آلة تحويل، واربط القاعدة بالجدول والرسم البياني.', fields: [['slope','معامل الضرب a',-3,3],['intercept','الإضافة b',-5,5]] },
  angle_lab: { title: 'مرصد الزوايا', tag: 'حرّك الشعاع، اكتشف الزاوية', icon: '∠', description: 'دوّر شعاعًا على المنقلة وابنِ الزوايا الحادة والقائمة والمنفرجة.', fields: [['angle','الزاوية المستهدفة بالدرجات',10,170]] },
  probability_lab: { title: 'مصنع الاحتمالات', tag: 'توقّع · جرّب · لاحظ', icon: '◉', description: 'غيّر محتويات الكيس واسحب كرات لترى الفرق بين الاحتمال النظري والتجريبي.', fields: [['red','كرات برتقالية في النسبة',1,6],['blue','كرات زرقاء في النسبة',1,6],['trials','عدد التجارب المطلوبة',10,200]] },
};
export const LAB_DEFAULTS = { numerator: 2, denominator: 3, width: 4, height: 3, unknown: 3, coefficient: 2, constant: 2, start: -3, destination: 5, red: 2, blue: 3, slope: 2, intercept: 1, angle: 60, trials: 30, allow_explore: true };
export const isLab = kind => Object.hasOwn(LABS, kind);
export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
export function validateLab(game) {
  const s = game.simulation;
  if (!s) return 'إعدادات المحاكاة مطلوبة';
  for (const [key, label, min, max] of LABS[game.kind].fields) if (!Number.isInteger(s[key]) || s[key] < min || s[key] > max) return `${label}: عدد صحيح بين ${min} و${max}`;
  if (game.kind === 'fraction_lab' && s.numerator > s.denominator) return 'البسط لا يتجاوز المقام في هذا المختبر';
  if (game.kind === 'motion_lab' && s.start === s.destination) return 'اختر نقطة وصول مختلفة عن البداية';
  return '';
}
export function areaMetrics(cells, columns = 10) {
  const set = new Set(cells), neighbors = i => [i % columns ? i - 1 : -1, i % columns < columns - 1 ? i + 1 : -1, i - columns, i + columns];
  let perimeter = 0; for (const i of set) for (const j of neighbors(i)) if (j < 0 || !set.has(j)) perimeter++;
  const visited = new Set(), queue = set.size ? [set.values().next().value] : [];
  while (queue.length) { const i = queue.pop(); if (visited.has(i)) continue; visited.add(i); for (const j of neighbors(i)) if (set.has(j) && !visited.has(j)) queue.push(j); }
  return { area: set.size, perimeter, connected: set.size > 0 && visited.size === set.size };
}
export const balanceMass = (side, unknown) => side.boxes * unknown + side.units;
export const sameRatio = (a,b,c,d) => a + b > 0 && a * d === b * c;
export const functionValue = (x,a,b) => a*x+b;
export function sampleBalls(red, blue, count, random = Math.random) {
  const values=[]; if(red+blue<=0)return values;
  for(let i=0;i<count;i++)values.push(random() < red/(red+blue) ? 'red' : 'blue');
  return values;
}

export function pointInSvg(event) {
  const svg = event.currentTarget.ownerSVGElement || event.currentTarget;
  const rect = svg.getBoundingClientRect(), box = svg.viewBox?.baseVal;
  const width = box?.width || Number(svg.getAttribute('viewBox')?.split(' ')[2]) || 640;
  const height = box?.height || Number(svg.getAttribute('viewBox')?.split(' ')[3]) || 360;
  // SVG uses xMidYMid meet: compensate for letterboxing before mapping coordinates.
  const scale = Math.min(rect.width / width, rect.height / height) || 1;
  return { x: (event.clientX - rect.left - (rect.width - width * scale) / 2) / scale, y: (event.clientY - rect.top - (rect.height - height * scale) / 2) / scale };
}
