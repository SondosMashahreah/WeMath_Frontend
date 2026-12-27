// The activities tile also contains classroom activities in the lesson desk.
export const lessonTiles = ['film','worksheet','activity','quiz','game','story_video'];
export const types = {
  film:'فيديو', worksheet:'ورقة عمل', class_activity:'نشاط صفي', quiz:'بنك الاختبارات',
  activity:'نشاط', game:'لعبة', story_video:'قصة',
};
export function lessonItems(resources) {
  return Object.keys(types).flatMap(activity => {
    const group = resources.find(r => r.id === activity);
    if (!group || group.demo) return [];
    const items = group.items?.length ? group.items :
      group.text || group.url ? [{...group,content_id:'resource',title:group.label}] : [];
    return items.map(item => ({activity,key:String(item.content_id),item}));
  });
}
export function lessonProgress(items, rows) {
  const entries = items.map(entry => {
    const row = rows.find(r => r.activity === entry.activity && String(r.resource_key) === entry.key);
    const done = row?.status === 'completed';
    return {...entry, done, time: Date.parse(row?.updated_at) || 0,
      percent:done ? 100 : Math.min(99,Math.max(0,row?.percent || 0))};
  });
  function resume(activity) {
    const available = entries.filter(e => !activity || e.activity === activity);
    return available.filter(e => !e.done).sort((a,b) => b.time-a.time)[0] || available[0];
  }
  const average = list => list.length ? Math.floor(list.reduce((n,e)=>n+e.percent,0)/list.length) : null;
  const cells = Object.fromEntries(Object.keys(types).map(id =>
    [id, average(entries.filter(e => e.activity === id))]));
  return {entries, resume, cells, percent:average(entries)};
}
