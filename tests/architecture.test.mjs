import {test} from 'node:test';
import assert from 'node:assert/strict';
import {periodAverage, latestGrades, completionPercent} from '../src/features/parent/domain/metrics.js';
import {apiRequest, setToken} from '../src/shared/api/client.js';
import {request} from '../src/features/platform/infrastructure/client.js';
import {cmsRequest} from '../src/features/admin/api.js';

test('a missing grade is not a zero and a partial grade is not final', () => {
  const base = {score:0, max_score:4, recorded_at:'2026-12-01T23:00:00Z'};
  const rows = [{...base, score:4}, {...base, ungraded:1}, {...base, score:null}, base];
  assert.deepEqual(latestGrades(rows), [base, rows[0]]);
  const day = date => ({start:date, end:date});
  assert.equal(periodAverage(rows, day('2026-12-02')), 50);
  assert.equal(periodAverage(rows, day('2026-12-01')), null);
  assert.equal(completionPercent({published:0, completed:0}), null);
  assert.equal(completionPercent({published:4, completed:3}), 75);
});

test('public, learner and CMS requests keep separate credentials', async t => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (_, init) => {
    calls.push(init);
    return Response.json({});
  });
  setToken('learner');
  t.after(() => setToken(null));
  await apiRequest('/private', {method:'POST', body:{score:0}, keepalive:true});
  await apiRequest('/public', {auth:false});
  await request('/catalog');
  await cmsRequest('/admin', {token:'editor'});
  assert.deepEqual(calls.map(c => c.headers.Authorization),
    ['Bearer learner', undefined, undefined, 'Bearer editor']);
  assert.equal(calls[0].keepalive, true);
  assert.equal(calls[0].body, '{"score":0}');
});
