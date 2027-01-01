import { test } from 'node:test';
import assert from 'node:assert/strict';
import { connect } from 'node:net';
import { loadConfig } from '../src/config.js';
import { startApp } from '../src/app.js';

const SECRET = 'test-secret-test-secret-test-secret';
const start = (env = {}) => startApp(loadConfig({ TRAP_PORT: '0', DASH_PORT: '0', TRAP_DELAY_MS: '0', ...env }), SECRET, { persist: false });
// Sends the bytes as they are and waits until the server hangs up.
const raw = (port, text) => new Promise((resolve, reject) => { let out = ''; const s = connect(port, '127.0.0.1', () => s.write(text)); s.setTimeout(3000, () => s.destroy()).on('data', (c) => { out += c; }).on('close', () => resolve(out)).on('error', reject); });

test('a climb out of the folder is recognised, although the path is tidied up', async () => {
  const app = await start(), send = (path) => raw(app.port, `GET ${path} HTTP/1.1\r\nHost: www.tarnwick.localhost\r\nConnection: close\r\n\r\n`);
  const kinds = () => [...app.telemetry.sessions.values()][0]?.techniques.get('Path traversal') ?? 0;
  try {
    for (const path of ['/news', '/a..b/c', '/news?next=..', '/...', '/news/./2']) await send(path);
    assert.equal(kinds(), 0);
    let n = 0;
    for (const path of ['/a/../../windows/win.ini', '/static/%2e%2e/%2E%2E/boot.ini', '/..%2f..%2fboot.ini', '/x/..']) { await send(path); assert.equal(kinds(), ++n, path); }
  } finally { await app.close(); }
});

test('a step up inside the site is labelled but blocks nobody, a climb out of it does', async () => {
  const app = await start({ TRAP_FIREWALL: '1', TRAP_TRUST_PROXY: '1' });
  let n = 0;
  // Every request comes from a visitor of its own, so that no block lasts into the next.
  const send = async (path, body = '') => {
    const ip = `10.0.1.${++n}`;
    const out = await raw(app.port, `${body ? 'POST' : 'GET'} ${path} HTTP/1.1\r\nHost: www.tarnwick.localhost\r\nX-Forwarded-For: ${ip}\r\nContent-Length: ${body.length}\r\nConnection: close\r\n\r\n${body}`);
    return { blocked: out.includes('Request blocked'), kinds: [...app.telemetry.sessions.values()].find((s) => s.ip === ip)?.techniques };
  };
  try {
    for (const path of ['/vendor/../', '/handover/../', '/a/b/../../news', '/a/..', '/a/./../news', '/a/%2e%2e/news', '/a/..\\news', 'http://www.tarnwick.localhost/a/../news']) {
      const r = await send(path); assert.equal(r.blocked, false, path); assert.equal(r.kinds.get('Path traversal'), 1, path);
    }
    for (const path of ['/../', 'http://www.tarnwick.localhost/../../x', '/a\\..\\..\\x', '/a/../../windows/win.ini', '/a/./../../x', '/a//../../x', '/%2e%2e/x', '/a/../news?file=../../x', '/a/../etc/passwd', "/a/../news?q=1'%20or%20'1'='1"]) assert.equal((await send(path)).blocked, true, path);
    assert.equal((await send('/a/../news', 'file=../../x')).blocked, true, 'in what is sent along');
  } finally { await app.close(); }
});
