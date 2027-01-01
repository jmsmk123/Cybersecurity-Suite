// Parts of the group that write Turkish, with TRAP_COMPACT=1 and TRAP_LANGUAGE=tr.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadConfig } from '../src/config.js';
import { makeSeed } from '../src/seed.js';
import { makeWorld } from '../src/world.js';
import { makeServices } from '../src/services.js';
import { Adapt } from '../src/adapt.js';
import { AFFAIRS } from '../src/letters.js';
import { TURKISH } from '../src/letters.tr.js';

const SID = '0a0b0c0d', w = makeWorld(makeSeed('tongue-tongue-tongue-tongue-1'), loadConfig({ TRAP_COMPACT: '1', TRAP_LANGUAGE: 'tr' })), adapt = new Adapt({ world: w, on: false }), handle = makeServices(w, adapt);
const ask = (label, path) => { const u = new URL(path, 'http://x'), out = adapt.during(w.epoch, () => handle({ host: w.resolve(w.hostName(label)), path: u.pathname, q: u.searchParams, method: 'GET', sid: SID, auth: true, requestId: 'x', now: w.epoch, reveals: [] })); return /^[{[]/.test(out.body) ? JSON.parse(out.body) : out.body; };
const parts = Array.from({ length: 400 }, (_, i) => `mail-${w.compact.place(i + 1)}-01`), turkish = parts.filter((l) => w.vary.tongue(l)), box = turkish[0];
const letters = (label, boxes) => boxes.flatMap((n) => ask(label, `/api/mailboxes/${n}`).items.map((m) => ask(label, m.href)));
const mails = letters(box, Array.from({ length: 40 }, (_, i) => i + 1)), isTurkish = (m) => TURKISH.hi.some((h) => m.body.startsWith(h.split('{')[0].trim() || '\0')) || /^\S+ merhaba,/.test(m.body);

test('some parts write Turkish, the company itself does not', () => {
  assert.ok(turkish.length > 25 && turkish.length < 80, `${turkish.length} of ${parts.length}`);
  for (const l of ['mail', 'mail-gdn-01', 'db-ham-01']) assert.equal(w.vary.tongue(l), null);
  assert.ok(letters('mail', [1, 2, 3, 4, 5, 6]).every((m) => !isTurkish(m) && !m.subject.startsWith(TURKISH.reply)));
  assert.ok(TURKISH.towns.includes(w.compact.sites(box)[0][1]));
});

test('without the setting everybody writes English, and a wrong one is refused', () => {
  const plain = makeWorld(makeSeed('tongue-tongue-tongue-tongue-1'), loadConfig({ TRAP_COMPACT: '1' }));
  for (const l of parts) assert.equal(plain.vary.tongue(l), null);
  assert.ok(!TURKISH.towns.includes(plain.compact.sites(box)[0][1]));
  assert.deepEqual(loadConfig({ TRAP_COMPACT: '1', TRAP_LANGUAGE: ' TR, tr' }).languages, ['tr']); assert.deepEqual(loadConfig({}).languages, []);
  for (const wrong of ['turkish', 'tr;xx', 'constructor']) assert.throws(() => loadConfig({ TRAP_COMPACT: '1', TRAP_LANGUAGE: wrong }), /TRAP_LANGUAGE must be/, wrong);
  assert.throws(() => loadConfig({ TRAP_LANGUAGE: 'tr' }), /TRAP_COMPACT/);
});

test('a letter is in one language from the greeting to the end', () => {
  const tr = mails.filter(isTurkish), en = mails.filter((m) => !isTurkish(m));
  assert.ok(tr.length > en.length && en.length > 10, `${tr.length} Turkish, ${en.length} English`);
  for (const m of tr) { assert.ok(TURKISH.bye.some((b) => m.body.includes(`\n${b}\n`)), m.body); assert.ok(!/\b(the|and|with|token|message|January|December|November)\b/.test(m.body.split('\n\n').slice(0, -1).join(' ')) && !m.subject.startsWith('Re: '), m.body); }
  for (const m of en) assert.ok(!TURKISH.bye.some((b) => m.body.includes(`\n${b}\n`)) && !m.subject.startsWith(TURKISH.reply), m.body);
  for (const m of mails) assert.ok(!/undefined|\{\w+\}/.test(m.body), m.body);
  // Nobody writes about himself as if about somebody else.
  for (const m of tr) { const blocks = m.body.trim().split('\n\n'), name = blocks.at(-1).split('\n').at(-2); assert.ok(!blocks.slice(1, -1).join(' ').includes(name), m.body); }
  // An answer has the language of the letter before it.
  for (const m of mails.filter((x) => x.thread)) assert.equal(isTurkish(ask(box, m.thread)), isTurkish(m));
});

test('nobody is spoken of in a letter that he writes or gets, in English either', () => {
  // Without the setting, so that all of it is English. Some parts had such a letter before.
  const world = makeWorld(makeSeed('tongue-tongue-tongue-tongue-1'), loadConfig({ TRAP_COMPACT: '1' })), serve = makeServices(world), names = new Map();
  const read = (label, path) => JSON.parse(serve({ host: world.resolve(world.hostName(label)), path, q: new URLSearchParams(), method: 'GET', sid: SID, auth: true, requestId: 'x', now: world.epoch, reveals: [] }).body);
  let n = 0;
  for (const label of parts.slice(0, 12)) for (let b = 1; b <= 25; b++) for (const head of read(label, `/api/mailboxes/${b}`).items) {
    const m = read(label, head.href), blocks = m.body.trim().split('\n\n'), writer = blocks.at(-1).split('\n').at(-2), text = blocks.slice(1, -1).join(' ');
    names.set(m.from, writer); n++;
    assert.ok(!text.includes(writer), m.body); if (names.has(m.to)) assert.ok(!text.includes(names.get(m.to)), m.body);
  }
  assert.ok(n > 3000, `${n}`);
});

test('the affairs have the form of the English ones, and no name has an ending', () => {
  // Endings follow the vowels of a name that is not known yet, and so do the words
  // "da" and "mi" after it: "Yılmaz da", but "Demir de".
  const ending = /\}(?:['’\p{L}]|\s+(?:[dt][ae]|m[ıiuü]\p{L}*)(?!\p{L}))/u;
  for (const s of ['{town}da', "{town}'da", '{who} da biliyor', '{who} de.', '{who} mi?', '{who} mıydı?']) assert.match(s, ending); assert.doesNotMatch('{who} dağıtıyor, {who} ile, {town} ofisinde', ending);
  assert.deepEqual(Object.keys(TURKISH.AFFAIRS), Object.keys(AFFAIRS));
  for (const a of Object.values(TURKISH.AFFAIRS).flat()) {
    assert.equal(a.lines.length, 5, a.subject); assert.equal(new Set(a.lines).size, 5);
    for (const line of a.lines) { assert.doesNotMatch(line, ending); assert.ok(/^[\p{Lu}\d{]/u.test(line) && /[.?!]$/.test(line), line); }
  }
  // The sentences around it: every way they can come out.
  const around = new Set(); for (let i = 0; i < 5 * 7 ** 3; i++) around.add(TURKISH.more((l, k) => l[(k === 0 ? i % 5 : Math.floor(i / (5 * 7 ** (k - 1)))) % l.length]));
  assert.ok(around.size > 60, `${around.size}`);
  for (const s of [...around, ...TURKISH.lead, ...TURKISH.nolead, ...TURKISH.hi]) assert.doesNotMatch(s, ending);
});

test('a lead in a Turkish letter works', () => {
  let n = 0;
  for (const m of mails.filter(isTurkish)) for (const [t] of m.body.matchAll(/[\w.-]{22,50}/g)) if (w.isToken(t)) { const host = new RegExp(`([a-z0-9-]+)\\.${w.base.replace('.', '\\.')}`).exec(m.body)[1]; assert.equal(w.checkCred(host, t), SID, m.body); n++; }
  assert.ok(n > 5, `${n}`);
});

test('the search finds Turkish words, with and without their own letters', () => {
  assert.match(ask(box, '/'), /q=fatura/); assert.match(ask('mail', '/'), /q=invoice/);
  const total = (q) => ask(box, `/api/search?q=${encodeURIComponent(q)}`).total;
  assert.ok(total('fatura') > 0); assert.ok(total('ödeme') > 0); assert.equal(total('ödeme'), total('odeme')); assert.equal(total('ÖDEME'), total('odeme'));
});

test('people in a Turkish part are paid into Turkish accounts, all others as before', () => {
  const db = box.replace('mail', 'db'), slips = (world, label) => Array.from({ length: 200 }, (_, i) => world.vary.payslip(label, i + 1).account);
  assert.ok(slips(w, db).every((a) => /^TR\*\* \*{4} \*{4} \d{4}$/.test(a)));
  const other = parts.find((l) => !w.vary.tongue(l)).replace('mail', 'db'), off = makeWorld(makeSeed('tongue-tongue-tongue-tongue-1'), loadConfig({ TRAP_COMPACT: '1' }));
  assert.deepEqual(slips(w, other), slips(off, other)); assert.ok(slips(off, db).every((a) => !a.startsWith('TR')));
});

test('addresses of people with Turkish names are plain', () => {
  const people = Array.from({ length: 90 }, (_, i) => w.vary.member(box, i + 1));
  assert.ok(people.every((p) => !TURKISH.last.some((x) => p.name.includes(`${x}-`))));
  assert.ok(people.filter((p) => /[ğışçöüİŞÇÖÜ]/.test(p.name)).length > 20); assert.ok(people.every((p) => /^[a-z0-9._-]+$/.test(p.login) && /^[a-z0-9.@-]+$/.test(p.email)));
});
