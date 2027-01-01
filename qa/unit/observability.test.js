import {it,expect,vi,afterEach} from 'vitest';
import {failure} from '../../src/shared/api/reliable.js';
import {observeBrowser,reportSignal} from '../../src/shared/api/signals.js';

afterEach(()=>vi.unstubAllGlobals());
it('shows only valid server reference codes',()=>{
  expect(failure(500,{request_id:'a'.repeat(32)})).toContain('a'.repeat(32));
  expect(failure(500,{request_id:'PRIVATE'})).not.toContain('PRIVATE');
});
it('reports only one empty anonymous event per category',()=>{
  const listeners={}, send=vi.fn().mockRejectedValue(new Error('offline'));
  vi.stubGlobal('fetch',send);
  vi.stubGlobal('window',{addEventListener:(key,fn)=>{listeners[key]=fn;}});
  observeBrowser('https://api.example.org');
  listeners.error({message:'PRIVATE'});
  listeners.error({message:'PRIVATE'});
  reportSignal('PRIVATE');
  expect(send).toHaveBeenCalledTimes(1);
  expect(send.mock.calls[0][1].credentials).toBe('omit');
  expect(send.mock.calls[0][1].body).toBeUndefined();
  expect(JSON.stringify(send.mock.calls)).not.toContain('PRIVATE');
});
