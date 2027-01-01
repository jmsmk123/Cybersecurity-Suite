import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ATTACKS, sidesteps } from '../src/learn.js';
import { loadConfig } from '../src/config.js';
import { startApp } from '../src/app.js';
import { request } from '../scripts/client.js';

const start = (env = {}) => startApp(loadConfig({ TRAP_PORT: '0', DASH_PORT: '0', TRAP_DELAY_MS: '0', ...env }), 'test-secret-test-secret-test-secret', { persist: false });

test('headers that try to get past a rule are recognised', () => {
  for (const h of [{ 'x-original-url': '/admin' }, { 'x-rewrite-url': '/admin' }, { 'x-http-method-override': 'PUT' }, { 'x-forwarded-for': '127.0.0.1' }, { 'x-forwarded-for': '127.0.0.1, 192.0.2.1' }, { 'x-real-ip': '::1' }, { 'x-custom-ip-authorization': '127.0.0.1' }, { 'x-forwarded-host': 'localhost:8080' }, { forwarded: 'for="[::1]";proto=http' }, { 'client-ip': '127.0.0.1:80' }]) assert.deepEqual(sidesteps(h), ['Access control bypass'], JSON.stringify(h));
  for (const h of [{}, { 'x-forwarded-for': '192.0.2.1' }, { 'x-forwarded-for': '192.0.2.1, 127.0.0.1' }, { 'x-forwarded-for': '10.0.0.7, 192.0.2.1' }, { 'x-real-ip': '192.0.2.1' }, { forwarded: 'for=192.0.2.1' }, { 'x-requested-with': 'XMLHttpRequest' }, { 'x-forwarded-host': 'localhost.example' }, { host: 'localhost' }]) assert.deepEqual(sidesteps(h), [], JSON.stringify(h));
});

test('they show on the dashboard and block nobody', async () => {
  assert.ok(!ATTACKS.has('Access control bypass'), 'some proxies send such headers by themselves');
  const app = await start({ TRAP_COMPACT: '1', TRAP_FIREWALL: '1' });
  try {
    const r = await request('http://www.tarnwick.localhost/', { port: app.port, headers: { 'x-original-url': '/admin' } });
    assert.equal(r.status, 200);
    assert.deepEqual([...[...app.telemetry.sessions.values()][0].techniques.keys()], ['Access control bypass']);
  } finally { await app.close(); }
});
