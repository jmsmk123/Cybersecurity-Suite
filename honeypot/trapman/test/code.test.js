import { test } from 'node:test';
import assert from 'node:assert/strict';
import { techniquesOf } from '../src/learn.js';

const of = ({ path = '/search', query = '', body = '', ua = 'x' }) => techniquesOf({ method: 'GET', target: path + query, path, query, body, ua });
const ask = (v) => `?q=${encodeURIComponent(v)}`;

test('code sent to PHP and Java is recognised', () => {
  for (const r of [{ body: '<?php echo md5("x"); ?>' }, { body: '<?=1' }, { query: '?-d+allow_url_include%3d1+-d+auto_prepend_file%3dphp://input' }, { query: '?s=/Index/think%5Capp/invokefunction&function=call_user_func_array&vars[0]=md5' }, { body: 'class.module.classLoader.resources.context.parent.pipeline.first.pattern=x' },
    { path: '/%{(#a=@java.lang.Runtime@getRuntime())}/' }, { query: ask('%{#context}') }, { query: ask('T(java.lang.Runtime).getRuntime()') }, { query: ask('${@java.lang.ProcessBuilder@x}') }]) assert.ok(of(r).includes('Code injection'), JSON.stringify(r));
});

test('and so are objects made to be unpacked', () => {
  for (const r of [{ body: 'rO0ABXNyABdqYXZhLnV0aWwu' }, { body: 'state=rO0ABXNyABdq' }, { body: '\xac\xed\x00\x05sr' }, { body: 'AAEAAAD/////AQAAAAAAAAAMAgAAAF' }, { query: ask('O:8:"stdClass":1:{s:1:"a";s:1:"b";}') }, { body: 'a: !!python/object/apply:os.system' }]) assert.deepEqual(of(r), ['Unsafe deserialization'], JSON.stringify(r));
});

test('ordinary requests are neither', () => {
  for (const r of [{ query: '?q=php+developer' }, { query: '?lang=java' }, { path: '/help/java.html' }, { query: ask('100%{sale}') }, { body: '{"a":{"b":1}}' }, { body: 'O:8 at noon' }, { body: 'token=XrO0ABcdefgh' }, { query: '?q=50%25' }]) assert.deepEqual(of(r), [], JSON.stringify(r));
});

test('the search stays quick, whatever is sent', () => {
  for (const s of ['%25{', 'O:1:%22', '<?', 'O:8:%22a%22:1:', '%25{%25{x'].map((x) => x.repeat(20000))) {
    const from = performance.now();
    of({ query: `?q=${s}`, body: s });
    assert.ok(performance.now() - from < 250, s.slice(0, 20));
  }
});
