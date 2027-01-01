import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadConfig } from '../src/config.js';
import { startApp } from '../src/app.js';
import { request } from '../scripts/client.js';

const start = (env = {}) => startApp(loadConfig({ TRAP_PORT: '0', DASH_PORT: '0', TRAP_DELAY_MS: '0', ...env }), 'test-secret-test-secret-test-secret', { persist: false });

test('a port behind the forwarded address does not make every connection another visitor', async () => {
  const app = await start({ TRAP_TRUST_PROXY: '1', TRAP_ALLOW: '127.0.0.1,198.51.100.9' });
  const ask = (from) => request('http://www.tarnwick.localhost/', { port: app.port, headers: { 'x-forwarded-for': from } });
  try {
    for (const from of ['192.0.2.7:1001', '192.0.2.7:1002', '192.0.2.7', '203.0.113.1, 192.0.2.7:1003', '[2001:db8::1]:1004', '[2001:db8::1]', '2001:db8::1']) assert.notEqual((await ask(from)).text, 'ok\n', from);
    assert.deepEqual([...app.telemetry.sessions.values()].map((s) => [s.ip, s.requests]), [['192.0.2.7', 4], ['2001:db8:0:0', 3]]);
    // Your own address stays allowed.
    assert.equal((await ask('198.51.100.9:1005')).text, 'ok\n');
  } finally { await app.close(); }
});
