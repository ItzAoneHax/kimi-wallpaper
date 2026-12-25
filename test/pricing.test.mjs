import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

const ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'kimi-wallpaper-pricing-test-'));
const HOME_DIR = path.join(ROOT, 'home');
const DATA_DIR = path.join(ROOT, 'data');
process.env.KIMI_CODE_HOME = HOME_DIR;
process.env.KIMI_WALLPAPER_HOME = DATA_DIR;

const { PRICING_DB_PATH, buildPricingDbFromApi, buildPricingSnapshot, loadPricingDb } = await import(
  '../lib/pricing.mjs'
);

test.after(() => {
  fs.rmSync(ROOT, { recursive: true, force: true });
});

test('bundled pricing database is loaded and materialized in the data directory', () => {
  const db = loadPricingDb();
  assert.ok(db);
  assert.equal(db.source, 'models.dev');
  assert.equal(db.currency, 'USD');
  assert.ok(db.models['kimi-k3.1-pro']);
  assert.ok(db.providers['opencode-go'].models['deepseek-v4.1-flash']);
  assert.ok(fs.existsSync(PRICING_DB_PATH));
});

test('models resolve to effective per-million token prices with cache fallbacks', () => {
  const snapshot = buildPricingSnapshot([
    'OpenCode Go/deepseek-v4.1-flash',
    'kimi-code/k3.1-pro',
    'Antigravity/gemini-4-neon',
    'Zhipu AI Coding Plan/glm-5.4',
    'ChatGPT Plan/gpt-6.2-sol',
    'unpriced/does-not-exist',
  ]);
  assert.equal(snapshot.source, 'models.dev');
  assert.equal(snapshot.unit, 'per_1m_tokens');

  const deepseek = snapshot.models['OpenCode Go/deepseek-v4.1-flash'];
  assert.deepEqual(deepseek, {
    input: 0.15,
    output: 0.6,
    cacheRead: 0.003,
    cacheWrite: 0.15,
    matched: 'deepseek-v4.1-flash',
  });

  const kimi = snapshot.models['kimi-code/k3.1-pro'];
  assert.deepEqual(kimi, {
    input: 2,
    output: 10,
    cacheRead: 0.2,
    cacheWrite: 2,
    matched: 'kimi-k3.1-pro',
  });

  const gemini = snapshot.models['Antigravity/gemini-4-neon'];
  assert.equal(gemini.input, 3);
  assert.equal(gemini.output, 15);
  assert.equal(gemini.cacheRead, 0.15);
  assert.equal(gemini.cacheWrite, 3);

  const glm = snapshot.models['Zhipu AI Coding Plan/glm-5.4'];
  assert.equal(glm.input, 1.4);
  assert.equal(glm.output, 4.4);
  assert.equal(glm.cacheRead, 0.26);
  assert.equal(glm.cacheWrite, 0);

  const gpt = snapshot.models['ChatGPT Plan/gpt-6.2-sol'];
  assert.equal(gpt.input, 2);
  assert.equal(gpt.output, 10);
  assert.equal(gpt.cacheRead, 0.1);
  assert.equal(gpt.cacheWrite, 2.5);

  assert.equal(snapshot.models['unpriced/does-not-exist'], undefined);
});

test('local pricing-db.json overrides entries for future models', () => {
  const db = JSON.parse(fs.readFileSync(PRICING_DB_PATH, 'utf8'));
  db.models['my-custom-model'] = { input: 1.5, output: 4.5, cache_read: 0.15 };
  fs.writeFileSync(PRICING_DB_PATH, JSON.stringify(db, null, 2));

  const snapshot = buildPricingSnapshot(['Custom Provider/my-custom-model']);
  assert.deepEqual(snapshot.models['Custom Provider/my-custom-model'], {
    input: 1.5,
    output: 4.5,
    cacheRead: 0.15,
    cacheWrite: 1.5,
    matched: 'my-custom-model',
  });
});

test('canonical builder prefers first-party prices and records provider aliases', () => {
  const db = buildPricingDbFromApi(
    {
      openai: {
        models: {
          'gpt-test': {
            cost: { input: 1, output: 2, cache_read: 0.1, cache_write: 1.25 },
          },
        },
      },
      opencode: {
        models: {
          'gpt-test': { cost: { input: 0.5, output: 1 } },
          'deepseek-test': { cost: { input: 0.2, output: 0.8 } },
        },
      },
    },
    { now: new Date('2026-01-02T00:00:00Z') }
  );
  assert.deepEqual(db.models['gpt-test'], {
    input: 1,
    output: 2,
    cache_read: 0.1,
    cache_write: 1.25,
  });
  assert.equal(db.models['deepseek-test'].input, 0.2);
  assert.equal(db.fetchedAt, '2026-01-02');
  assert.equal(db.providerAliases.kimicode, 'moonshotai');
});
