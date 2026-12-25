import fs from 'node:fs';
import path from 'node:path';
import {
  DATA_DIR,
  INPAGE_ASSET_DIR,
  KIMI_CODE_HOME,
  SESSIONS_DIR,
  ensureDataDir,
  readJson,
  writeJson,
  writeTextAtomic,
} from './paths.mjs';
import { buildPricingSnapshot } from './pricing.mjs';
import { REFERENCE_BOOKS } from './books.mjs';

export const STATS_ASSET_NAME = 'stats.json';
export const STATS_VERSION = 2;
export const BOOK_TOKENS = 65758;
export const BOOKS = REFERENCE_BOOKS;

const CACHE_VERSION = 2;
const CACHE_PATH = path.join(DATA_DIR, 'stats-cache.json');
const MAX_CACHED_DAYS = 2000;

let loadedCache = null;

function readCache() {
  if (loadedCache) return loadedCache;
  const raw = readJson(CACHE_PATH, null);
  if (
    raw &&
    typeof raw === 'object' &&
    raw.version === CACHE_VERSION &&
    raw.files &&
    typeof raw.files === 'object'
  ) {
    loadedCache = { version: CACHE_VERSION, files: { ...raw.files } };
  } else {
    loadedCache = { version: CACHE_VERSION, files: {} };
  }
  return loadedCache;
}

function toNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function toMillis(value) {
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || value <= 0) return 0;
    return value > 1e12 ? value : value * 1000;
  }
  if (typeof value === 'string' && value.trim()) {
    if (/^\d+(\.\d+)?$/.test(value.trim())) return toMillis(Number(value));
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

function pad2(n) {
  return n < 10 ? `0${n}` : String(n);
}

function localDay(ms) {
  const date = new Date(ms);
  if (!Number.isFinite(date.getTime())) return '';
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

function normalizeRoot(value) {
  let text = String(value || '').trim();
  if (!text) return '';
  text = text.replace(/\\/g, '/').replace(/\/+$/, '');
  if (/^[a-z]:/.test(text)) text = `${text[0].toUpperCase()}${text.slice(1)}`;
  return text;
}

function projectKey(root) {
  return root.toLowerCase();
}

function projectNameFromRoot(root) {
  const clean = root.replace(/\/+$/, '');
  const base = clean.split('/').filter(Boolean).pop() || clean;
  return base || '未命名项目';
}

function readProjectNames() {
  const names = new Map();
  const add = (root, name) => {
    const normalized = normalizeRoot(root);
    if (!normalized) return;
    const key = projectKey(normalized);
    const cleanName = typeof name === 'string' && name.trim() ? name.trim() : '';
    if (cleanName) names.set(key, cleanName);
    else if (!names.has(key)) names.set(key, projectNameFromRoot(normalized));
  };
  for (const file of ['projects.json', 'workspaces.json']) {
    const data = readJson(path.join(KIMI_CODE_HOME, file), null);
    if (!data || typeof data !== 'object') continue;
    const groups = [data.projects, data.workspaces].filter(
      (group) => group && typeof group === 'object' && !Array.isArray(group)
    );
    for (const group of groups) {
      for (const item of Object.values(group)) {
        if (!item || typeof item !== 'object') continue;
        add(item.root, item.name);
      }
    }
  }
  return names;
}

function emptyDay() {
  return { models: {}, prompts: 0, steps: 0 };
}

// Only the lines that affect stats are parsed. Most of a wire file is tool
// output and prompt text, so this pre-filter cuts startup scans dramatically.
function parseWireFile(file, stamp) {
  let stat;
  try {
    stat = fs.statSync(file);
  } catch {
    return null;
  }
  let content;
  try {
    content = fs.readFileSync(file, 'utf8');
  } catch {
    return null;
  }

  const days = {};
  let currentModel = '';
  let lastTime = stat.mtimeMs;
  let first = 0;
  let last = 0;

  const noteTime = (ms, day) => {
    if (!ms) return;
    if (!first || ms < first) first = ms;
    if (ms > last) last = ms;
    if (day && !days[day]) days[day] = emptyDay();
  };

  for (const line of content.split(/\r?\n/)) {
    if (!line) continue;
    if (
      !line.includes('"usage.record"') &&
      !line.includes('"turn.prompt"') &&
      !line.includes('"step.end"') &&
      !line.includes('"profile.bind"')
    ) {
      continue;
    }
    let event;
    try {
      event = JSON.parse(line);
    } catch {
      continue;
    }
    if (!event || typeof event !== 'object') continue;
    const time = toMillis(event.time) || lastTime;
    if (event.time !== undefined) {
      const parsed = toMillis(event.time);
      if (parsed) lastTime = parsed;
    }
    const type = event.type;

    if (type === 'profile.bind') {
      if (typeof event.modelAlias === 'string' && event.modelAlias.trim()) {
        currentModel = event.modelAlias.trim();
      }
      continue;
    }

    if (type === 'context.append_loop_event') {
      const inner = event.event && typeof event.event === 'object' ? event.event : null;
      if (inner && inner.type === 'step.end') {
        const day = localDay(time);
        noteTime(time, day);
        days[day].steps += 1;
      }
      continue;
    }

    if (type === 'step.end') {
      const day = localDay(time);
      noteTime(time, day);
      days[day].steps += 1;
      continue;
    }

    if (type === 'turn.prompt') {
      const origin = event.origin && typeof event.origin === 'object' ? event.origin : null;
      if (origin && (origin.kind === 'system' || origin.kind === 'reminder')) continue;
      const day = localDay(time);
      noteTime(time, day);
      days[day].prompts += 1;
      continue;
    }

    if (type === 'usage.record') {
      if (event.usageScope === 'session') continue;
      const usage = event.usage && typeof event.usage === 'object' ? event.usage : null;
      if (!usage) continue;
      const model =
        (typeof event.model === 'string' && event.model.trim()) || currentModel || '未知模型';
      if (typeof event.model === 'string' && event.model.trim()) currentModel = event.model.trim();
      const other = Math.max(0, Math.round(toNumber(usage.inputOther)));
      const cacheRead = Math.max(0, Math.round(toNumber(usage.inputCacheRead)));
      const creation = Math.max(0, Math.round(toNumber(usage.inputCacheCreation)));
      const output = Math.max(0, Math.round(toNumber(usage.output)));
      const input = other + cacheRead + creation;
      if (input <= 0 && output <= 0) continue;
      const day = localDay(time);
      noteTime(time, day);
      const entry = days[day];
      const prev = entry.models[model];
      if (prev) {
        prev[0] += input;
        prev[1] += output;
        prev[2] += cacheRead;
        prev[3] += creation;
      } else {
        entry.models[model] = [input, output, cacheRead, creation];
      }
    }
  }

  // Trim trailing/empty days so the cache never grows with malformed files.
  for (const [day, entry] of Object.entries(days)) {
    const modelValues = Object.values(entry.models);
    const hasModels = modelValues.length > 0;
    if (!hasModels && entry.prompts === 0 && entry.steps === 0) delete days[day];
  }
  const dayKeys = Object.keys(days).sort();
  if (dayKeys.length > MAX_CACHED_DAYS) {
    for (const day of dayKeys.slice(0, dayKeys.length - MAX_CACHED_DAYS)) delete days[day];
  }

  return {
    stamp,
    first,
    last,
    days,
    activeModel: currentModel,
  };
}

function readState(file) {
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function listAgentWires(sessionDir) {
  const agentsDir = path.join(sessionDir, 'agents');
  let entries = [];
  try {
    entries = fs.readdirSync(agentsDir, { withFileTypes: true });
  } catch {
    return [];
  }
  const out = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const wire = path.join(agentsDir, entry.name, 'wire.jsonl');
    try {
      if (!fs.statSync(wire).isFile()) continue;
    } catch {
      continue;
    }
    out.push({ agent: entry.name, wire });
  }
  out.sort((a, b) => (a.agent === 'main' ? -1 : b.agent === 'main' ? 1 : a.agent.localeCompare(b.agent)));
  return out;
}

function listSessions() {
  const out = [];
  let workspaces = [];
  try {
    workspaces = fs.readdirSync(SESSIONS_DIR, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const workspace of workspaces) {
    if (!workspace.isDirectory() || !workspace.name.startsWith('wm_')) continue;
    const workspaceDir = path.join(SESSIONS_DIR, workspace.name);
    let sessions = [];
    try {
      sessions = fs.readdirSync(workspaceDir, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const session of sessions) {
      if (!session.isDirectory() || !session.name.startsWith('session_')) continue;
      const sessionDir = path.join(workspaceDir, session.name);
      const statePath = path.join(sessionDir, 'state.json');
      if (!fs.existsSync(statePath)) continue;
      out.push({ id: session.name, dir: sessionDir, statePath });
    }
  }
  return out;
}

function mergeModelDay(target, models) {
  for (const [model, values] of Object.entries(models)) {
    const prev = target[model];
    if (prev) {
      prev[0] += values[0];
      prev[1] += values[1];
      prev[2] += values[2];
      prev[3] += values[3] || 0;
    } else {
      target[model] = [values[0], values[1], values[2], values[3] || 0];
    }
  }
}

export function buildStatsData({ now = Date.now() } = {}) {
  const cache = readCache();
  const projectNames = readProjectNames();
  const sessions = [];
  const buckets = {};
  const projects = new Map();
  const seenFiles = new Set();
  let filesChanged = false;

  const registerProject = (root) => {
    const key = projectKey(root);
    if (!projects.has(key)) {
      projects.set(key, {
        id: key,
        root,
        name: projectNames.get(key) || projectNameFromRoot(root),
      });
    } else if (projectNames.has(key)) {
      projects.get(key).name = projectNames.get(key);
    }
    return key;
  };

  for (const found of listSessions()) {
    let state = readState(found.statePath);
    const rootRaw = typeof state.cwd === 'string' && state.cwd.trim() ? normalizeRoot(state.cwd) : '';
    const root = rootRaw || '未归档项目';
    const pKey = registerProject(root);
    const archived = state.archived === true;
    const wires = listAgentWires(found.dir);
    const sessionDays = new Set();
    let firstMs = toMillis(state.createdAt);
    let lastMs = toMillis(state.updatedAt);

    const scope = buckets[pKey] || (buckets[pKey] = { current: {}, history: {} });
    const scopeBucket = archived ? scope.history : scope.current;

    for (const { agent, wire } of wires) {
      seenFiles.add(wire);
      let stat;
      try {
        stat = fs.statSync(wire);
      } catch {
        continue;
      }
      const stamp = `${stat.mtimeMs}:${stat.size}`;
      const cached = cache.files[wire];
      let summary = cached && cached.stamp === stamp ? cached : null;
      if (!summary) {
        const parsed = parseWireFile(wire, stamp);
        if (!parsed) continue;
        summary = parsed;
        cache.files[wire] = summary;
        filesChanged = true;
      }
      if (summary.first && (!firstMs || summary.first < firstMs)) firstMs = summary.first;
      if (summary.last && summary.last > lastMs) lastMs = summary.last;
      const isMain = agent === 'main';

      for (const [day, dayData] of Object.entries(summary.days || {})) {
        sessionDays.add(day);
        const bucket = scopeBucket[day] || (scopeBucket[day] = { models: {}, messages: 0, mainTokens: 0, subTokens: 0 });
        mergeModelDay(bucket.models, dayData.models || {});
        bucket.messages += Math.max(0, toNumber(dayData.prompts)) + Math.max(0, toNumber(dayData.steps));
        let total = 0;
        for (const [input, output] of Object.values(dayData.models || {})) {
          total += Math.max(0, toNumber(input)) + Math.max(0, toNumber(output));
        }
        if (isMain) bucket.mainTokens += total;
        else bucket.subTokens += total;
      }
    }

    const days = [...sessionDays].sort();
    sessions.push({
      id: typeof state.id === 'string' && state.id ? state.id : found.id,
      project: pKey,
      archived,
      createdAt: firstMs || toMillis(state.createdAt) || now,
      updatedAt: lastMs || toMillis(state.updatedAt) || now,
      days,
    });
  }

  // Drop cache entries for deleted sessions so the cache file stays bounded.
  for (const file of Object.keys(cache.files)) {
    if (!seenFiles.has(file)) {
      delete cache.files[file];
      filesChanged = true;
    }
  }

  if (filesChanged || !fs.existsSync(CACHE_PATH)) {
    try {
      ensureDataDir();
      writeJson(CACHE_PATH, { version: CACHE_VERSION, savedAt: new Date().toISOString(), files: cache.files });
    } catch {
      // Cache failures should never block the stats asset itself.
    }
  }

  const projectList = [...projects.values()].sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));
  sessions.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  const usedModels = new Set();
  for (const scope of Object.values(buckets)) {
    for (const flag of ['current', 'history']) {
      for (const day of Object.values(scope[flag] || {})) {
        for (const model of Object.keys(day.models || {})) usedModels.add(model);
      }
    }
  }
  const pricing = buildPricingSnapshot([...usedModels].sort());
  return {
    version: STATS_VERSION,
    generatedAt: new Date(now).toISOString(),
    today: localDay(now),
    bookTokens: BOOK_TOKENS,
    books: BOOKS.map((book) => ({ ...book })),
    pricing,
    projects: projectList,
    sessions,
    buckets,
  };
}

export function statsFileFor(webDir) {
  return path.join(webDir, 'assets', INPAGE_ASSET_DIR, STATS_ASSET_NAME);
}

export function ensureStatsAsset(webDir, { force = false } = {}) {
  const file = statsFileFor(webDir);
  let data;
  try {
    data = buildStatsData();
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err), file };
  }
  const { generatedAt: _generatedAt, ...core } = data;
  const corePayload = JSON.stringify(core);
  let changed = false;
  try {
    let current = null;
    if (fs.existsSync(file)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
        if (parsed && typeof parsed === 'object') {
          const { generatedAt: _currentGeneratedAt, ...rest } = parsed;
          current = JSON.stringify(rest);
        }
      } catch {
        current = null;
      }
    }
    if (force || current !== corePayload) {
      writeTextAtomic(file, JSON.stringify(data));
      changed = true;
    }
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : String(err),
      file,
      changed: false,
    };
  }
  return {
    ok: true,
    file,
    changed,
    sessions: data.sessions.length,
    projects: data.projects.length,
    generatedAt: data.generatedAt,
  };
}

export function resetStatsCacheMemory() {
  loadedCache = null;
}
