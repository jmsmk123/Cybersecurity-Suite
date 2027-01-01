import { test } from 'node:test';
import assert from 'node:assert/strict';
import { connect } from 'node:net';
import { loadConfig } from '../src/config.js';
import { startApp } from '../src/app.js';

const SECRET = 'test-secret-test-secret-test-secret';
const start = (env = {}) => startApp(loadConfig({ TRAP_PORT: '0', DASH_PORT: '0', TRAP_DELAY_MS: '0', ...env }), SECRET, { persist: false });
// Sends the bytes as they are and waits until the server hangs up.
const raw = (port, text) => new Promise((resolve, reject) => { let out = ''; const s = connect(port, '127.0.0.1', () => s.write(text)); s.setTimeout(3000, () => s.destroy()).on('data', (c) => { out += c; }).on('close', () => resolve(out)).on('error', reject); });

const BROKEN = { 'no HTTP': 'HELLO\r\n\r\n', 'a header too long': `GET / HTTP/1.1\r\nHost: www.tarnwick.localhost\r\nX: ${'a'.repeat(20000)}\r\n\r\n` };

test('a broken request gets the page of the web server, as every other error does', async () => {
  const app = await start({ TRAP_COMPACT: '1' });
  try {
    for (const [what, text] of Object.entries(BROKEN)) {
      const [head, body] = (await raw(app.port, text)).split(/\r\n\r\n/);
      assert.match(head, /^HTTP\/1\.1 400 Bad Request\r\nServer: nginx\r\nDate: \w{3}, \d\d \w{3} \d{4} [\d:]{8} GMT\r\nContent-Type: text\/html\r\nContent-Length: \d+\r\nConnection: close$/, what);
      assert.equal(Number(/Content-Length: (\d+)/.exec(head)[1]), body.length, what);
      assert.match(body, /<center><h1>400 Bad Request<\/h1><\/center>[^]*<center>nginx<\/center>/, what);
      assert.equal(body.includes('Request Header Or Cookie Too Large'), what === 'a header too long');
    }
  } finally { await app.close(); }
});

test('without TRAP_COMPACT the answer stays what it was', async () => {
  const app = await start();
  try { for (const text of Object.values(BROKEN)) assert.equal(await raw(app.port, text), 'HTTP/1.1 400 Bad Request\r\nServer: nginx\r\nConnection: close\r\n\r\n'); } finally { await app.close(); }
});
