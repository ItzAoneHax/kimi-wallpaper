import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

const ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'kimi-wallpaper-stats-test-'));
const HOME_DIR = path.join(ROOT, 'home');
const SESSIONS_DIR = path.join(HOME_DIR, 'sessions');
const DATA_DIR = path.join(ROOT, 'data');
const WEB_DIR = path.join(ROOT, 'web');
process.env.KIMI_CODE_HOME = HOME_DIR;
process.env.KIMI_WALLPAPER_HOME = DATA_DIR;
fs.mkdirSync(SESSIONS_DIR, { recursive: true });
fs.mkdirSync(WEB_DIR, { recursive: true });

const { ensureStatsAsset, statsFileFor } = await import('../lib/stats.mjs');

function appendWire(file, events) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const text = events.map((event) => JSON.stringify(event)).join('\n') + '\n';
  fs.appendFileSync(file, text);
}

function usageRecord(model, usage, time, scope = 'turn') {
  return { type: 'usage.record', agentId: 'main', model, usage, usageScope: scope, time };
}

function stepEnd(time) {
  return {
    type: 'context.append_loop_event',
    agentId: 'main',
    time,
    event: { type: 'step.end', usage: { output: 1 } },
  };
}

const DAY1 = new Date(2026, 11, 15, 10, 0, 0).getTime();
const DAY2 = new Date(2026, 11, 16, 11, 0, 0).getTime();

const SESSION_A = path.join(SESSIONS_DIR, 'wm_a', 'session_one');
const SESSION_B = path.join(SESSIONS_DIR, 'wm_b', 'session_two');

fs.mkdirSync(path.join(SESSION_A, 'agents', 'main'), { recursive: true });
fs.mkdirSync(path.join(SESSION_A, 'agents', 'agent-0'), { recursive: true });
fs.writeFileSync(
  path.join(SESSION_A, 'state.json'),
  JSON.stringify({
    id: 'session_one',
    cwd: 'D:\\Repo\\Alpha',
    archived: false,
    createdAt: DAY1,
    updatedAt: DAY1 + 5000,
  })
);
appendWire(path.join(SESSION_A, 'agents', 'main', 'wire.jsonl'), [
  { type: 'profile.bind', agentId: 'main', modelAlias: 'kimi-code/k3.1-pro', time: DAY1 },
  { type: 'context.append_message', agentId: 'main', time: DAY1, message: { role: 'user', content: [] } },
  { type: 'turn.prompt', agentId: 'main', origin: { kind: 'user' }, time: DAY1 },
  usageRecord(
    'kimi-code/k3.1-pro',
    { inputOther: 100, inputCacheRead: 300, inputCacheCreation: 50, output: 20 },
    DAY1
  ),
  stepEnd(DAY1 + 1000),
  usageRecord(
    'kimi-code/k3.1-pro',
    { inputOther: 9999, inputCacheRead: 0, inputCacheCreation: 0, output: 9999 },
    DAY1,
    'session'
  ),
]);
appendWire(path.join(SESSION_A, 'agents', 'agent-0', 'wire.jsonl'), [
  { type: 'profile.bind', agentId: 'agent-0', modelAlias: 'Antigravity/gemini-4-neon', time: DAY1 },
  usageRecord(
    'Antigravity/gemini-4-neon',
    { inputOther: 10, inputCacheRead: 90, inputCacheCreation: 0, output: 5 },
    DAY1
  ),
  stepEnd(DAY1 + 2000),
]);

fs.mkdirSync(path.join(SESSION_B, 'agents', 'main'), { recursive: true });
fs.writeFileSync(
  path.join(SESSION_B, 'state.json'),
  JSON.stringify({
    id: 'session_two',
    cwd: 'D:/Repo/Alpha',
    archived: true,
    createdAt: DAY2,
    updatedAt: DAY2 + 1000,
  })
);
appendWire(path.join(SESSION_B, 'agents', 'main', 'wire.jsonl'), [
  { type: 'profile.bind', agentId: 'main', modelAlias: 'kimi-code/k3.1-pro', time: DAY2 },
  { type: 'turn.prompt', agentId: 'main', origin: { kind: 'user' }, time: DAY2 },
  usageRecord(
    'kimi-code/k3.1-pro',
    { inputOther: 200, inputCacheRead: 0, inputCacheCreation: 0, output: 10 },
    DAY2
  ),
  stepEnd(DAY2 + 1000),
]);
fs.writeFileSync(
  path.join(HOME_DIR, 'projects.json'),
  JSON.stringify({
    projects: {
      wm_a: { root: 'D:/Repo/Alpha', name: 'Alpha Project' },
    },
  })
);

test.after(() => {
  fs.rmSync(ROOT, { recursive: true, force: true });
});

test('stats asset aggregates main and subagent usage, archive, messages and cache', () => {
  const first = ensureStatsAsset(WEB_DIR);
  assert.equal(first.ok, true);
  assert.equal(first.changed, true);
  assert.equal(first.sessions, 2);
  assert.equal(first.projects, 1);
  const file = statsFileFor(WEB_DIR);
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.equal(data.projects.length, 1);
  assert.equal(data.projects[0].name, 'Alpha Project');
  assert.equal(data.projects[0].id, 'd:/repo/alpha');
  assert.equal(data.sessions.length, 2);

  const buckets = data.buckets['d:/repo/alpha'];
  const day1 = buckets.current['2026-12-15'];
  assert.ok(day1);
  assert.deepEqual(day1.models['kimi-code/k3.1-pro'], [450, 20, 300, 50]);
  assert.deepEqual(day1.models['Antigravity/gemini-4-neon'], [100, 5, 90, 0]);
  assert.equal(day1.mainTokens, 470);
  assert.equal(day1.subTokens, 105);
  assert.equal(day1.messages, 3);

  const day2 = buckets.history['2026-12-16'];
  assert.ok(day2);
  assert.deepEqual(day2.models['kimi-code/k3.1-pro'], [200, 10, 0, 0]);
  assert.equal(day2.messages, 2);
  assert.equal(data.sessions.find((item) => item.id === 'session_two').archived, true);

  assert.equal(data.version, 2);
  assert.ok(Array.isArray(data.books));
  assert.ok(data.books.length >= 200);
  assert.deepEqual(data.books[0], { name: '了不起的盖茨比', tokens: 65758 });
  const bookNames = new Set(data.books.map((book) => book.name));
  assert.equal(bookNames.size, data.books.length);
  for (const book of data.books) {
    assert.equal(typeof book.name, 'string');
    assert.ok(book.name.length > 0);
    assert.ok(Number(book.tokens) > 0);
  }
  assert.equal(data.pricing.source, 'models.dev');
  assert.equal(data.pricing.currency, 'USD');
  const kimiPrice = data.pricing.models['kimi-code/k3.1-pro'];
  assert.ok(kimiPrice);
  assert.equal(kimiPrice.input, 2);
  assert.equal(kimiPrice.output, 10);
  assert.equal(kimiPrice.cacheRead, 0.2);
  assert.equal(kimiPrice.cacheWrite, 2);
  const geminiPrice = data.pricing.models['Antigravity/gemini-4-neon'];
  assert.ok(geminiPrice);
  assert.equal(geminiPrice.input, 3);
  assert.equal(geminiPrice.output, 15);
  assert.equal(geminiPrice.cacheRead, 0.15);
  assert.ok(fs.existsSync(path.join(DATA_DIR, 'pricing-db.json')));
});

test('stats asset skips unchanged writes and picks up appended events', () => {
  const before = fs.statSync(statsFileFor(WEB_DIR)).mtimeMs;
  const again = ensureStatsAsset(WEB_DIR);
  assert.equal(again.changed, false);
  assert.equal(fs.statSync(statsFileFor(WEB_DIR)).mtimeMs, before);

  appendWire(path.join(SESSION_B, 'agents', 'main', 'wire.jsonl'), [
    usageRecord(
      'kimi-code/k3.1-pro',
      { inputOther: 50, inputCacheRead: 50, inputCacheCreation: 0, output: 10 },
      DAY2 + 500
    ),
  ]);
  const updated = ensureStatsAsset(WEB_DIR);
  assert.equal(updated.changed, true);
  const data = JSON.parse(fs.readFileSync(statsFileFor(WEB_DIR), 'utf8'));
  assert.deepEqual(data.buckets['d:/repo/alpha'].history['2026-12-16'].models['kimi-code/k3.1-pro'], [
    300, 20, 50, 0,
  ]);
});
