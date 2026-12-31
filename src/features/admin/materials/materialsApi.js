import {API_BASE_URL} from '../../../shared/api/client.js';
import {cmsRequest, getAdminToken, download} from '../api.js';
import {useCmsData} from '../useCmsData.js';

const root = '/api/cms/content';
const path = id => root + '/' + id;
const post = (url, body) => cmsRequest(url, {method:'POST', body});

export function draftBody({title, workspace_id, module, payload, version}) {
  let fields = payload;
  if (module === 'plan' && payload.preparation) fields = {...payload, body:''};
  if (module === 'class_activity') fields = {...payload, lesson_audience:'teachers'};
  return {title, workspace_id, module, payload:fields, ...(version ? {version} : {})};
}

export function saveDraft(id, form, createKey) {
  const body = draftBody(form);
  return id ? cmsRequest(path(id), {method:'PUT', body}) : post(root, createKey ? {...body,create_key:createKey} : body);
}

export function copyToLesson(form, lessonId) {
  return saveDraft(null, {...form, version:undefined, payload:{...form.payload, lesson_id:lessonId}});
}

export const loadMaterial = (id, signal) => cmsRequest(path(id), {signal});
export const setStatus = (id, status, version) => post(path(id)+'/status', {status, version});
export const schedule = (form, due) => post(path(form.id)+'/release', {version:form.version, due});
export const readVersion = (id, version) => cmsRequest(path(id)+'/timeline/'+version);
export const submitMark = (id, answer, points) =>
  post(path(id)+'/papers', {index:answer.index, attempt:answer.id, points});

export function usePapers(id, revision) {
  return useCmsData(path(id)+'/papers', revision);
}

export function useTimeline(form, revision) {
  return useCmsData(path(form.id)+'/timeline', revision+':'+form.version);
}

export function findDuplicates(workspace_id, module, title, id, signal) {
  const params = new URLSearchParams({workspace_id, module, title, exclude:id||0});
  return cmsRequest('/api/cms/similar?'+params, {signal});
}

export async function exportWord(form, answers) {
  const query = new URLSearchParams({version:form.version, answers});
  const response = await fetch(API_BASE_URL+path(form.id)+'/word?'+query, {
    headers:{Authorization:'Bearer '+getAdminToken()}
  });
  if (!response.ok) throw Error('تعذر التصدير. تأكدي من حفظ أحدث نسخة.');
  const name = form.title + (answers?' - الإجابات':' - الطالب') + '.docx';
  download(name, await response.blob(), response.headers.get('content-type'));
}
