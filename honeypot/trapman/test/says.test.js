import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadConfig } from '../src/config.js';
import { startApp } from '../src/app.js';
import { request } from '../scripts/client.js';

const start = (env = {}) => startApp(loadConfig({ TRAP_PORT: '0', DASH_PORT: '0', TRAP_DELAY_MS: '0', ...env }), 'test-secret-test-secret-test-secret', { persist: false });

test('the status line of the web server uses the words of its page', async () => {
  const app = await start({ TRAP_COMPACT: '1', TRAP_MAX_ACTIVE: '1', TRAP_RATE: '0.1', TRAP_BURST: '4' }), ask = (method, more = {}) => request('http://www.tarnwick.localhost/', { port: app.port, method, ...more });
  const fits = (r, status, says) => { assert.equal(`${r.status} ${r.says}`, `${status} ${says}`); assert.ok(r.text.includes(`<title>${status} ${says}</title>`)); };
  try {
    fits(await ask('POST', { body: 'x' }), 405, 'Not Allowed');
    fits(await ask('POST', { body: 'x'.repeat(70000) }), 413, 'Request Entity Too Large');
    fits(await request('http://nobody-here.tarnwick.localhost/', { port: app.port }), 404, 'Not Found');
    // One place, and somebody who takes it: the next has to wait.
    const { port } = app, slow = new Promise((done) => { import('node:net').then(({ connect }) => { const s = connect(port, '127.0.0.1', () => { s.write('POST / HTTP/1.1\r\nHost: www.tarnwick.localhost\r\nContent-Length: 5\r\n\r\n'); setTimeout(() => done(s), 100); }); }); });
    const held = await slow;
    fits(await ask('GET'), 503, 'Service Temporarily Unavailable');
    held.destroy();
  } finally { await app.close(); }
});

test('the ordinary maze answers as before', async () => {
  const app = await start();
  try { assert.equal((await request('http://www.tarnwick.localhost/', { port: app.port, method: 'POST', body: 'x'.repeat(70000) })).says, 'Payload Too Large'); } finally { await app.close(); }
});
