import {test} from 'node:test';
import assert from 'node:assert/strict';
import {apiRequest} from '../src/shared/api/client.js';
import katex from 'katex';

test('private API uses bearer only and does not follow redirects', async t => {
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    requests.push(init);
    return Response.json({});
  });
  await apiRequest('/api/auth/me', {token:'fixture'});
  assert.equal(requests[0].credentials, 'omit');
  assert.equal(requests[0].redirect, 'error');
  assert.equal(requests[0].cache, 'no-store');
  await assert.rejects(apiRequest('https://elsewhere.invalid/', {token:'fixture'}));
  assert.equal(requests.length, 1);
});

test('math rendering still supports fractions, matrices and integrals', () => {
  for (const equation of [String.raw`\frac{1}{2}`, String.raw`\begin{matrix}1&2\\3&4\end{matrix}`, String.raw`\int_0^1 x dx`]) {
    assert.match(katex.renderToString(equation, {output:'mathml', trust:false}), /<math /);
  }
});
