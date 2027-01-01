import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadConfig } from '../src/config.js';
import { startApp } from '../src/app.js';
import { isCallback } from '../src/traces.js';
import { request } from '../scripts/client.js';

const start = (env = {}) => startApp(loadConfig({ TRAP_PORT: '0', DASH_PORT: '0', TRAP_DELAY_MS: '0', ...env }), 'test-secret-test-secret-test-secret', { persist: false });

test('only an address of their own at a callback service makes two visitors one operator', async () => {
  const app = await start({ TRAP_TRUST_PROXY: '1' });
  const send = (ip, host) => request(`http://www.tarnwick.localhost/?u=http://${host}/`, { port: app.port, headers: { 'x-forwarded-for': ip } });
  const operators = () => app.telemetry.overview().totals.operators;
  try {
    for (const [i, host] of ['oast.fun', 'www.dnslog.cn', 'app.interact.sh'].entries()) for (const n of [1, 2]) await send(`192.0.2.${10 * i + n}`, host);
    assert.equal(operators(), 6);
    const kinds = app.telemetry.view('all').knowledge.report().traces.map((t) => [t.kind, t.value]);
    assert.ok(kinds.every(([kind]) => kind !== 'Callback address') && kinds.some(([kind, v]) => kind === 'Address in a payload' && v === 'oast.fun'), 'still shown');
    for (const n of [1, 2]) await send(`198.51.100.${n}`, 'k3jd9.oast.fun');
    assert.equal(operators(), 7);
    for (const h of ['a.b.oast.fun', '.oast.fun', 'x1.dnslog.cn', 'ab12.ngrok.io', 'ab12.eu.ngrok.io', 'x.tcp.ngrok.io', 'wwwx.ceye.io']) assert.ok(isCallback(h), h);
    for (const h of ['oast.fun', 'ngrok.io', 'notoast.fun', '0.tcp.ngrok.io', '12.tcp.eu.ngrok.io', '4.tcp.us-cal-1.ngrok.io']) assert.ok(!isCallback(h), h);
  } finally { await app.close(); }
});
