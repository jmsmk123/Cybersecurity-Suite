import { test } from 'node:test';
import assert from 'node:assert/strict';
import { techniquesOf } from '../src/learn.js';

const of = ({ path = '/search', query = '', body = '', ua = 'x' }) => techniquesOf({ method: 'GET', target: path + query, path, query, body, ua });
const ask = (v) => `?q=${encodeURIComponent(v)}`;

test('an attack is recognised below a second layer of escapes', () => {
  const twice = (v) => `?q=${encodeURIComponent(encodeURIComponent(v))}`, json = (v) => JSON.stringify({ q: v }).replace(/['"<>&](?=.)/g, (c, i, s) => (i > 5 && i < s.length - 2 ? `\\u00${c.charCodeAt(0).toString(16)}` : c));
  assert.deepEqual(of({ query: twice("1' or '1'='1") }), ['SQL injection']);
  assert.deepEqual(of({ query: twice('../../etc/passwd') }), ['Path traversal']);
  assert.deepEqual(of({ query: twice('<script>alert(1)</script>') }), ['Cross-site scripting']);
  assert.deepEqual(of({ path: '/static/%2e%2e/%2e%2e/etc/passwd' }), ['Path traversal']);
  assert.ok(json("1' or '1'='1").includes('\\u0027'));
  assert.deepEqual(of({ body: json("1' or '1'='1") }), ['SQL injection']);
  assert.deepEqual(of({ body: json('<script>alert(1)</script>') }), ['Cross-site scripting']);
  assert.deepEqual(of({ body: '{"u":"http:\\/\\/169.254.169.254\\/latest"}' }), ['Server-side request forgery']);
});

test('ordinary escapes stay ordinary', () => {
  for (const r of [{ query: '?discount=20%25&q=a%26b' }, { query: '?q=100%2525' }, { body: '{"name":"Zo\\u00eb","path":"a\\/b"}' }, { body: 'note=50%25+off' }]) assert.deepEqual(of(r), []);
});

test('the search stays quick, whatever is sent', () => {
  for (const s of ['%25ff.', '%2525', '\\\\u0027', '\\\\u00', '%'].map((x) => x.repeat(20000))) {
    const from = performance.now();
    of({ query: `?q=${s}`, body: s });
    assert.ok(performance.now() - from < 250, s.slice(0, 20));
  }
});
