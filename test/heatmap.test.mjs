import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

const ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'kimi-wallpaper-heat-test-'));
const DATA_DIR = path.join(ROOT, 'data');
process.env.KIMI_WALLPAPER_HOME = DATA_DIR;

const { DEFAULT_CONFIG, HEATMAP_THEMES } = await import('../lib/paths.mjs');
const { normalizeConfig, readConfig, writeConfig } = await import('../lib/config.mjs');

const WALLPAPER_JS = fs.readFileSync(
  new URL('../web/inpage/wallpaper.js', import.meta.url),
  'utf8'
);

const EXPECTED_FILM_PALETTES = {
  'tokyo-midnight': ['#0A1114', '#1F6E6A', '#E59654', '#F4E6D2'],
  'california-haze': ['#181722', '#6A587B', '#E08266', '#FCE3C4'],
  'hong-kong-1962': ['#120A0A', '#265952', '#B23532', '#F7DFC2'],
  'parisian-dawn': ['#171C24', '#5E758E', '#D6A4A8', '#F8F2EC'],
  'arrakis-gold': ['#1A130F', '#9E5B34', '#E2AF6F', '#FAF0DC'],
  'seoul-afterglow': ['#0C1020', '#3A589C', '#D47B9E', '#F2EDF6'],
  'nordic-winter': ['#0D171C', '#335B5E', '#9CB8C6', '#EFF4F6'],
  'roman-afternoon': ['#1C1612', '#5E6B47', '#D97B54', '#FAF1E1'],
  'ocean-solitude': ['#07111F', '#244A73', '#78B0BE', '#EAF3F5'],
  'silver-gelatin': ['#0D0E10', '#545558', '#BAB8B1', '#F4F3EE'],
};

test.after(() => {
  fs.rmSync(ROOT, { recursive: true, force: true });
});

test('config normalizes heatmapTheme across all supported themes and rejects unknown values', () => {
  assert.equal(DEFAULT_CONFIG.heatmapTheme, 'california-haze');
  assert.ok(HEATMAP_THEMES.length >= 12);
  for (const id of HEATMAP_THEMES) {
    assert.equal(normalizeConfig({ heatmapTheme: id }).heatmapTheme, id);
  }
  assert.equal(
    normalizeConfig({ heatmapTheme: 'non-existent-gradient' }).heatmapTheme,
    DEFAULT_CONFIG.heatmapTheme
  );

  const written = writeConfig({ heatmapTheme: 'tokyo-midnight' });
  assert.equal(written.heatmapTheme, 'tokyo-midnight');
  assert.equal(readConfig().heatmapTheme, 'tokyo-midnight');
});

test('in-page wallpaper.js registers every HEATMAP_THEMES id and exact 10 film palettes', () => {
  for (const id of HEATMAP_THEMES) {
    assert.ok(
      WALLPAPER_JS.includes(`'${id}':`),
      `wallpaper.js is missing heatmap theme '${id}'`
    );
  }
  for (const [id, stops] of Object.entries(EXPECTED_FILM_PALETTES)) {
    const pattern = new RegExp(
      `'${id}':[\\s\\S]*?stops:\\s*\\[\\s*'${stops[0]}'\\s*,\\s*'${stops[1]}'\\s*,\\s*'${stops[2]}'\\s*,\\s*'${stops[3]}'\\s*\\]`
    );
    assert.match(WALLPAPER_JS, pattern, `film palette '${id}' stops mismatch`);
  }
  // Heatmap tooltip uses Kimi Code's native .ui-tip-surface / .ui-tip__bubble classes
  assert.ok(WALLPAPER_JS.includes('ui-tip-surface ui-tip__bubble kw-stat-heat-tip kw-stat-heat-card'));
  // Palette selection lives in Settings rather than inline popover buttons on the heatmap card
  assert.equal(WALLPAPER_JS.includes('kw-stat-heat-menu-pop'), false);
  assert.ok(WALLPAPER_JS.includes('kws-heat-presets'));
});
