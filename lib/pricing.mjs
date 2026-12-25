import fs from 'node:fs';
import path from 'node:path';
import { DATA_DIR, PLUGIN_ROOT, ensureDataDir } from './paths.mjs';

export const PRICING_SOURCE_URL = 'https://models.dev/api.json';
export const PRICING_DB_VERSION = 1;
export const BUNDLED_PRICING_PATH = path.join(PLUGIN_ROOT, 'lib', 'pricing-db.json');
export const PRICING_DB_PATH = path.join(DATA_DIR, 'pricing-db.json');

// Curated providers: official first-party APIs plus large gateways. The
// built-in snapshot stays small while covering the models used by Kimi Code.
export const PRICING_PROVIDERS = [
  'openai',
  'anthropic',
  'google',
  'deepseek',
  'moonshotai',
  'zai',
  'zhipuai',
  'xai',
  'alibaba',
  'minimax',
  'xiaomi',
  'longcat',
  'opencode-go',
  'opencode',
  'novita-ai',
  'llmgateway',
  'venice',
];

const FAMILY_PROVIDERS = [
  [/^(kimi|k\d)/, ['moonshotai']],
  [/^deepseek/, ['deepseek']],
  [/^glm/, ['zai', 'zhipuai']],
  [/^gemini/, ['google']],
  [/^claude/, ['anthropic']],
  [/^(gpt|o1|o3|o4)/, ['openai']],
  [/^grok/, ['xai']],
  [/^qwen/, ['alibaba']],
  [/^minimax/, ['minimax']],
  [/^mimo/, ['xiaomi']],
  [/^longcat/, ['longcat']],
];

const DEFAULT_PROVIDER_ALIASES = {
  chatgptplan: 'openai',
  kimicode: 'moonshotai',
  zhipuaicodingplan: 'zai',
};

export function normalizeModelKey(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
}

function toRate(value) {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

function rawCostOf(model) {
  const cost = model && typeof model === 'object' ? model.cost : null;
  if (!cost || typeof cost !== 'object') return null;
  const input = toRate(cost.input);
  const output = toRate(cost.output);
  if (input === null || output === null) return null;
  const compact = { input, output };
  const cacheRead = toRate(cost.cache_read);
  const cacheWrite = toRate(cost.cache_write);
  if (cacheRead !== null) compact.cache_read = cacheRead;
  if (cacheWrite !== null) compact.cache_write = cacheWrite;
  return compact;
}

function providerRank(providerId, modelId) {
  const lower = String(modelId || '').toLowerCase();
  for (const [pattern, preferred] of FAMILY_PROVIDERS) {
    if (!pattern.test(lower)) continue;
    const index = preferred.indexOf(providerId);
    if (index >= 0) return index;
  }
  const index = PRICING_PROVIDERS.indexOf(providerId);
  return index >= 0 ? 100 + index : 10000;
}

export function buildPricingDbFromApi(api, options = {}) {
  const now = options.now instanceof Date ? options.now : new Date();
  const providers = {};
  for (const providerId of PRICING_PROVIDERS) {
    const provider = api && api[providerId];
    if (!provider || !provider.models || typeof provider.models !== 'object') continue;
    const models = {};
    for (const [rawId, model] of Object.entries(provider.models)) {
      const cost = rawCostOf(model);
      if (!cost) continue;
      const id = rawId.trim().toLowerCase();
      if (!id) continue;
      models[id] = cost;
    }
    if (Object.keys(models).length > 0) providers[providerId] = { models };
  }

  const best = new Map();
  for (const [providerId, provider] of Object.entries(providers)) {
    for (const [modelId, cost] of Object.entries(provider.models)) {
      const key = normalizeModelKey(modelId);
      if (!key) continue;
      const zero = cost.input === 0 && cost.output === 0;
      const score =
        providerRank(providerId, modelId) +
        (zero ? 5000 : 0) +
        (cost.cache_read === undefined ? 1 : 0) +
        (cost.cache_write === undefined ? 1 : 0);
      const previous = best.get(key);
      if (
        !previous ||
        score < previous.score ||
        (score === previous.score && modelId.length < previous.id.length)
      ) {
        best.set(key, { id: modelId, provider: providerId, cost, score });
      }
    }
  }

  const models = {};
  for (const entry of [...best.values()].sort((a, b) => a.id.localeCompare(b.id))) {
    models[entry.id] = entry.cost;
  }

  return {
    version: PRICING_DB_VERSION,
    source: options.source || 'models.dev',
    sourceUrl: options.sourceUrl || PRICING_SOURCE_URL,
    fetchedAt: now.toISOString().slice(0, 10),
    currency: 'USD',
    unit: 'per_1m_tokens',
    providerAliases: { ...DEFAULT_PROVIDER_ALIASES },
    providers,
    models,
  };
}

function normalizeDb(raw) {
  if (!raw || typeof raw !== 'object') return null;
  if (!raw.models || typeof raw.models !== 'object' || Array.isArray(raw.models)) return null;
  const providers =
    raw.providers && typeof raw.providers === 'object' && !Array.isArray(raw.providers)
      ? raw.providers
      : {};
  const providerAliases =
    raw.providerAliases && typeof raw.providerAliases === 'object' ? raw.providerAliases : {};
  return {
    ...raw,
    providers,
    providerAliases: { ...DEFAULT_PROVIDER_ALIASES, ...providerAliases },
  };
}

function readDbFile(file) {
  try {
    return normalizeDb(JSON.parse(fs.readFileSync(file, 'utf8')));
  } catch {
    return null;
  }
}

export function loadPricingDb() {
  const local = readDbFile(PRICING_DB_PATH);
  if (local) return local;
  const bundled = readDbFile(BUNDLED_PRICING_PATH);
  if (!bundled) return null;
  try {
    ensureDataDir();
    fs.copyFileSync(BUNDLED_PRICING_PATH, PRICING_DB_PATH);
  } catch {
    // The bundled snapshot still works even if the data directory is read-only.
  }
  return bundled;
}

function buildModelIndex(rawModels) {
  const map = new Map();
  if (!rawModels || typeof rawModels !== 'object') return map;
  for (const [id, rawCost] of Object.entries(rawModels)) {
    const cost = rawCostOf({ cost: rawCost });
    if (!cost) continue;
    const key = normalizeModelKey(id);
    if (!key) continue;
    const previous = map.get(key);
    if (!previous || id.length < previous.id.length) map.set(key, { id, cost });
  }
  return map;
}

function matchModel(map, modelRaw) {
  if (!map || map.size === 0) return null;
  const key = normalizeModelKey(modelRaw);
  if (!key) return null;
  if (map.has(key)) return map.get(key);

  // Allow short Kimi Code aliases such as `k3.1-pro` to match the canonical
  // `kimi-k3.1-pro` entry. Prefer the shortest suffix (least extra branding).
  if (key.length >= 3) {
    let suffix = null;
    let suffixLength = Infinity;
    for (const [candidateKey, entry] of map) {
      if (candidateKey.length <= key.length || !candidateKey.endsWith(key)) continue;
      if (candidateKey.length < suffixLength) {
        suffix = entry;
        suffixLength = candidateKey.length;
      }
    }
    if (suffix) return suffix;

    let longer = null;
    let longerLength = 0;
    for (const [candidateKey, entry] of map) {
      if (key.length <= candidateKey.length || !key.endsWith(candidateKey)) continue;
      if (candidateKey.length > longerLength) {
        longer = entry;
        longerLength = candidateKey.length;
      }
    }
    if (longer) return longer;
  }
  return null;
}

function effectiveRates(cost) {
  const input = toRate(cost.input);
  const output = toRate(cost.output);
  if (input === null || output === null) return null;
  const cacheRead = toRate(cost.cache_read);
  const cacheWrite = toRate(cost.cache_write);
  return {
    input,
    output,
    cacheRead: cacheRead === null ? input : cacheRead,
    cacheWrite: cacheWrite === null ? input : cacheWrite,
  };
}

function createPricingResolver(db) {
  const providers = new Map();
  for (const [providerId, provider] of Object.entries(db.providers || {})) {
    const key = normalizeModelKey(providerId);
    if (!key) continue;
    const models = buildModelIndex(provider && provider.models);
    if (models.size > 0) providers.set(key, { id: providerId, models });
  }
  const canonical = buildModelIndex(db.models);
  const aliases = new Map();
  for (const [alias, target] of Object.entries(db.providerAliases || {})) {
    const key = normalizeModelKey(alias);
    const value = normalizeModelKey(target);
    if (key && value) aliases.set(key, value);
  }

  return function resolve(modelAlias) {
    const raw = String(modelAlias || '').trim();
    if (!raw) return null;
    const slash = raw.lastIndexOf('/');
    const providerRaw = slash > 0 && slash < raw.length - 1 ? raw.slice(0, slash) : '';
    const modelRaw = slash > 0 && slash < raw.length - 1 ? raw.slice(slash + 1) : raw;

    const providerKey = normalizeModelKey(providerRaw);
    if (providerKey) {
      const target = aliases.get(providerKey) || providerKey;
      const provider = providers.get(target);
      if (provider) {
        const hit = matchModel(provider.models, modelRaw);
        if (hit) {
          const rates = effectiveRates(hit.cost);
          if (rates) return { ...rates, matched: hit.id };
        }
      }
    }

    const hit = matchModel(canonical, modelRaw);
    if (!hit) return null;
    const rates = effectiveRates(hit.cost);
    return rates ? { ...rates, matched: hit.id } : null;
  };
}

export function buildPricingSnapshot(modelAliases) {
  const db = loadPricingDb();
  const snapshot = {
    source: db && typeof db.source === 'string' ? db.source : '',
    currency: db && typeof db.currency === 'string' ? db.currency : 'USD',
    unit: db && typeof db.unit === 'string' ? db.unit : 'per_1m_tokens',
    fetchedAt: db && typeof db.fetchedAt === 'string' ? db.fetchedAt : '',
    models: {},
  };
  if (!db) return snapshot;
  const resolve = createPricingResolver(db);
  for (const alias of modelAliases) {
    const price = resolve(alias);
    if (price) snapshot.models[alias] = price;
  }
  return snapshot;
}
