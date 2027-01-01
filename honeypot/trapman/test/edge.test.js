import { test } from 'node:test';
import assert from 'node:assert/strict';
import { connect } from 'node:net';
import { loadConfig } from '../src/config.js';
import { startApp } from '../src/app.js';

const SECRET = 'test-secret-test-secret-test-secret';
const start = (env = {}) => startApp(loadConfig({ TRAP_PORT: '0', DASH_PORT: '0', TRAP_DELAY_MS: '0', ...env }), SECRET, { persist: false });
// Sends the bytes as they are and waits until the server hangs up.
const raw = (port, text) => new Promise((resolve, reject) => { let out = ''; const s = connect(port, '127.0.0.1', () => s.write(text)); s.setTimeout(3000, () => s.destroy()).on('data', (c) => { out += c; }).on('close', () => resolve(out)).on('error', reject); });

for (const TRAP_COMPACT of ['', '1']) test(`no answer comes from Node itself, and every request is counted${TRAP_COMPACT && ', at real size'}`, async () => {
  const app = await start({ TRAP_COMPACT });
  try {
    const plain = await raw(app.port, 'GET / HTTP/1.1\r\nHost: www.tarnwick.localhost\r\nConnection: close\r\n\r\n');
    const expect = await raw(app.port, 'GET / HTTP/1.1\r\nHost: www.tarnwick.localhost\r\nExpect: something\r\nConnection: close\r\n\r\n');
    assert.match(expect, /^HTTP\/1\.1 200 OK\r\nServer: nginx\r\n/);
    assert.equal(expect.split('\r\n\r\n')[1].length, plain.split('\r\n\r\n')[1].length);
    const nameless = await raw(app.port, 'GET /old HTTP/1.1\r\n\r\n');
    assert.match(nameless, /^HTTP\/1\.1 400 Bad Request\r\nServer: nginx\r\n/); assert.match(nameless, /\r\nConnection: close\r\n/); assert.doesNotMatch(nameless, /chunked/);
    if (TRAP_COMPACT) assert.match(nameless, /<title>400 Bad Request<\/title>/);
    // Before HTTP/1.1 a request without a name was in order.
    assert.match(await raw(app.port, 'GET / HTTP/1.0\r\n\r\n'), /^HTTP\/1\.1 200 OK/);
    const [s] = app.telemetry.sessions.values();
    assert.equal(s.requests, 4); assert.deepEqual(s.recent.map((r) => r.status), [200, 200, 400, 200]);
  } finally { await app.close(); }
});
