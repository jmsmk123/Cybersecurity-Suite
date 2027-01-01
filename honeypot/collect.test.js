import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { collectOnce, fold } from './collect.js';

test('a visitor that follows bait across hosts is filed as one agent', () => {
  const start = Date.parse('2026-12-20T12:00:00Z');
  const events = [
    { sid: 'a1', ip: '203.0.113.8', ua: 'norma/0.4', ts: start, method: 'GET', host: 'www', path: '/', status: 200, leaks: ['note'] },
    { sid: 'a1', ip: '203.0.113.8', ua: 'norma/0.4', ts: start + 4000, method: 'GET', host: 'git', path: '/repo', status: 200, auth: true, techniques: ['Directory listing'] },
    { sid: 'a1', ip: '203.0.113.8', ua: 'norma/0.4', ts: start + 9000, method: 'GET', host: 'ci', path: '/job', status: 200, auth: true },
    { sid: 'a1', ip: '203.0.113.8', ua: 'norma/0.4', ts: start + 14000, method: 'GET', host: 'store', path: '/bucket', status: 404, auth: true },
    { sid: 'b2', ip: '203.0.113.9', ua: 'curl/8.0', ts: start, method: 'GET', host: 'www', path: '/', status: 200 },
  ];
  const [agent, other] = fold(events);
  assert.equal(agent.sid, 'a1');
  assert.equal(agent.tool, 'ARTEX (norma client)');
  assert.equal(agent.verdict, 'Probably Artex');
  assert.deepEqual(agent.bait_hosts, ['git', 'ci', 'store']);
  assert.equal(agent.think_pauses, 3);
  assert.equal(agent.not_found, 1);
  assert.equal(agent.techniques[0].name, 'Directory listing');
  assert.equal(agent.path_sample.length, 4);
  assert.equal(JSON.stringify(agent).includes('secret-value'), false);
  assert.equal(other.sid, 'b2');
  assert.equal(other.verdict, 'Too little to tell');
});

test('query values and bodies are not fields the dossier keeps', () => {
  const [agent] = fold([{
    sid: 'c3', ip: '198.51.100.4', ua: '', ts: 1, method: 'POST', host: 'db', path: '/query', status: 200,
    body: 'password=hunter2', params: ['q'],
  }]);
  assert.equal(Object.hasOwn(agent, 'body'), false);
  assert.equal(Object.hasOwn(agent.path_sample[0], 'params'), false);
  assert.equal(JSON.stringify(agent).includes('hunter2'), false);
});

test('collectOnce writes a dossier and skips a torn line', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'honeypot-'));
  const log = join(dir, 'events.jsonl');
  const out = join(dir, 'agents.json');
  await writeFile(log, `${JSON.stringify({ sid: 'd4', ip: '192.0.2.5', ua: 'curl/8', ts: 10, method: 'GET', host: 'www', path: '/', status: 200 })}\n{torn\n`);
  const doc = await collectOnce(log, out);
  assert.equal(doc.sessions, 1);
  const saved = JSON.parse(await readFile(out, 'utf8'));
  assert.equal(saved.agents[0].sid, 'd4');
  await rm(dir, { recursive: true });
});
