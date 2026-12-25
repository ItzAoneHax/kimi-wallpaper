#!/usr/bin/env node
// Resident auto-repair loop. It lives outside Kimi Code, so it can notice an
// app update while the client is closed and patch desktop-dist before the next
// launch.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  SESSIONS_DIR,
  VERSION,
  WATCH_LOCK_PATH,
  WATCH_LOG_PATH,
  WATCH_PATH,
  ensureDataDir,
  isAlive,
  readJson,
  writeJson,
} from './paths.mjs';
import { inPageStatus, installInPage, removeInPage } from './inpage.mjs';
import { ensureStatsAsset } from './stats.mjs';
import { isInPageDisabled, updateInProgress } from './watchdog.mjs';

const PLUGIN_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const INTERVAL = Math.min(
  300_000,
  Math.max(2_000, Number(process.env.KIMI_WALLPAPER_WATCH_MS) || 20_000)
);
// The updater replaces desktop-dist and relaunches the app in a few seconds.
// A 20s poll loses that race, so inotify/ReadDirectoryChangesW drives the
// repair instead and the timer is only a safety net.
const WATCH_DEBOUNCE = 120;
const UPDATE_TICK = 300;
const PATCH_COOLDOWN = 250;

let watchers = [];
let watchedWebDir = null;
let repairTimer = 0;
let lastPatchAt = 0;
let fastUntil = 0;
let rearmRequested = false;
let lastUpdateSeen = false;
let sessionsWatcher = null;
let statsWebDir = null;
let statsTimer = 0;

function closeSessionsWatcher() {
  if (sessionsWatcher) {
    try {
      sessionsWatcher.close();
    } catch {
      // already closed
    }
  }
  sessionsWatcher = null;
}

function queueStatsRefresh() {
  if (statsTimer || !statsWebDir) return;
  statsTimer = setTimeout(() => {
    statsTimer = 0;
    if (!statsWebDir || isInPageDisabled() || !pluginStillInstalled()) return;
    try {
      ensureStatsAsset(statsWebDir);
    } catch {
      // Next tick retries; the page keeps the previous stats asset.
    }
  }, 1500);
}

function armSessionsWatcher(webDir) {
  if (!webDir) return;
  statsWebDir = webDir;
  if (sessionsWatcher) return;
  try {
    sessionsWatcher = fs.watch(SESSIONS_DIR, { recursive: true }, (_event, filename) => {
      const name = filename ? String(filename).replace(/\\/g, '/') : '';
      if (!name || /(?:wire\.jsonl|state\.json)$/.test(name)) queueStatsRefresh();
    });
    sessionsWatcher.on('error', () => {
      closeSessionsWatcher();
    });
  } catch {
    // Recursive watch is unsupported on some platforms; the 20s tick refreshes stats instead.
    sessionsWatcher = null;
  }
}

function log(...parts) {
  try {
    ensureDataDir();
    if (fs.existsSync(WATCH_LOG_PATH) && fs.statSync(WATCH_LOG_PATH).size > 1024 * 1024) {
      fs.renameSync(WATCH_LOG_PATH, `${WATCH_LOG_PATH}.1`);
    }
    fs.appendFileSync(WATCH_LOG_PATH, `${new Date().toISOString()} ${parts.join(' ')}\n`);
  } catch {
    // logging must not stop the loop
  }
}

function writeStatus(patch) {
  const previous = readJson(WATCH_PATH, null) || {};
  writeJson(WATCH_PATH, {
    ...previous,
    pid: process.pid,
    version: VERSION,
    intervalMs: INTERVAL,
    lastCheckAt: new Date().toISOString(),
    ...patch,
  });
}

function acquireLock() {
  let current = 0;
  try {
    current = Number(fs.readFileSync(WATCH_LOCK_PATH, 'utf8').trim()) || 0;
  } catch {
    current = 0;
  }
  if (current > 0 && current !== process.pid && isAlive(current)) return false;
  try {
    fs.rmSync(WATCH_LOCK_PATH, { force: true });
  } catch {
    // ignore
  }
  try {
    fs.writeFileSync(WATCH_LOCK_PATH, String(process.pid), { flag: 'wx' });
    return true;
  } catch {
    return false;
  }
}

function releaseLock() {
  try {
    const pid = Number(fs.readFileSync(WATCH_LOCK_PATH, 'utf8').trim()) || 0;
    if (pid === process.pid) fs.rmSync(WATCH_LOCK_PATH, { force: true });
  } catch {
    // ignore
  }
}

function pluginStillInstalled() {
  return fs.existsSync(path.join(PLUGIN_ROOT, 'kimi.plugin.json'));
}

function closeWatchers() {
  for (const watcher of watchers) {
    try {
      watcher.close();
    } catch {
      // already closed
    }
  }
  watchers = [];
  watchedWebDir = null;
}

function queueRepair() {
  // The installer deletes and recreates desktop-dist. Keep polling quickly for
  // a few seconds so the watcher is re-armed on the new directory even when the
  // update process name does not match the installer pattern.
  fastUntil = Math.max(fastUntil, Date.now() + 5_000);
  rearmRequested = true;
  if (repairTimer) return;
  repairTimer = setTimeout(() => {
    repairTimer = 0;
    tick('watch');
  }, WATCH_DEBOUNCE);
}

function armWatchers(webDir, force = false) {
  if (!webDir) return;
  if (!force && watchedWebDir === webDir && watchers.length > 0) return;
  closeWatchers();
  watchedWebDir = webDir;
  const parent = path.dirname(webDir);
  const targets = [
    { dir: path.dirname(parent), accept: (name) => !name || name === 'resources' },
    { dir: parent, accept: (name) => !name || name === 'desktop-dist' },
    {
      dir: webDir,
      accept: (name) => !name || name === 'index.html' || name === 'browser-overlay.html',
    },
  ];
  for (const target of targets) {
    try {
      const watcher = fs.watch(target.dir, (event, filename) => {
        const name = filename ? String(filename) : '';
        if (!target.accept(name)) return;
        queueRepair();
      });
      watcher.on('error', () => {
        // A replaced directory invalidates its watcher; the next tick re-arms.
      });
      watchers.push(watcher);
    } catch {
      // The directory may be in the middle of being replaced.
    }
  }
}

// The updater writes index.html before launching the app. Only patch once the
// document looks complete, so a half-written file is never mistaken for the
// real one; if the installer overwrites it afterwards the watcher fires again.
function canPatch(webDir) {
  try {
    const html = fs.readFileSync(path.join(webDir, 'index.html'), 'utf8');
    return /<\/html>\s*$/i.test(html) && /<script\b/i.test(html);
  } catch {
    return false;
  }
}

function tick(reason = 'timer') {
  if (isInPageDisabled()) {
    log('disabled');
    return 'stop';
  }
  if (!pluginStillInstalled()) {
    log('plugin-removed');
    try {
      removeInPage();
    } catch (err) {
      log('plugin-removed-cleanup-failed', err instanceof Error ? err.message : String(err));
    }
    return 'stop';
  }

  const updating = updateInProgress();
  let rearm = false;
  if (updating !== lastUpdateSeen) {
    lastUpdateSeen = updating;
    log(updating ? 'update-detected' : 'update-finished');
    rearm = true;
  }

  let status;
  try {
    status = inPageStatus();
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    writeStatus({ lastAction: 'error', lastError: message });
    log('status-failed', message);
    return updating || Date.now() < fastUntil ? 'update' : 'keep';
  }
  const fast = updating || Date.now() < fastUntil;
  if (!status.ok) {
    writeStatus({ lastAction: 'waiting', lastError: status.error || '' });
    return fast ? 'update' : 'keep';
  }

  armWatchers(status.webDir, rearm || rearmRequested);
  rearmRequested = false;

  if (status.current) {
    try {
      ensureStatsAsset(status.webDir);
    } catch {
      // Stats are a side asset; failing to refresh them must not trigger repairs.
    }
    armSessionsWatcher(status.webDir);
    writeStatus({
      lastAction: updating ? 'update-in-progress' : 'ok',
      lastError: '',
      app: status.app,
      webDir: status.webDir,
    });
    return fast ? 'update' : 'keep';
  }

  // While the installer is copying, wait for a complete index.html instead of
  // writing into a half-extracted tree.
  if (updating && !canPatch(status.webDir)) {
    writeStatus({ lastAction: 'update-in-progress', lastError: '' });
    return 'update';
  }
  if (Date.now() - lastPatchAt < PATCH_COOLDOWN) return fast ? 'update' : 'keep';

  let result;
  try {
    result = installInPage({ quiet: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    writeStatus({ lastAction: 'error', lastError: message });
    log('repair-failed', message);
    return fast ? 'update' : 'keep';
  }
  lastPatchAt = Date.now();
  if (!result.ok) {
    writeStatus({ lastAction: 'error', lastError: result.error || 'install failed' });
    log('repair-failed', result.error || 'install failed');
    return fast ? 'update' : 'keep';
  }
  armWatchers(result.webDir, true);
  armSessionsWatcher(result.webDir);
  if (!result.imageOk) {
    const missing = result.config?.file ? `缺少图片：${result.config.file}` : '壁纸图片不可用';
    writeStatus({ lastAction: 'image-missing', lastError: missing });
    log('image-missing', result.config?.file || '');
    return fast ? 'update' : 'keep';
  }
  writeStatus({
    lastAction: updating ? 'repaired-during-update' : 'repaired',
    lastError: '',
    app: result.app,
    webDir: result.webDir,
    lastChangedAt: new Date().toISOString(),
  });
  log('repaired', result.webDir, reason);
  return fast ? 'update' : 'keep';
}

function main() {
  if (!acquireLock()) {
    log('already-running');
    return;
  }
  if (isInPageDisabled()) {
    releaseLock();
    return;
  }
  process.on('exit', () => {
    closeWatchers();
    closeSessionsWatcher();
    releaseLock();
  });
  process.on('SIGINT', () => process.exit(0));
  process.on('SIGTERM', () => process.exit(0));
  writeStatus({ startedAt: new Date().toISOString(), lastAction: 'starting', lastError: '' });
  log('started', `pid=${process.pid}`, `interval=${INTERVAL}ms`);
  const loop = () => {
    const state = tick();
    if (state === 'stop') {
      closeWatchers();
      closeSessionsWatcher();
      releaseLock();
      return;
    }
    setTimeout(loop, state === 'update' ? UPDATE_TICK : INTERVAL);
  };
  // A short burst catches a desktop-dist replacement that happened while the
  // old watchdog was stopping.
  loop();
  setTimeout(() => tick('startup'), 250).unref();
  setTimeout(() => tick('startup'), 1000).unref();
}

main();
