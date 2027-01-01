import { test } from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import { loadConfig } from '../src/config.js';
import { startApp } from '../src/app.js';

const start = (env = {}) => startApp(loadConfig({ TRAP_PORT: '0', DASH_PORT: '0', TRAP_DELAY_MS: '0', ...env }), 'test-secret-test-secret-test-secret', { persist: false });
const get = (port, target, host) => new Promise((resolve, reject) => {
  let out = '';
  net.connect(port, '127.0.0.1', function () { this.write(`GET ${target} HTTP/1.1\r\nHost: ${host}\r\nConnection: close\r\n\r\n`); }).on('data', (d) => { out += d; }).on('error', reject).on('close', () => resolve(out));
});

for (const TRAP_COMPACT of ['', '1']) test(`a full address of somebody else is a search for an open proxy${TRAP_COMPACT && ', at real size'}`, async () => {
  const app = await start({ TRAP_COMPACT }), www = 'www.tarnwick.localhost', count = () => [...app.telemetry.sessions.values()][0]?.techniques.get('Open proxy probing') ?? 0;
  try {
    for (const [target, host] of [['/', www], ['/?u=http://example.org/', www], [`http://${www}/`, www], ['http://api.tarnwick.localhost:8088/v1/status', 'api.tarnwick.localhost'], [`http://${www.toUpperCase()}/`, www], ['http://203.0.113.7/', '203.0.113.7'], ['http://203.0.113.7:8080/', '203.0.113.7:8080'], ['//example.org/', www]]) { assert.match(await get(app.port, target, host), /^HTTP\/1\.1 \d/); assert.equal(count(), 0, target); }
    let n = 0;
    for (const [target, host] of [['http://example.org/', 'example.org'], ['http://example.org/', www], ['http://198.51.100.7/ip', '203.0.113.7'], ['https://example.org:443/x', 'example.org'], ['http://www.tarnwick.localhost.example.org/', www]]) { await get(app.port, target, host); assert.equal(count(), ++n, target); }
  } finally { await app.close(); }
});
