import { test } from 'node:test';
import assert from 'node:assert/strict';
import { connect } from 'node:net';
import { loadConfig } from '../src/config.js';
import { startApp } from '../src/app.js';

const SECRET = 'test-secret-test-secret-test-secret';
const start = (env = {}) => startApp(loadConfig({ TRAP_PORT: '0', DASH_PORT: '0', TRAP_DELAY_MS: '0', ...env }), SECRET, { persist: false });
// Sends the bytes as they are and waits until the server hangs up.
const raw = (port, text) => new Promise((resolve, reject) => { let out = ''; const s = connect(port, '127.0.0.1', () => s.write(text)); s.setTimeout(3000, () => s.destroy()).on('data', (c) => { out += c; }).on('close', () => resolve(out)).on('error', reject); });

test('TRAP_ALLOW takes networks and any spelling of an address', () => {
  const { allow } = loadConfig({ TRAP_ALLOW: '10.1.0.0/16, 192.0.2.7 ,2001:DB8:0::5,2001:db8:77::/48' });
  for (const ip of ['10.1.0.1', '10.1.255.9', '192.0.2.7', '2001:db8::5', '2001:db8:77:1::9']) assert.ok(allow.has(ip), ip);
  for (const ip of ['10.2.0.1', '192.0.2.8', '2001:db8::6', '2001:db8:78::1', '', 'unknown']) assert.ok(!allow.has(ip), ip);
  assert.ok(!loadConfig({}).allow.has('127.0.0.1'));
  for (const wrong of ['10.0.0.0/33', '10.0.0/8', 'scanner.example', '2001:db8::/129', '10.0.0.1/', '10.0.0.0/8/8']) assert.throws(() => loadConfig({ TRAP_ALLOW: `127.0.0.1,${wrong}` }), /TRAP_ALLOW/, wrong);
});

test('a scanner from an allowed network gets ok and is not counted', async () => {
  const app = await start({ TRAP_ALLOW: '127.0.0.0/8' });
  try {
    assert.match(await raw(app.port, 'GET / HTTP/1.1\r\nHost: www.tarnwick.localhost\r\nConnection: close\r\n\r\n'), /\r\n\r\nok\n$/);
    assert.equal(app.telemetry.sessions.size, 0);
  } finally { await app.close(); }
});
