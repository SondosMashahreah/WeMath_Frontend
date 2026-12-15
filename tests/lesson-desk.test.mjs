import test from 'node:test';
import assert from 'node:assert/strict';
import {lessonItems,lessonProgress} from '../src/features/student/presentation/lesson/model.js';

test('counts published items once and resumes the latest unfinished item',()=>{
  const items=lessonItems([
    {id:'quiz',demo:true,text:'preview'},
    {id:'film',items:[{content_id:1},{content_id:2}]},
    {id:'worksheet',items:[{content_id:3}]},
    {id:'activity',items:[]}
  ]);
  const map=lessonProgress(items,[
    {activity:'film',resource_key:'1',status:'completed',updated_at:'2026-12-10'},
    {activity:'film',resource_key:'2',status:'started',percent:50,updated_at:'2026-12-01'},
    {activity:'worksheet',resource_key:'3',status:'started',percent:25,updated_at:'2026-12-03'}
  ]);
  assert.equal(map.cells.film,75);
  assert.equal(map.cells.quiz,null);
  assert.equal(map.percent,58);
  assert.equal(map.resume().key,'3');
  assert.equal(map.resume('film').key,'2');
  assert.equal(lessonProgress([],[]).percent,null);
});
