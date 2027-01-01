// Builds one local dossier per visitor from Trapman's maze log.
// Request bodies and query values are not copied. Nothing is sent out.
import { open, mkdir, rename, stat, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { diagnose, toolOf, THINK_MIN, THINK_MAX } from './trapman/src/diagnosis.js';

const root = dirname(fileURLToPath(import.meta.url));
export const logPath = join(root, 'trapman', 'data', 'events.jsonl');
export const outPath = join(root, 'collection', 'agents.json');

const PATH_LIMIT = 40;

export function fold(events) {
  const bySid = new Map();
  for (const ev of events) {
    if (!ev || !ev.sid) continue;
    let session = bySid.get(ev.sid);
    if (!session) {
      session = {
        sid: ev.sid,
        ip: ev.ip || '',
        ua: ev.ua || '',
        first: ev.ts,
        last: ev.ts,
        prevTs: null,
        requests: 0,
        notFound: 0,
        limited: 0,
        blocked: 0,
        thinks: 0,
        quick: 0,
        tools: new Map(),
        techniques: new Map(),
        hosts: new Map(),
        links: new Set(),
        fingerprints: new Set(),
        paths: [],
      };
      bySid.set(ev.sid, session);
    }
    if (session.prevTs != null) {
      const gap = ev.ts - session.prevTs;
      if (gap >= THINK_MIN && gap <= THINK_MAX) session.thinks += 1;
      else session.quick += 1;
    }
    session.prevTs = ev.ts;
    session.last = ev.ts;
    session.ip = ev.ip || session.ip;
    session.ua = ev.ua || session.ua;
    session.requests += 1;
    if (ev.status === 404) session.notFound += 1;
    if (ev.status === 429) session.limited += 1;
    if (ev.blocked) session.blocked += 1;
    const tool = toolOf(ev.ua || '');
    session.tools.set(tool, (session.tools.get(tool) || 0) + 1);
    if (ev.fp) session.fingerprints.add(ev.fp);
    if (ev.cookie && ev.cookie !== ev.sid) session.links.add(ev.cookie);
    for (const name of ev.techniques || []) {
      session.techniques.set(name, (session.techniques.get(name) || 0) + 1);
    }
    const label = ev.host || '(unnamed)';
    let host = session.hosts.get(label);
    if (!host) session.hosts.set(label, host = { auth: false, requests: 0 });
    host.requests += 1;
    if (ev.leaks?.length || ev.reveals?.length) {
      if (!host.leak) host.leak = { ts: ev.ts };
    }
    if (ev.auth) {
      host.auth = true;
      if (host.leak) host.used = ev.ts;
    }
    if (session.paths.length < PATH_LIMIT) {
      session.paths.push({
        ts: ev.ts,
        method: ev.method,
        host: ev.host ?? null,
        path: ev.path,
        status: ev.status,
      });
    }
  }
  return [...bySid.values()].map(publish).sort(byInterest);
}

function publish(session) {
  const { verdict, evidence } = diagnose(session);
  const tool = [...session.tools.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || 'no user agent';
  return {
    sid: session.sid,
    ip: session.ip,
    user_agent: session.ua,
    tool,
    verdict,
    evidence,
    first_seen: Number.isFinite(session.first) ? new Date(session.first).toISOString() : null,
    last_seen: Number.isFinite(session.last) ? new Date(session.last).toISOString() : null,
    requests: session.requests,
    not_found: session.notFound,
    rate_limited: session.limited,
    blocked: session.blocked,
    think_pauses: session.thinks,
    hosts: [...session.hosts.keys()],
    bait_hosts: [...session.hosts].filter(([label, host]) => host.auth && label !== 'api').map(([label]) => label),
    techniques: [...session.techniques].sort((a, b) => b[1] - a[1]).map(([name, count]) => ({ name, count })),
    linked_sessions: [...session.links],
    fingerprints: [...session.fingerprints],
    path_sample: session.paths,
    path_sample_capped: session.requests > session.paths.length,
  };
}

function byInterest(a, b) {
  return rank(b.verdict) - rank(a.verdict) || b.requests - a.requests;
}

function rank(verdict) {
  if (verdict === 'Probably Artex') return 5;
  if (verdict === 'AI agent, or somebody by hand') return 4;
  if (verdict === 'Script that follows clues') return 3;
  if (verdict === 'Took bait' || verdict === 'Wordlist scan') return 2;
  if (verdict === 'Looking around') return 1;
  return 0;
}

export function dossier(events, source) {
  const sessions = fold(events);
  return {
    generated_at: new Date().toISOString(),
    source,
    note: 'Built from Trapman maze events. Request bodies and query values are not stored. Verdicts are Trapman rules of thumb.',
    sessions: sessions.length,
    agents: sessions,
  };
}

export function summaryLines(doc) {
  const lines = [`Agents observed: ${doc.sessions}`];
  for (const agent of doc.agents) {
    const hosts = agent.hosts.join(', ') || 'none';
    lines.push(`${agent.sid}  ${agent.ip}  ${agent.tool}  ${agent.verdict}  ${agent.requests} requests  hosts ${hosts}`);
  }
  return lines;
}

async function readEvents(path) {
  let handle;
  try {
    handle = await open(path, 'r');
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
  const text = await handle.readFile('utf8');
  await handle.close();
  const events = [];
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    try {
      events.push(JSON.parse(line));
    } catch {
      // A line still being written is picked up on the next pass.
    }
  }
  return events;
}

async function writeDossier(path, doc) {
  await mkdir(dirname(path), { recursive: true });
  const tmp = `${path}.tmp`;
  await writeFile(tmp, `${JSON.stringify(doc, null, 2)}\n`, { mode: 0o600 });
  await rename(tmp, path);
}

export async function collectOnce(log = logPath, out = outPath) {
  const doc = dossier(await readEvents(log), log);
  await writeDossier(out, doc);
  return doc;
}

async function watch(log, out) {
  let seen = -1;
  for (;;) {
    const size = await stat(log).then((info) => info.size, (err) => (err.code === 'ENOENT' ? 0 : Promise.reject(err)));
    if (size !== seen) {
      const doc = await collectOnce(log, out);
      for (const line of summaryLines(doc)) console.log(line);
      console.log(`Dossier: ${out}`);
      seen = size;
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
}

const launched = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (launched) {
  const follow = process.argv.includes('--watch');
  if (follow) {
    watch(logPath, outPath).catch((err) => {
      console.error(err.message);
      process.exit(1);
    });
  } else {
    const doc = await collectOnce();
    for (const line of summaryLines(doc)) console.log(line);
    console.log(`Dossier: ${outPath}`);
  }
}
