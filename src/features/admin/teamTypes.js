export const TEAM_TYPES = { students: 'معلومات الطلاب', teachers: 'معلومات المعلم', other: 'باقي المعلومات' };

export function sectionsFor(me, type) {
  return (me.team_modules?.[type] || []).filter(key => me.modules[key]);
}
