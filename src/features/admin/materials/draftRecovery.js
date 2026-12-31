// Independent slots prevent another tab from deleting a pending draft on save.
export function readDrafts(storage, scope) {
  const items = [];
  for (let i=0; i<storage.length; i++) {
    const key = storage.key(i);
    if (!key || (key !== scope && !key.startsWith(scope+'::'))) continue;
    const raw = storage.getItem(key);
    try {
      const data = JSON.parse(raw);
      const form = key === scope ? data : data.form;
      if (typeof form?.title === 'string' && form.payload && typeof form.payload === 'object')
        items.push({key,raw,form,createKey:data.createKey,stamp:data.stamp||0});
    } catch { /* Ignore malformed entries independently. */ }
  }
  return items.sort((a,b)=>b.stamp-a.stamp);
}

export function forgetDraft(storage, item) {
  if (storage.getItem(item.key) === item.raw) storage.removeItem(item.key);
}

export function saveProblem(status) {
  if (status === 409) return 'تغيّرت النسخة المحفوظة. احتفظي بنسختك وراجعي أحدث تعديل قبل المتابعة.';
  if (status === 403) return 'لم تعد لديك صلاحية الحفظ. راجعي مسؤول اللوحة.';
  if (status === 404) return 'المادة أو اللوحة لم تعد متاحة. توقّف الحفظ التلقائي.';
  return '';
}
