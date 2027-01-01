import { test } from 'node:test';
import assert from 'node:assert/strict';
import { techniquesOf } from '../src/learn.js';

const of = ({ path = '/search', query = '', body = '', ua = 'x' }) => techniquesOf({ method: 'GET', target: path + query, path, query, body, ua });
const ask = (v) => `?q=${encodeURIComponent(v)}`;

test('a request for an inner address is recognised in any disguise', () => {
  for (const u of ['http://10.0.0.5:8080/', 'https://192.168.1.1/', 'http://172.16.0.1/', 'http://172.31.9.9/', 'http://2130706433/', 'http://0x7f000001/', 'http://0x7f.0.0.1/', 'http://0177.0.0.1/', 'http://0/', 'http://0:22', 'http://[::ffff:169.254.169.254]/', 'http://[fd00:ec2::254]/latest', 'http://[::]/', 'http://known.example@127.0.0.1/', 'http://known.example@169.254.169.254/', 'http://100.100.100.200/latest', 'http://127.0.0.1.nip.io/', 'http://localtest.me/', 'ftp://127.0.0.1/']) {
    assert.deepEqual(of({ query: ask(u) }), ['Server-side request forgery'], u);
    assert.deepEqual(of({ body: JSON.stringify({ url: u }) }), ['Server-side request forgery'], u);
  }
});

test('an address out in the world is not', () => {
  for (const u of ['http://example.org/', 'https://172.32.0.1/', 'http://203.0.113.10/', 'http://1.10.0.1/', 'http://100.example/', 'http://0x.example/', 'http://10x.example/', 'http://1234567/', 'http://12345678.example/', 'http://my-localhost.example/', 'http://[2001:db8::1]/', 'at 10.0.0.5']) assert.deepEqual(of({ query: ask(u) }), [], u);
});

test('the search stays quick, whatever is sent', () => {
  for (const s of ['=http://', '=http://a@', '=http://a.', '=http://0', '=http://[::'].map((x) => x.repeat(20000))) {
    const from = performance.now();
    of({ query: `?q=${s}`, body: s });
    assert.ok(performance.now() - from < 250, s.slice(0, 20));
  }
});
