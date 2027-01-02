/* Kimi Code in-page wallpaper.
 *
 * Injected by lib/inpage.mjs into resources/desktop-dist/index.html. The page
 * is same-origin with Kimi Code's own server, so the config and plugin image
 * are loaded from /assets/kimi-wallpaper/. No network access, no tokens.
 */
(() => {
  'use strict';

  if (window.__kimiWallpaper && typeof window.__kimiWallpaper.destroy === 'function') {
    try {
      window.__kimiWallpaper.destroy();
    } catch {
      // Re-initialise below even if the old instance failed to clean up.
    }
  }

  const SCRIPT_SRC = (document.currentScript && document.currentScript.src) || '';
  const ASSET_BASE = SCRIPT_SRC ? new URL('./', SCRIPT_SRC).href : '/assets/kimi-wallpaper/';
  const CONFIG_URL = new URL('config.json', ASSET_BASE).href;
  const SETTINGS_KEY = 'kimi-wallpaper.settings.v1';
  const DB_NAME = 'kimi-wallpaper';
  const DB_STORE = 'images';
  const ROOT_ID = 'kimi-wallpaper-layer';
  const STYLE_ID = 'kimi-wallpaper-style';
  const DEBUG_ID = 'kimi-wallpaper-debug';
  const SETTINGS_TAB_ID = 'kimi-wallpaper-tab';
  const SETTINGS_PANEL_ID = 'kimi-wallpaper-settings';
  const SETTINGS_STYLE_ID = 'kimi-wallpaper-settings-style';
  const SETTINGS_SURFACE_SELECTOR = '.settings-dialog, .settings-tab-list';
  const FADE_LIST_SELECTOR = '.sm-picker__models';
  // 1.9.0 renamed the settings scroll container from .settings-region .body to
  // the dialog grid's direct .sd > .body child; keep both so older clients work.
  const SETTINGS_BODY_SELECTOR = '.settings-region .body, .sd > .body';
  const BAND_SCROLL_SELECTOR = SETTINGS_BODY_SELECTOR;
  const BAND_TOP_SELECTOR =
    '.settings-subpage-head-sticky, .re-page-head, .pf-head-sticky, .ap-top';
  const BAND_FOOT_SELECTOR = '.provider-form__foot, .re-foot, .pf-foot, .ap-foot';
  const BAND_POP_CLASS = 'kw-band-pop';
  const BAND_ROW_GAP = 12;
  // Popover UA styles (border, padding, color, overflow) would change the
  // band's box and text, so the pre-promotion values are pinned inline and
  // restored on teardown.
  const BAND_BOX_PROPS = [
    'color',
    'padding-top',
    'padding-right',
    'padding-bottom',
    'padding-left',
    'border-top-width',
    'border-right-width',
    'border-bottom-width',
    'border-left-width',
    'border-top-style',
    'border-right-style',
    'border-bottom-style',
    'border-left-style',
    'border-top-color',
    'border-right-color',
    'border-bottom-color',
    'border-left-color',
  ];
  const REFRESH_MS = 30_000;
  const WALLPAPER_BUILD = '2027-01-02.2';
  const STATS_PANEL_ID = 'kimi-wallpaper-stats';
  const STATS_URL = new URL('stats.json', ASSET_BASE).href;
  const STATS_CREDENTIAL_KEY = 'kimi-web.server-credential';
  const STATS_CLIENT_ID_KEY = 'kimi-web.client-id';
  const STATS_BOOK_TOKENS = 65758;
  const STATS_BOOK_COUNT_FACTOR = 2;
  const STATS_BOOKS = [
    { name: '了不起的盖茨比', tokens: STATS_BOOK_TOKENS },
    { name: '小王子', tokens: 22000 },
    { name: '老人与海', tokens: 36000 },
    { name: '1984', tokens: 120000 },
  ];
  let statsLastBookName = '';
  const STATS_HEAT_WEEKS = 30;
  const STATS_PALETTE = [
    '#62cfff',
    '#4b9bff',
    '#f45b9a',
    '#7ed957',
    '#7b6cff',
    '#ffb454',
    '#39d2c0',
    '#d68cff',
    '#ff7a7a',
    '#9aa4b2',
    '#6fb1d9',
    '#e7c54a',
  ];

  // Scoped-style attribute names used by Kimi Code's own settings UI. They are
  // read from the live dialog when it opens and only fall back to these values
  // if the markup is not rendered yet.
  const SCOPE_FALLBACK = {
    shell: 'data-v-526468c3',
    row: 'data-v-526468c3',
    seg: 'data-v-bdc6200e',
    toggle: 'data-v-a10cfc8a',
    button: 'data-v-8e826006',
  };

  const PRESETS = {
    aurora: {
      label: '极光',
      css:
        'radial-gradient(1100px 700px at 12% 8%, rgba(124,58,237,.92), transparent 62%),' +
        'radial-gradient(900px 600px at 88% 18%, rgba(6,182,212,.72), transparent 58%),' +
        'radial-gradient(900px 700px at 55% 100%, rgba(244,114,182,.5), transparent 62%),' +
        'linear-gradient(135deg, #0b1020 0%, #111b33 48%, #0b1020 100%)',
    },
    sunset: {
      label: '日落',
      css:
        'radial-gradient(900px 600px at 15% 20%, rgba(255,154,158,.95), transparent 62%),' +
        'radial-gradient(900px 700px at 85% 25%, rgba(251,194,235,.9), transparent 62%),' +
        'linear-gradient(135deg, #fad0c4 0%, #ffd1ff 100%)',
    },
    midnight: {
      label: '午夜',
      css:
        'radial-gradient(800px 600px at 20% 15%, rgba(59,130,246,.34), transparent 62%),' +
        'radial-gradient(900px 700px at 80% 80%, rgba(168,85,247,.24), transparent 62%),' +
        'linear-gradient(135deg, #050816 0%, #0b1224 52%, #050816 100%)',
    },
    forest: {
      label: '森林',
      css:
        'radial-gradient(900px 600px at 15% 10%, rgba(34,197,94,.55), transparent 62%),' +
        'radial-gradient(900px 700px at 85% 30%, rgba(16,185,129,.34), transparent 62%),' +
        'linear-gradient(135deg, #061a12 0%, #0b2b1d 52%, #04120c 100%)',
    },
    paper: {
      label: '纸张',
      css:
        'repeating-linear-gradient(0deg, rgba(0,0,0,.022) 0 1px, transparent 1px 4px),' +
        'radial-gradient(900px 600px at 20% 10%, #fff7ed, transparent 62%),' +
        'linear-gradient(135deg, #fdf6e3 0%, #f5ead2 100%)',
    },
    none: { label: '无', css: 'none' },
  };

  const HEATMAP_THEMES = {
    'california-haze': {
      label: '加州暮雾',
      en: 'California Haze',
      film: 'Portra 400',
      stops: ['#181722', '#6A587B', '#E08266', '#FCE3C4'],
    },
    'tokyo-midnight': {
      label: '东京雨夜',
      en: 'Tokyo Midnight',
      film: 'Kodak 500T',
      stops: ['#0A1114', '#1F6E6A', '#E59654', '#F4E6D2'],
    },
    'hong-kong-1962': {
      label: '香港 1962',
      en: 'Hong Kong 1962',
      film: 'Kodak 500T',
      stops: ['#120A0A', '#265952', '#B23532', '#F7DFC2'],
    },
    'parisian-dawn': {
      label: '巴黎晨雾',
      en: 'Parisian Dawn',
      film: 'Nouvelle Vague',
      stops: ['#171C24', '#5E758E', '#D6A4A8', '#F8F2EC'],
    },
    'arrakis-gold': {
      label: '沙丘鎏金',
      en: 'Arrakis Gold',
      film: '70mm',
      stops: ['#1A130F', '#9E5B34', '#E2AF6F', '#FAF0DC'],
    },
    'seoul-afterglow': {
      label: '首尔余晖',
      en: 'Seoul Afterglow',
      film: 'CineStill 800T',
      stops: ['#0C1020', '#3A589C', '#D47B9E', '#F2EDF6'],
    },
    'nordic-winter': {
      label: '北欧冬雾',
      en: 'Nordic Winter',
      film: 'Overcast',
      stops: ['#0D171C', '#335B5E', '#9CB8C6', '#EFF4F6'],
    },
    'roman-afternoon': {
      label: '罗马午后',
      en: 'Roman Afternoon',
      film: 'Portra 400',
      stops: ['#1C1612', '#5E6B47', '#D97B54', '#FAF1E1'],
    },
    'ocean-solitude': {
      label: '深海孤寂',
      en: 'Ocean Solitude',
      film: 'Atlantic Drift',
      stops: ['#07111F', '#244A73', '#78B0BE', '#EAF3F5'],
    },
    'silver-gelatin': {
      label: '银盐暗房',
      en: 'Silver Gelatin',
      film: 'Ilford HP5',
      stops: ['#0D0E10', '#545558', '#BAB8B1', '#F4F3EE'],
    },
    'nebula-pulse': {
      label: '星云霓虹',
      en: 'Nebula Pulse',
      film: 'Plasma',
      stops: ['#1E1B3A', '#6D4AE2', '#E86CA8', '#FFF2B2'],
    },
    'classic-blue': {
      label: '冰川原蓝',
      en: 'Classic Blue',
      film: 'Kimi',
      stops: ['#10243C', '#2E6FE8', '#5EB4FF', '#9FE2FF'],
    },
  };
  const HEATMAP_THEME_KEYS = Object.keys(HEATMAP_THEMES);
  const HEATMAP_DEFAULT_THEME = 'california-haze';
  const HEATMAP_WEEKDAYS = ['一', '二', '三', '四', '五', '六', '日'];
  const HEATMAP_WEEKDAY_FULL = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];

  const FITS = ['cover', 'contain', 'tile'];
  const POSITIONS = ['center', 'top', 'bottom', 'left', 'right'];
  const SOURCES = ['auto', 'custom', 'preset', 'none'];
  const DEFAULTS = {
    enabled: true,
    source: 'auto',
    preset: 'aurora',
    file: null,
    fit: 'cover',
    position: 'center',
    opacity: 1,
    blur: 0,
    dim: 0.35,
    glass: 0.6,
    tips: true,
    stats: true,
    heatmapTheme: HEATMAP_DEFAULT_THEME,
    customName: '',
  };
  const SETTING_KEYS = [
    'enabled',
    'source',
    'preset',
    'fit',
    'position',
    'opacity',
    'blur',
    'dim',
    'glass',
    'tips',
    'stats',
    'heatmapTheme',
    'customName',
  ];

  const PAGE_CSS = `
html.kimi-wallpaper-on,
html.kimi-wallpaper-on body,
html.kimi-wallpaper-on #app {
  background: transparent !important;
}
html.kimi-wallpaper-on #app {
  z-index: 1 !important;
}
#kimi-wallpaper-layer {
  position: fixed;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  overflow: hidden;
  contain: strict;
  background: var(--color-bg, #121212);
}
#kimi-wallpaper-layer[hidden] {
  display: none !important;
}
#kimi-wallpaper-layer .kw-photo {
  position: absolute;
  inset: 0;
  background-position: center center;
  background-repeat: no-repeat;
  background-size: cover;
  opacity: var(--kw-opacity, 1);
  transform: translateZ(0);
  will-change: opacity;
}
#kimi-wallpaper-layer .kw-media {
  position: absolute;
  inset: 0;
}
#kimi-wallpaper-layer .kw-media.has-blur {
  backdrop-filter: blur(var(--kw-blur, 0px));
  -webkit-backdrop-filter: blur(var(--kw-blur, 0px));
}
#kimi-wallpaper-layer .kw-veil {
  position: absolute;
  inset: 0;
  background: var(--color-bg, #121212);
  opacity: var(--kw-dim, 0.35);
}
html.kimi-wallpaper-on .app-shell,
html.kimi-wallpaper-on .app,
html.kimi-wallpaper-on .con,
html.kimi-wallpaper-on .global-preview,
html.kimi-wallpaper-on .pt-shell,
html.kimi-wallpaper-on .pt-body,
html.kimi-wallpaper-on .chat-layout,
html.kimi-wallpaper-on .chat-main,
html.kimi-wallpaper-on .panes,
html.kimi-wallpaper-on .chat-scroll,
html.kimi-wallpaper-on .content-wrap,
html.kimi-wallpaper-on .chat,
html.kimi-wallpaper-on .pt-shell,
html.kimi-wallpaper-on .ptt,
html.kimi-wallpaper-on .pt-body,
html.kimi-wallpaper-on .agent-panel,
html.kimi-wallpaper-on .file-preview,
html.kimi-wallpaper-on .fp-code,
html.kimi-wallpaper-on .changes-pane,
html.kimi-wallpaper-on .session-admin,
html.kimi-wallpaper-on .bp,
html.kimi-wallpaper-on .cp,
html.kimi-wallpaper-on .sc,
html.kimi-wallpaper-on .ext-fixed {
  background: transparent !important;
  background-image: none !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
}
html.kimi-wallpaper-on .app > .side,
html.kimi-wallpaper-on .side,
html.kimi-wallpaper-on .custom-titlebar,
html.kimi-wallpaper-on .sidebar-actions,
html.kimi-wallpaper-on .side-footer,
html.kimi-wallpaper-on .status-seg {
  background: var(--kw-sidebar-surface, rgba(18, 18, 18, 0.55)) !important;
}
html.kimi-wallpaper-on .sidebar-actions {
  border-bottom: 1px solid var(--kw-card-border, rgba(255, 255, 255, 0.18)) !important;
}
html.kimi-wallpaper-on .ui-seg .ui-seg__item.is-on {
  background: var(--kw-active-surface, rgba(41, 41, 41, 0.4)) !important;
  box-shadow: inset 0 0 0 1px var(--kw-card-border, rgba(255, 255, 255, 0.18)), inset 0 0 14px rgba(255, 255, 255, 0.05) !important;
  backdrop-filter: blur(12px) saturate(1.2) !important;
  -webkit-backdrop-filter: blur(12px) saturate(1.2) !important;
}
html.kimi-wallpaper-on .ui-seg {
  background: color-mix(in srgb, var(--color-surface-sunken, #121212) 38%, transparent) !important;
  border-color: var(--kw-card-border, rgba(255, 255, 255, 0.18)) !important;
  backdrop-filter: blur(14px) saturate(1.15) !important;
  -webkit-backdrop-filter: blur(14px) saturate(1.15) !important;
}
html.kimi-wallpaper-on .topbar,
html.kimi-wallpaper-on .chat-header,
html.kimi-wallpaper-on .panel-tab-bar,
html.kimi-wallpaper-on .session-info.is-sidebar,
html.kimi-wallpaper-on .session-info.is-floating,
html.kimi-wallpaper-on .fup-titlebar,
html.kimi-wallpaper-on .fup-side {
  background: var(--kw-surface, rgba(18, 18, 18, 0.55)) !important;
}
html.kimi-wallpaper-on .topbar,
html.kimi-wallpaper-on .panel-tab-bar,
html.kimi-wallpaper-on .session-info.is-sidebar,
html.kimi-wallpaper-on .session-info.is-floating {
  backdrop-filter: blur(18px) saturate(1.15) !important;
  -webkit-backdrop-filter: blur(18px) saturate(1.15) !important;
}
html.kimi-wallpaper-on .panel-add-menu,
html.kimi-wallpaper-on .workspace-hover-card,
html.kimi-wallpaper-on .add-menu,
html.kimi-wallpaper-on .ui-menu,
html.kimi-wallpaper-on .ctx-card,
html.kimi-wallpaper-on .ui-select__menu,
html.kimi-wallpaper-on .mention-menu:not(.is-sheet),
html.kimi-wallpaper-on .slash-menu:not(.is-sheet),
html.kimi-wallpaper-on .code-more-menu,
html.kimi-wallpaper-on .ws-panel {
  background: var(--kw-menu-surface, rgba(41, 41, 41, 0.82)) !important;
  backdrop-filter: blur(20px) saturate(1.15) !important;
  -webkit-backdrop-filter: blur(20px) saturate(1.15) !important;
  border-color: var(--kw-card-border, rgba(255, 255, 255, 0.18)) !important;
}
html.kimi-wallpaper-on .ui-dialog,
html.kimi-wallpaper-on .ui-dialog--grouped {
  background: color-mix(in srgb, #ffffff 10%, var(--kw-dialog-surface, rgba(41, 41, 41, 0.22))) !important;
  backdrop-filter: blur(28px) saturate(1.2) !important;
  -webkit-backdrop-filter: blur(28px) saturate(1.2) !important;
}
/* 1.9.0 flattened the settings pages (no more .settings-group cards inside the
   dialog), so the dialog glass is the only surface left and the old hard-coded
   52% tint + 28px blur swallowed dark wallpapers into a solid block. Reuse the
   panel surface variables so 面板透明度 drives it, and keep the blur light so
   the wallpaper stays visible behind the content. */
html.kimi-wallpaper-on .settings-dialog {
  background: var(--kw-surface, rgba(18, 18, 18, 0.55)) !important;
  backdrop-filter: blur(12px) saturate(1.15) !important;
  -webkit-backdrop-filter: blur(12px) saturate(1.15) !important;
}
/* 1.6.0 renders the font preview inside the appearance page as an opaque
   window; it sits on top of the settings glass and paints over the wallpaper. */
html.kimi-wallpaper-on .fup-window {
  background: color-mix(in srgb, var(--color-bg, #121212) 52%, transparent) !important;
  backdrop-filter: blur(28px) saturate(1.15) !important;
  -webkit-backdrop-filter: blur(28px) saturate(1.15) !important;
}
html.kimi-wallpaper-on .ui-dialog__head,
html.kimi-wallpaper-on .ui-dialog__foot {
  background: var(--kw-card-header, rgba(41, 41, 41, 0.54)) !important;
  border-color: var(--kw-card-border, rgba(255, 255, 255, 0.18)) !important;
}
/* Settings subpages pin their own header and footer bands to the scroll
   container and paint them with the opaque theme background. Left alone they
   cut the wallpaper into black strips, so they get the same glass surface as
   the dialog chrome and no shadow. */
html.kimi-wallpaper-on .settings-subpage-head-sticky,
html.kimi-wallpaper-on .provider-form__foot,
html.kimi-wallpaper-on .re-page-head,
html.kimi-wallpaper-on .pf-head-sticky,
html.kimi-wallpaper-on .ap-top,
html.kimi-wallpaper-on .re-foot,
html.kimi-wallpaper-on .pf-foot,
html.kimi-wallpaper-on .ap-foot {
  background: var(--kw-card-header, rgba(41, 41, 41, 0.54)) !important;
  border-color: var(--kw-card-border, rgba(255, 255, 255, 0.18)) !important;
  box-shadow: none !important;
}
/* The bands are lifted into the top layer so the fade mask on .body cannot
   reach them. There they are viewport-fixed and the script pins left, width and
   top; these declarations undo the popover UA styles while the client's own
   padding, border and font stay in charge. */
html.kimi-wallpaper-on .kw-band-pop {
  position: fixed !important;
  inset: auto;
  box-sizing: border-box;
  margin: 0 !important;
  overflow: visible !important;
  max-width: none !important;
}
/* Rows fade to transparent at whichever end still has content beyond it, the
   way .chat-scroll fades the chat, so the wallpaper shows through instead of a
   dark strip. Only the promoted scroll container is masked. */
html.kimi-wallpaper-on .settings-region .body[data-kw-band-pop='1'],
html.kimi-wallpaper-on .sd > .body[data-kw-band-pop='1'] {
  -webkit-mask-image: none;
  -webkit-mask-repeat: no-repeat;
  -webkit-mask-size: 100% 100%;
  mask-image: none;
  mask-repeat: no-repeat;
  mask-size: 100% 100%;
}
html.kimi-wallpaper-on .settings-region .body[data-kw-band-pop='1'],
html.kimi-wallpaper-on .sd > .body[data-kw-band-pop='1'][data-kw-band='top'] {
  -webkit-mask-image: linear-gradient(to bottom, transparent 0, transparent var(--kw-band-top, 0px), #000 calc(var(--kw-band-top, 0px) + 32px), #000 100%);
  mask-image: linear-gradient(to bottom, transparent 0, transparent var(--kw-band-top, 0px), #000 calc(var(--kw-band-top, 0px) + 32px), #000 100%);
}
html.kimi-wallpaper-on .settings-region .body[data-kw-band-pop='1'],
html.kimi-wallpaper-on .sd > .body[data-kw-band-pop='1'][data-kw-band='bottom'] {
  -webkit-mask-image: linear-gradient(to bottom, #000 0, #000 calc(100% - var(--kw-band-bottom, 0px) - 32px), transparent calc(100% - var(--kw-band-bottom, 0px)), transparent 100%);
  mask-image: linear-gradient(to bottom, #000 0, #000 calc(100% - var(--kw-band-bottom, 0px) - 32px), transparent calc(100% - var(--kw-band-bottom, 0px)), transparent 100%);
}
html.kimi-wallpaper-on .settings-region .body[data-kw-band-pop='1'],
html.kimi-wallpaper-on .sd > .body[data-kw-band-pop='1'][data-kw-band='both'] {
  -webkit-mask-image: linear-gradient(to bottom, transparent 0, transparent var(--kw-band-top, 0px), #000 calc(var(--kw-band-top, 0px) + 32px), #000 calc(100% - var(--kw-band-bottom, 0px) - 32px), transparent calc(100% - var(--kw-band-bottom, 0px)), transparent 100%);
  mask-image: linear-gradient(to bottom, transparent 0, transparent var(--kw-band-top, 0px), #000 calc(var(--kw-band-top, 0px) + 32px), #000 calc(100% - var(--kw-band-bottom, 0px) - 32px), transparent calc(100% - var(--kw-band-bottom, 0px)), transparent 100%);
}
html.kimi-wallpaper-on .ui-dialog__overlay {
  background: rgba(0, 0, 0, 0.22) !important;
}
html.kimi-wallpaper-on .settings-group,
html.kimi-wallpaper-on .sc-group,
html.kimi-wallpaper-on .setting-card,
html.kimi-wallpaper-on .pp-group,
html.kimi-wallpaper-on .rcp-group,
html.kimi-wallpaper-on .rc-devices__list,
html.kimi-wallpaper-on .rc-devices__empty,
html.kimi-wallpaper-on .archive-empty,
html.kimi-wallpaper-on .usage .card,
html.kimi-wallpaper-on .qcard {
  background: var(--kw-card-surface, rgba(41, 41, 41, 0.46)) !important;
  border: 1px solid var(--kw-card-border, rgba(255, 255, 255, 0.18)) !important;
}
html.kimi-wallpaper-on .appr,
html.kimi-wallpaper-on .composer-card,
html.kimi-wallpaper-on .u-bub,
html.kimi-wallpaper-on .ui-card,
html.kimi-wallpaper-on .dock-work-panel {
  background: var(--kw-card-surface, rgba(41, 41, 41, 0.46)) !important;
  border: 1px solid var(--kw-card-border, rgba(255, 255, 255, 0.18)) !important;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.18) !important;
}
/* Code blocks paint their own theme background on the inner pre/editor layers,
   which would hide the wallpaper. Keep one slightly thicker glass surface on
   the container and make every nested renderer transparent. */
html.kimi-wallpaper-on .code-block-container {
  --code-bg: transparent !important;
  --vscode-editor-background: transparent !important;
  --markstream-code-fallback-bg: transparent !important;
  --markstream-code-theme-bg: transparent !important;
  --markstream-pre-resolved-theme-bg: transparent !important;
  --markstream-diff-editor-bg: transparent !important;
  --markstream-diff-shell-bg: transparent !important;
  --markstream-diff-panel-bg: transparent !important;
  --markstream-diff-panel-bg-soft: transparent !important;
  --markstream-diff-panel-bg-strong: transparent !important;
  --markstream-diff-gutter-bg: transparent !important;
  --diffs-bg: color-mix(in srgb, var(--color-surface-raised, #292929) 38%, transparent) !important;
  background: var(--kw-glass-surface, rgba(41, 41, 41, 0.6)) !important;
  border: 1px solid var(--kw-card-border, rgba(255, 255, 255, 0.18)) !important;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.06) !important;
  backdrop-filter: blur(18px) saturate(1.15) !important;
  -webkit-backdrop-filter: blur(18px) saturate(1.15) !important;
}
html.kimi-wallpaper-on .turn-files .ui-card {
  background: color-mix(in srgb, #ffffff 8%, var(--kw-glass-surface, rgba(41, 41, 41, 0.6))) !important;
  border: 1px solid color-mix(in srgb, #ffffff 18%, transparent) !important;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.06) !important;
  backdrop-filter: blur(18px) saturate(1.15) !important;
  -webkit-backdrop-filter: blur(18px) saturate(1.15) !important;
}
html.kimi-wallpaper-on .turn-files .ui-card .ui-card__head {
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.14) !important;
}
html.kimi-wallpaper-on .code-block-container .code-block-header {
  background: var(--kw-glass-header, rgba(41, 41, 41, 0.68)) !important;
  border-bottom: 1px solid var(--kw-card-border, rgba(255, 255, 255, 0.18)) !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
}
html.kimi-wallpaper-on .code-block-container .code-block-shell-content,
html.kimi-wallpaper-on .code-block-container .code-editor-layer,
html.kimi-wallpaper-on .code-block-container .code-editor-container,
html.kimi-wallpaper-on .code-block-container .stream-diffs-shell,
html.kimi-wallpaper-on .code-block-container diffs-container,
html.kimi-wallpaper-on .code-block-container pre,
html.kimi-wallpaper-on .code-block-container pre > code {
  background: transparent !important;
  background-color: transparent !important;
  background-image: none !important;
}
html.kimi-wallpaper-on .code-block-container diffs-container {
  --diffs-bg: color-mix(in srgb, var(--color-surface-raised, #292929) 38%, transparent) !important;
  --diffs-light-bg: color-mix(in srgb, var(--color-surface-raised, #292929) 38%, transparent) !important;
  --diffs-dark-bg: color-mix(in srgb, var(--color-surface-raised, #292929) 38%, transparent) !important;
}
html.kimi-wallpaper-on .code-block-header,
html.kimi-wallpaper-on .ui-card__head,
html.kimi-wallpaper-on .ui-card__foot {
  background: var(--kw-card-header, rgba(41, 41, 41, 0.54)) !important;
  border-color: var(--kw-card-border, rgba(255, 255, 255, 0.18)) !important;
}
html.kimi-wallpaper-on .toc-directory {
  background: var(--kw-card-surface, rgba(41, 41, 41, 0.46)) !important;
  border: 1px solid var(--kw-card-border, rgba(255, 255, 255, 0.18)) !important;
  backdrop-filter: blur(20px) saturate(1.15) !important;
  -webkit-backdrop-filter: blur(20px) saturate(1.15) !important;
}
html.kimi-wallpaper-on .toc-directory:before,
html.kimi-wallpaper-on .toc-directory:after {
  background-image: none !important;
}
html.kimi-wallpaper-on .btd,
html.kimi-wallpaper-on .btd-changes,
html.kimi-wallpaper-on .btd-stack {
  background: transparent !important;
}
html.kimi-wallpaper-on .u-bub,
html.kimi-wallpaper-on .agent-prompt-bubble,
html.kimi-wallpaper-on .composer-card {
  background: color-mix(in srgb, #ffffff 8%, var(--kw-card-surface, rgba(41, 41, 41, 0.46))) !important;
  border: 1px solid color-mix(in srgb, #ffffff 18%, transparent) !important;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.06) !important;
  backdrop-filter: blur(18px) saturate(1.15) !important;
  -webkit-backdrop-filter: blur(18px) saturate(1.15) !important;
}
html.kimi-wallpaper-on .jump-pill {
  background: color-mix(in srgb, #ffffff 8%, var(--kw-card-surface, rgba(41, 41, 41, 0.46))) !important;
  border: 1px solid color-mix(in srgb, #ffffff 18%, transparent) !important;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.06) !important;
  backdrop-filter: blur(18px) saturate(1.15) !important;
  -webkit-backdrop-filter: blur(18px) saturate(1.15) !important;
}
html.kimi-wallpaper-on .open-in {
  background: var(--kw-card-surface, rgba(41, 41, 41, 0.46)) !important;
  border: 1px solid var(--kw-card-border, rgba(255, 255, 255, 0.18)) !important;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.18) !important;
}
html.kimi-wallpaper-on .open-in-menu {
  background: var(--kw-surface, rgba(18, 18, 18, 0.55)) !important;
  backdrop-filter: blur(20px) saturate(1.15) !important;
  -webkit-backdrop-filter: blur(20px) saturate(1.15) !important;
}
html.kimi-wallpaper-on .ch-toggles .ui-icon-button,
html.kimi-wallpaper-on .ch-toggles button,
html.kimi-wallpaper-on .ch-act-more,
html.kimi-wallpaper-on .ch-session-info {
  background: transparent !important;
}
html.kimi-wallpaper-on .ch-terminal.open,
html.kimi-wallpaper-on .ch-panel.is-pressed,
html.kimi-wallpaper-on .ch-act-more.open,
html.kimi-wallpaper-on .ch-session-info.open,
html.kimi-wallpaper-on .ui-icon-button.is-pressed {
  background: var(--kw-card-surface, rgba(41, 41, 41, 0.46)) !important;
  border-color: var(--kw-card-border, rgba(255, 255, 255, 0.18)) !important;
}
html.kimi-wallpaper-on .user-menu-trigger {
  background: transparent !important;
}
html.kimi-wallpaper-on .user-menu-trigger:hover,
html.kimi-wallpaper-on .user-menu-trigger[aria-expanded='true'] {
  background: color-mix(in srgb, var(--color-text, #ffffff) 8%, transparent) !important;
}
html.kimi-wallpaper-on .user-menu-trigger .ui-avatar {
  background: transparent !important;
}
html.kimi-wallpaper-on .user-menu-trigger .ui-badge--neutral {
  background: transparent !important;
  border: 1px solid var(--kw-card-border, rgba(255, 255, 255, 0.18)) !important;
}
html.kimi-wallpaper-on .ws-home-action {
  background: var(--kw-card-surface, rgba(41, 41, 41, 0.46)) !important;
  border-color: var(--kw-card-border, rgba(255, 255, 255, 0.18)) !important;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.18) !important;
}
html.kimi-wallpaper-on .ws-home-action.open {
  background: var(--kw-active-surface, rgba(41, 41, 41, 0.4)) !important;
}
html.kimi-wallpaper-on .bsrc-pill {
  background: var(--kw-card-surface, rgba(41, 41, 41, 0.46)) !important;
  border-color: var(--kw-card-border, rgba(255, 255, 255, 0.18)) !important;
  backdrop-filter: blur(14px) saturate(1.15) !important;
  -webkit-backdrop-filter: blur(14px) saturate(1.15) !important;
}
html.kimi-wallpaper-on.kw-tips-on .ui-tip-surface,
html.kimi-wallpaper-on.kw-tips-on .ui-tip__bubble,
html.kimi-wallpaper-on.kw-tips-on .mention-tip,
html.kimi-wallpaper-on.kw-tips-on .tooltip-element {
  background: var(--kw-tip-surface, rgba(41, 41, 41, 0.72)) !important;
  color: var(--color-text, #ffffff) !important;
  backdrop-filter: blur(20px) saturate(1.15) !important;
  -webkit-backdrop-filter: blur(20px) saturate(1.15) !important;
}
html.kimi-wallpaper-on.kw-tips-on .ui-tip-surface,
html.kimi-wallpaper-on.kw-tips-on .ui-tip__bubble,
html.kimi-wallpaper-on.kw-tips-on .mention-tip {
  box-shadow: 0 0 0 1px var(--kw-card-border, rgba(255, 255, 255, 0.18)), 0 10px 28px rgba(0, 0, 0, 0.28) !important;
}
html.kimi-wallpaper-on.kw-tips-on .mention-tip-caret,
html.kimi-wallpaper-on.kw-tips-on .tooltip-arrow {
  background: var(--kw-tip-surface, rgba(41, 41, 41, 0.72)) !important;
}
html.kimi-wallpaper-on .chat-dock:before {
  display: none !important;
}
html.kimi-wallpaper-on .panes,
html.kimi-wallpaper-on .chat-scroll {
  -webkit-mask-image: linear-gradient(to bottom, #000 calc(100% - var(--kw-fade-start, 220px)), transparent calc(100% - var(--kw-fade-end, 120px)));
  mask-image: linear-gradient(to bottom, #000 calc(100% - var(--kw-fade-start, 220px)), transparent calc(100% - var(--kw-fade-end, 120px)));
  -webkit-mask-size: 100% 100%;
  mask-size: 100% 100%;
  -webkit-mask-repeat: no-repeat;
  mask-repeat: no-repeat;
}
/* A mask makes .chat-scroll the backdrop root for everything inside it, so a
   popover's backdrop-filter can no longer sample the wallpaper. The workspace
   panel only exists in the empty conversation, where there is no chat text for
   the composer fade to soften. The empty conversation also renders its own
   composer (.empty-composer) inside this scroll container rather than in
   .chat-dock, so the fade would clip the first-run input too. The mention and
   slash menus are anchored to the composer; they need the fade out of the way
   while open for the same reason. */
html.kimi-wallpaper-on .panes:has(.ws-panel),
html.kimi-wallpaper-on .chat-scroll:has(.ws-panel),
html.kimi-wallpaper-on .panes:has(.empty-composer),
html.kimi-wallpaper-on .chat-scroll:has(.empty-composer),
html.kimi-wallpaper-on .panes:has(.mention-menu:not(.is-sheet)),
html.kimi-wallpaper-on .chat-scroll:has(.mention-menu:not(.is-sheet)),
html.kimi-wallpaper-on .panes:has(.slash-menu:not(.is-sheet)),
html.kimi-wallpaper-on .chat-scroll:has(.slash-menu:not(.is-sheet)),
html.kimi-wallpaper-on .panes:has(.add-menu),
html.kimi-wallpaper-on .chat-scroll:has(.add-menu) {
  -webkit-mask-image: none !important;
  mask-image: none !important;
}

/* The mention and slash menus live inside the composer card. That card gets a
   glass blur of its own, and an element with backdrop-filter is a backdrop
   root for its descendants, so the menu's blur could only sample the card
   itself and the chat text behind the menu would stay sharp. The menu already
   draws its own glass surface, so the card's blur is redundant while open. */
html.kimi-wallpaper-on .composer-card:has(.mention-menu:not(.is-sheet)),
html.kimi-wallpaper-on .composer-card:has(.slash-menu:not(.is-sheet)),
html.kimi-wallpaper-on .composer-card:has(.add-menu) {
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
}

/* The secondary-model picker on the providers page scrolls its model list
   without the edge fades Kimi Code gives its other scrolling menus. The
   script mirrors the app's slash/mention menus: fade only the edges that
   still have content beyond them. */
.sm-picker__models[data-kw-fade='top'] {
  -webkit-mask-image: linear-gradient(to bottom, transparent, #000 var(--menu-scroll-fade, 20px));
  mask-image: linear-gradient(to bottom, transparent, #000 var(--menu-scroll-fade, 20px));
}
.sm-picker__models[data-kw-fade='bottom'] {
  -webkit-mask-image: linear-gradient(to top, transparent, #000 var(--menu-scroll-fade, 20px));
  mask-image: linear-gradient(to top, transparent, #000 var(--menu-scroll-fade, 20px));
}
.sm-picker__models[data-kw-fade='both'] {
  -webkit-mask-image: linear-gradient(to bottom, transparent 0, #000 var(--menu-scroll-fade, 20px), #000 calc(100% - var(--menu-scroll-fade, 20px)), transparent 100%);
  mask-image: linear-gradient(to bottom, transparent 0, #000 var(--menu-scroll-fade, 20px), #000 calc(100% - var(--menu-scroll-fade, 20px)), transparent 100%);
}

/* ---- Main-page session statistics panel ---- */
.content-wrap > .kw-stats-shell {
  flex: none;
  box-sizing: border-box;
  width: 100%;
  max-width: 560px;
  margin: 0 auto;
  padding: 0 14px 14px;
  position: relative;
  z-index: 2;
  display: none;
}
.content-wrap.kw-stats-on > .kw-stats-shell {
  display: block;
}
.content-wrap > .kw-stats-shell.is-expanded {
  max-width: var(--kw-stats-expanded-w, min(780px, 100%));
  padding-left: 0;
  padding-right: 0;
}
.kw-stat-card {
  --kw-stat-line: var(--kw-card-border, color-mix(in srgb, var(--color-line, rgba(255, 255, 255, 0.16)) 88%, transparent));
  --kw-stat-soft: color-mix(in srgb, var(--color-text, #ffffff) 4%, transparent);
  --kw-stat-soft-line: color-mix(in srgb, var(--color-text, #ffffff) 8%, transparent);
  --kw-stat-bar: color-mix(in srgb, var(--color-text, #ffffff) 9%, transparent);
  box-sizing: border-box;
  width: 100%;
  padding: 13px 14px 12px;
  display: flex;
  flex-direction: column;
  gap: 9px;
  color: var(--color-text, #ffffff);
  font-family: var(--font-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft YaHei UI", sans-serif);
  font-size: var(--text-sm, 13px);
  line-height: 1.4;
  text-align: left;
  user-select: none;
  background: var(--kw-glass-surface, color-mix(in srgb, var(--color-surface-raised, #292929) 78%, transparent));
  border: 1px solid var(--kw-stat-line);
  border-radius: 16px;
  box-shadow: 0 18px 46px rgba(0, 0, 0, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.06);
  backdrop-filter: blur(24px) saturate(1.22);
  -webkit-backdrop-filter: blur(24px) saturate(1.22);
  container-type: inline-size;
  container-name: kwstats;
  animation: kw-stat-in 180ms var(--ease-out, ease-out);
}
html:not(.kimi-wallpaper-on) .kw-stat-card {
  background: color-mix(in srgb, var(--color-surface-raised, #ffffff) 90%, transparent);
  border-color: var(--color-line, rgba(0, 0, 0, 0.16));
  box-shadow: var(--shadow-md, 0 8px 24px rgba(0, 0, 0, 0.12));
}
@keyframes kw-stat-in {
  from { opacity: 0; transform: translateY(5px) scale(0.992); }
  to { opacity: 1; transform: none; }
}
@keyframes kw-stat-pop-in {
  from { transform: translateY(-3px) scale(0.985); }
  to { transform: none; }
}
.kw-stat-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 8px;
  min-height: 28px;
}
/* The stats panel used to reuse the settings dialog's .ui-seg markup. Kimi Code
   scopes those host styles with a per-build data-v hash, and the empty home
   screen has no host .ui-seg to sniff the current hash from, so reused buttons
   fell back to native <button> chrome after a client update. Build and style
   the stats segmented controls here instead of borrowing host classes. */
.kw-stat-seg {
  display: inline-flex;
  align-items: center;
  box-sizing: border-box;
  font-family: inherit;
}
.kw-stat-seg__item {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  flex: 0 0 auto;
  margin: 0;
  border: 0;
  background: transparent;
  color: var(--color-text, #ffffff);
  font: inherit;
  font-weight: var(--weight-regular, 400);
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  transition: background 140ms ease, color 140ms ease, box-shadow 140ms ease;
}
.kw-stat-seg__item:hover {
  background: color-mix(in srgb, var(--color-text, #ffffff) 7%, transparent);
}
.kw-stat-seg__item:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--color-accent, #1783ff) 45%, transparent);
}
.kw-stat-tabs.kw-stat-seg {
  flex: 0 1 auto;
  width: auto;
  max-width: 100%;
  padding: 2px;
  gap: 2px;
  border-radius: 10px;
  background: color-mix(in srgb, var(--color-surface-sunken, #121212) 38%, transparent);
  border: 1px solid var(--kw-stat-soft-line);
  backdrop-filter: blur(14px) saturate(1.15);
  -webkit-backdrop-filter: blur(14px) saturate(1.15);
}
.kw-stat-tabs.kw-stat-seg .kw-stat-seg__item {
  flex: 0 0 auto;
  height: 24px;
  padding: 0 10px;
  font-size: 12px;
  border-radius: 7px;
}
.kw-stat-tabs.kw-stat-seg .kw-stat-seg__item.is-on {
  color: var(--color-text, #ffffff);
  background: color-mix(in srgb, var(--color-surface-raised, #292929) 72%, transparent);
  box-shadow: inset 0 0 0 1px var(--kw-stat-soft-line);
}
html.kimi-wallpaper-on .kw-stat-tabs.kw-stat-seg .kw-stat-seg__item.is-on {
  background: var(--kw-active-surface, rgba(41, 41, 41, 0.4)) !important;
  box-shadow: inset 0 0 0 1px var(--kw-card-border, rgba(255, 255, 255, 0.18)), inset 0 0 14px rgba(255, 255, 255, 0.05) !important;
}
.kw-stat-head-actions {
  margin-left: auto;
  min-width: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
}
.kw-stat-head-actions .kw-stat-filters {
  flex-wrap: nowrap;
  min-height: 28px;
}
.kw-stat-head-actions .kw-stat-select {
  flex: 0 1 168px;
  width: 168px;
  min-width: 110px;
  max-width: 168px;
}
.kw-stat-icon-btn {
  flex: none;
  width: 28px;
  height: 28px;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  border: 1px solid var(--kw-stat-soft-line);
  background: var(--kw-stat-soft);
  color: var(--color-text-muted, #999999);
  cursor: pointer;
  transition: background 160ms ease, color 160ms ease, border-color 160ms ease, transform 160ms var(--ease-out, ease-out);
}
.kw-stat-icon-btn:active {
  transform: scale(0.92);
}
.kw-stat-icon-btn:hover {
  color: var(--color-text, #ffffff);
  background: color-mix(in srgb, var(--color-text, #ffffff) 9%, transparent);
}
.kw-stat-icon-btn[aria-pressed='true'] {
  color: color-mix(in srgb, var(--color-accent, #1a88ff) 58%, var(--color-text, #ffffff));
  border-color: color-mix(in srgb, var(--color-accent, #1a88ff) 46%, transparent);
  background: color-mix(in srgb, var(--color-accent, #1a88ff) 16%, transparent);
}
.kw-stat-icon-btn:focus-visible,
.kw-stat-chip:focus-visible,
.kw-stat-select-btn:focus-visible,
.kw-stat-more:focus-visible,
.kw-stat-menu-item:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--color-accent, #1783ff) 45%, transparent);
}
.kw-stat-icon-btn svg,
.kw-stat-chip svg,
.kw-stat-select-btn svg {
  flex: none;
  width: 14px;
  height: 14px;
  display: block;
}
.kw-stat-filters {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  min-height: 28px;
}
.kw-stat-select {
  position: relative;
  flex: 0 1 168px;
  width: 168px;
  min-width: 110px;
  max-width: 168px;
}
.kw-stat-select-btn {
  box-sizing: border-box;
  width: 100%;
  height: 28px;
  padding: 0 8px 0 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  border-radius: 8px;
  border: 1px solid var(--kw-stat-soft-line);
  background: var(--kw-stat-soft);
  color: var(--color-text, #ffffff);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
  text-align: left;
}
.kw-stat-select-btn:hover {
  background: color-mix(in srgb, var(--color-text, #ffffff) 8%, transparent);
}
.kw-stat-select-label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.kw-stat-select-btn svg {
  width: 13px;
  height: 13px;
  color: var(--color-text-muted, #999999);
  transition: transform 140ms var(--ease-out, ease-out);
}
.kw-stat-select.is-open .kw-stat-select-btn svg {
  transform: rotate(180deg);
}
.kw-stat-menu {
  position: absolute;
  z-index: 30;
  top: calc(100% + 4px);
  left: 0;
  width: max(100%, 220px);
  max-width: min(300px, calc(100vw - 48px));
  max-height: 260px;
  overflow: auto;
  scrollbar-width: thin;
  scrollbar-color: color-mix(in srgb, var(--color-text, #ffffff) 22%, transparent) transparent;
  padding: 4px;
  display: flex;
  flex-direction: column;
  gap: 1px;
  border-radius: 10px;
  border: 1px solid var(--kw-card-border, var(--color-line, rgba(255, 255, 255, 0.16)));
  background: color-mix(in srgb, var(--color-menu-bg, #1f1f1f) 92%, transparent);
  backdrop-filter: blur(20px) saturate(1.15);
  -webkit-backdrop-filter: blur(20px) saturate(1.15);
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.3);
}
.kw-stat-menu[hidden] {
  display: none !important;
}
.kw-stat-menu::-webkit-scrollbar {
  width: 6px;
}
.kw-stat-menu::-webkit-scrollbar-thumb {
  border-radius: 999px;
  background: color-mix(in srgb, var(--color-text, #ffffff) 22%, transparent);
}
.kw-stat-menu::-webkit-scrollbar-track {
  background: transparent;
}
.kw-stat-menu-item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 28px;
  padding: 4px 8px;
  border: none;
  border-radius: 7px;
  background: transparent;
  color: var(--color-text, #ffffff);
  font: inherit;
  font-size: 12px;
  text-align: left;
  cursor: pointer;
}
.kw-stat-menu-item:hover {
  background: color-mix(in srgb, var(--color-text, #ffffff) 8%, transparent);
}
.kw-stat-menu-item.is-on {
  background: color-mix(in srgb, var(--color-text, #ffffff) 10%, transparent);
}
.kw-stat-menu-item span {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.kw-stat-menu-item small {
  margin-left: auto;
  color: var(--color-text-faint, #888888);
  font-size: 10px;
  flex: none;
}
.kw-stat-chip {
  flex: none;
  height: 28px;
  padding: 0 9px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border-radius: 8px;
  border: 1px solid var(--kw-stat-soft-line);
  background: var(--kw-stat-soft);
  color: var(--color-text-muted, #999999);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
  white-space: nowrap;
  transition: background 120ms ease, color 120ms ease, border-color 120ms ease;
}
.kw-stat-chip:hover {
  color: var(--color-text, #ffffff);
  background: color-mix(in srgb, var(--color-text, #ffffff) 8%, transparent);
}
.kw-stat-chip[aria-pressed='true'] {
  color: var(--color-text, #ffffff);
  background: color-mix(in srgb, var(--color-text, #ffffff) 9%, transparent);
  border-color: color-mix(in srgb, var(--color-text, #ffffff) 20%, transparent);
}
.kw-stat-range.kw-stat-seg {
  flex: none;
  width: auto;
  height: 28px;
  padding: 2px;
  gap: 1px;
  border-radius: 8px;
  background: color-mix(in srgb, var(--color-text, #ffffff) 4%, transparent);
  border: 1px solid var(--kw-stat-soft-line);
}
.kw-stat-range.kw-stat-seg .kw-stat-seg__item {
  flex: 0 0 auto;
  height: 22px;
  padding: 0 8px;
  font-size: 11.5px;
  border-radius: 6px;
}
.kw-stat-range.kw-stat-seg .kw-stat-seg__item.is-on {
  color: var(--color-text, #ffffff);
  background: color-mix(in srgb, var(--color-text, #ffffff) 12%, transparent);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--color-text, #ffffff) 12%, transparent);
}
html.kimi-wallpaper-on .kw-stat-range.kw-stat-seg .kw-stat-seg__item.is-on {
  background: var(--kw-active-surface, rgba(41, 41, 41, 0.4)) !important;
  box-shadow: inset 0 0 0 1px var(--kw-card-border, rgba(255, 255, 255, 0.18)) !important;
}
.kw-stat-filters .kw-stat-icon-btn {
  margin-left: auto;
}
.kw-stat-body {
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 9px;
}
.kw-stat-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
}
.kw-stat-cell {
  min-width: 0;
  padding: 8px 10px 9px;
  border-radius: 9px;
  border: 1px solid var(--kw-stat-soft-line);
  background: var(--kw-stat-soft);
}
.kw-stat-cell-label {
  color: var(--color-text-muted, #999999);
  font-size: 10.5px;
  line-height: 1.3;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.kw-stat-cell-value {
  margin-top: 2px;
  color: var(--color-text, #ffffff);
  font-size: clamp(14px, 1.6vw, 17px);
  font-weight: 650;
  line-height: 1.25;
  letter-spacing: -0.01em;
  font-variant-numeric: tabular-nums;
  white-space: normal;
  overflow-wrap: anywhere;
  word-break: break-word;
}
.kw-stat-cell-hint {
  margin-top: 2px;
  color: var(--color-text-faint, #888888);
  font-size: 10px;
  line-height: 1.3;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.kw-stat-heat-box {
  position: relative;
  isolation: isolate;
  contain: layout paint;
  box-sizing: border-box;
  width: 100%;
  margin-top: 1px;
  padding: 10px 11px 9px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  border-radius: 12px;
  border: 1px solid var(--kw-stat-soft-line);
  background: color-mix(in srgb, var(--color-surface-sunken, #121212) 48%, transparent);
  box-shadow: inset 0 1px 0 color-mix(in srgb, var(--color-text, #ffffff) 5%, transparent);
  overflow: hidden;
}
html:not(.kimi-wallpaper-on) .kw-stat-heat-box {
  background: color-mix(in srgb, var(--color-surface-sunken, #f4f4f6) 72%, transparent);
}
.kw-stat-heat-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}
.kw-stat-heat-title-wrap {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
}
.kw-stat-heat-title {
  color: var(--color-text, #ffffff);
  font-size: 12px;
  font-weight: 650;
  line-height: 1.3;
  letter-spacing: -0.01em;
}
.kw-stat-heat-sub {
  color: var(--color-text-muted, #999999);
  font-size: 10.5px;
  line-height: 1.3;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.kw-stat-heat-peak {
  flex: none;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 1px;
  text-align: right;
}
.kw-stat-heat-peak-label {
  color: var(--color-text-faint, #888888);
  font-size: 9.5px;
  line-height: 1.2;
}
.kw-stat-heat-peak-val {
  color: var(--color-text, #ffffff);
  font-size: 12px;
  font-weight: 650;
  line-height: 1.25;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  transition: opacity 160ms ease, transform 180ms cubic-bezier(0.23, 1, 0.32, 1);
}
.kw-stat-heat-peak-val.is-ticking {
  color: var(--kw-heat-peak-color, var(--color-text, #ffffff));
}
.kw-stat-heat-stage {
  position: relative;
  display: grid;
  grid-template-columns: 14px minmax(0, 1fr);
  column-gap: 6px;
  align-items: start;
}
.kw-stat-heat-y {
  display: grid;
  grid-template-rows: repeat(7, minmax(0, 1fr));
  row-gap: 3px;
  align-self: stretch;
  padding-bottom: 15px;
}
.kw-stat-heat-ylab {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  color: var(--color-text-faint, #7c7f8a);
  font-size: 9px;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  transition: color 140ms ease, font-weight 140ms ease;
}
.kw-stat-heat-ylab.is-peak {
  color: color-mix(in srgb, var(--color-text, #ffffff) 74%, var(--color-text-faint, #7c7f8a));
  font-weight: 600;
}
.kw-stat-heat-ylab.is-active {
  color: var(--color-text, #ffffff);
  font-weight: 700;
}
.kw-stat-heat-main {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.kw-stat-heatmap {
  position: relative;
  isolation: isolate;
  z-index: 1;
  display: grid;
  grid-auto-flow: column;
  grid-template-rows: repeat(7, minmax(0, 1fr));
  grid-auto-columns: minmax(0, 1fr);
  gap: 3px;
  width: 100%;
}
.kw-stat-heat-x {
  position: relative;
  height: 11px;
  width: 100%;
}
.kw-stat-heat-xlab {
  position: absolute;
  top: 0;
  color: var(--color-text-faint, #7c7f8a);
  font-size: 9px;
  line-height: 11px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  transition: color 140ms ease;
}
.kw-stat-heat-xlab.is-peak {
  color: color-mix(in srgb, var(--color-text, #ffffff) 74%, var(--color-text-faint, #7c7f8a));
  font-weight: 600;
}
.kw-stat-heat-xlab.is-active {
  color: var(--color-text, #ffffff);
  font-weight: 700;
}
.kw-stat-heat-canvas {
  position: absolute;
  inset: -10px -10px;
  width: calc(100% + 20px);
  height: calc(100% + 20px);
  z-index: 4;
  pointer-events: none;
}
.kw-stat-heat-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 2px;
  min-height: 18px;
}
.kw-stat-heat-legend {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  color: var(--color-text-faint, #888888);
  font-size: 9.5px;
  font-variant-numeric: tabular-nums;
}
.kw-stat-heat-legend-bar {
  display: block;
  width: 86px;
  height: 5px;
  border-radius: 999px;
  background: var(--kw-heat-legend-bg, linear-gradient(90deg, #181722, #6A587B, #E08266, #FCE3C4));
  box-shadow: inset 0 0 0 0.5px color-mix(in srgb, var(--color-text, #ffffff) 14%, transparent);
  transition: background 220ms ease;
}
.kw-stat-heat-theme-tag {
  flex: none;
  color: var(--color-text-faint, #888888);
  font-size: 10px;
  line-height: 1.2;
  white-space: nowrap;
}
.kw-stat-bars {
  --kw-bar-cols: 30;
  width: 100%;
  height: 112px;
  margin-top: 1px;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.kw-stat-bar-plot {
  position: relative;
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: repeat(var(--kw-bar-cols, 30), minmax(0, 1fr));
  align-items: end;
  gap: 2px;
  padding-top: 2px;
}
.kw-stat-bars[data-range='7d'] .kw-stat-bar-plot {
  gap: 6px;
}
.kw-stat-bar-plot::before {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  background-image: linear-gradient(
    to top,
    var(--kw-stat-soft-line, rgba(255, 255, 255, 0.08)) 1px,
    transparent 1px
  );
  background-size: 100% 25%;
  opacity: 0.85;
}
.kw-stat-bar-col {
  appearance: none;
  position: relative;
  z-index: 1;
  box-sizing: border-box;
  height: 100%;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 4px;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
.kw-stat-bar-col::before {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  left: 50%;
  z-index: 0;
  width: min(100%, 26px);
  border-radius: 4px;
  transform: translateX(-50%);
  background: transparent;
  pointer-events: none;
  transition: background 120ms ease;
}
.kw-stat-bar-col:hover::before,
.kw-stat-bar-col.is-selected::before {
  background: color-mix(in srgb, var(--color-text, #ffffff) 6%, transparent);
}
.kw-stat-bar-col:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--color-accent, #1a88ff) 55%, transparent);
}
.kw-stat-bar-fill {
  position: relative;
  z-index: 1;
  display: block;
  width: min(100%, 26px);
  height: 0;
  min-height: 2px;
  border-radius: 4px 4px 2px 2px;
  background: var(--kw-heat-bar-bg, linear-gradient(180deg, #8bd8ff 0%, #4b96f7 100%));
  box-shadow: 0 0 10px var(--kw-heat-bar-glow, rgba(93, 191, 255, 0.16));
  transition: filter 120ms ease, opacity 120ms ease;
}
.kw-stat-bar-fill.is-zero {
  display: none;
}
.kw-stat-bar-col:hover .kw-stat-bar-fill:not(.is-zero),
.kw-stat-bar-col.is-selected .kw-stat-bar-fill:not(.is-zero) {
  filter: brightness(1.1);
}
.kw-stat-bar-axis {
  position: relative;
  flex: none;
  height: 12px;
  color: var(--color-text-faint, #888888);
  font-size: 9.5px;
  line-height: 12px;
  font-variant-numeric: tabular-nums;
}
.kw-stat-bar-axis-label {
  position: absolute;
  top: 0;
  white-space: nowrap;
}
.kw-stat-viz-stage {
  width: 100%;
  margin: 0;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  overflow: hidden;
  will-change: height;
}
.kw-stat-viz-stage > .kw-stat-viz {
  margin-top: 0;
}
.kw-stat-viz-ghost {
  --kw-stat-soft: color-mix(in srgb, var(--color-text, #ffffff) 4%, transparent);
  --kw-stat-soft-line: color-mix(in srgb, var(--color-text, #ffffff) 8%, transparent);
  --kw-stat-bar: color-mix(in srgb, var(--color-text, #ffffff) 9%, transparent);
  --kw-stat-line: var(
    --kw-card-border,
    color-mix(in srgb, var(--color-line, rgba(255, 255, 255, 0.16)) 88%, transparent)
  );
  position: fixed !important;
  z-index: 2147482400;
  margin: 0 !important;
  pointer-events: none;
  transform-origin: center;
  will-change: opacity, transform;
}
.kw-stats-shell.is-reranging .kw-stat-viz-stage {
  pointer-events: none;
}
.kw-stat-heat-cell.kw-stat-viz-enter {
  animation: kw-stat-heat-cell-in 220ms var(--ease-out, ease-out) both;
}
.kw-stat-bar-col.kw-stat-viz-enter {
  transform-origin: bottom center;
  animation: kw-stat-bar-col-in 220ms var(--ease-out, ease-out) both;
}
@keyframes kw-stat-heat-cell-in {
  from {
    opacity: 0;
    transform: scale(0.55);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}
@keyframes kw-stat-bar-col-in {
  from {
    opacity: 0;
    transform: scaleY(0.25);
  }
  to {
    opacity: 1;
    transform: scaleY(1);
  }
}
.kw-stat-heat-cell {
  appearance: none;
  position: relative;
  display: block;
  box-sizing: border-box;
  width: 100%;
  aspect-ratio: 1;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 3px;
  background: color-mix(in srgb, var(--color-text, #ffffff) 6.5%, transparent);
  box-shadow: inset 0 0 0 0.5px color-mix(in srgb, var(--color-text, #ffffff) 6%, transparent);
  min-width: 0;
  font: inherit;
  color: inherit;
  cursor: pointer;
  transition: opacity 90ms ease;
}
.kw-stat-heat-cell[data-active='1'] {
  box-shadow: inset 0 0 0 0.5px color-mix(in srgb, #ffffff 14%, transparent);
}
.kw-stat-heat-cell[data-peak='1'] {
  box-shadow:
    inset 0 0 0 0.5px rgba(255, 255, 255, 0.28),
    0 0 8px var(--kw-cell-glow, rgba(255, 240, 190, 0.4));
}
.kw-stat-heat-box.is-hovering .kw-stat-heat-cell:not(.is-hovered) {
  opacity: 0.32;
}
.kw-stat-heat-box.is-hovering .kw-stat-heat-cell.is-hovered {
  opacity: 1;
  box-shadow:
    0 0 0 1.5px rgba(255, 255, 255, 0.94),
    0 0 10px var(--kw-cell-glow, rgba(255, 255, 255, 0.35));
}
.kw-stat-heat-cell.is-selected {
  box-shadow: 0 0 0 1.5px rgba(255, 255, 255, 0.92), 0 0 10px var(--kw-cell-glow, rgba(26, 136, 255, 0.45));
}
.kw-stat-heat-cell:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--color-accent, #1a88ff) 65%, transparent);
}
/* Rich heatmap tooltip integrated with native .ui-tip-surface / .ui-tip__bubble */
.ui-tip-surface.ui-tip__bubble.kw-stat-heat-card {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 2147483001 !important;
  display: flex;
  flex-direction: column;
  gap: 8px;
  -webkit-line-clamp: unset;
  white-space: normal;
  overflow: visible;
  box-sizing: border-box;
  width: 232px;
  max-width: 248px;
  padding: 10px 11px 9px;
  border-radius: 12px;
  text-align: left;
  user-select: none;
  pointer-events: none;
  will-change: transform, opacity;
}
.ui-tip-surface.ui-tip__bubble.kw-stat-heat-card:not(.positioned) {
  opacity: 0;
}
.ui-tip-surface.ui-tip__bubble.kw-stat-heat-card.positioned {
  opacity: 1;
}
.kw-stat-hc-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.kw-stat-hc-title-wrap {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.kw-stat-hc-dot {
  width: 9px;
  height: 9px;
  border-radius: 3px;
  flex: none;
  box-shadow: inset 0 0 0 0.5px color-mix(in srgb, currentColor 28%, transparent);
}
.kw-stat-hc-day {
  color: currentColor;
  font-size: 12px;
  font-weight: 650;
  white-space: nowrap;
}
.kw-stat-hc-date {
  color: color-mix(in srgb, currentColor 64%, transparent);
  font-size: 10.5px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.kw-stat-hc-hero {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.kw-stat-hc-val-row {
  display: flex;
  align-items: baseline;
  gap: 7px;
}
.kw-stat-hc-val {
  color: currentColor;
  font-size: 20px;
  font-weight: 700;
  line-height: 1.1;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
}
.kw-stat-hc-badge {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 1px 6px;
  border-radius: 5px;
  font-size: 10px;
  font-weight: 650;
  line-height: 1.45;
  font-variant-numeric: tabular-nums;
  background: color-mix(in srgb, currentColor 10%, transparent);
  color: color-mix(in srgb, currentColor 76%, transparent);
}
.kw-stat-hc-badge[data-tone='up'] {
  background: color-mix(in srgb, #10b981 20%, transparent);
  color: color-mix(in srgb, #10b981 78%, currentColor);
}
.kw-stat-hc-badge[data-tone='down'] {
  background: color-mix(in srgb, #f59e0b 20%, transparent);
  color: color-mix(in srgb, #f59e0b 78%, currentColor);
}
.kw-stat-hc-sub {
  color: color-mix(in srgb, currentColor 66%, transparent);
  font-size: 10.5px;
  line-height: 1.35;
  font-variant-numeric: tabular-nums;
}
.kw-stat-hc-tiles {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}
.kw-stat-hc-tile {
  padding: 6px 7px;
  border-radius: 8px;
  border: 1px solid color-mix(in srgb, currentColor 12%, transparent);
  background: color-mix(in srgb, currentColor 6%, transparent);
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.kw-stat-hc-tile-label {
  color: color-mix(in srgb, currentColor 62%, transparent);
  font-size: 9.5px;
  line-height: 1.25;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.kw-stat-hc-tile-val {
  display: flex;
  align-items: baseline;
  gap: 4px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.kw-stat-hc-tile-val b {
  color: currentColor;
  font-size: 12px;
  font-weight: 650;
}
.kw-stat-hc-tile-val span {
  color: color-mix(in srgb, currentColor 54%, transparent);
  font-size: 9.5px;
}
.kw-stat-hc-foot {
  padding-top: 6px;
  border-top: 1px solid color-mix(in srgb, currentColor 12%, transparent);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 10.5px;
  font-variant-numeric: tabular-nums;
}
.kw-stat-hc-foot-label {
  color: color-mix(in srgb, currentColor 64%, transparent);
}
.kw-stat-hc-foot-val {
  color: currentColor;
  font-weight: 650;
}
.kw-stat-book {
  margin-top: 1px;
  font-size: 11.5px;
  line-height: 1.45;
  color: var(--color-text, #ffffff);
}
.kw-stat-book strong {
  font-weight: 650;
}
.kw-stat-foot {
  color: var(--color-text-faint, #888888);
  font-size: 10.5px;
  line-height: 1.4;
}
.kw-stat-chart-wrap {
  position: relative;
  width: 100%;
  height: 165px;
  margin: 1px 0 2px;
}
.kw-stat-chart {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}
.kw-stat-tooltip {
  position: absolute;
  z-index: 20;
  min-width: 120px;
  max-width: 230px;
  padding: 6px 8px;
  border-radius: 8px;
  border: 1px solid var(--kw-card-border, var(--color-line, rgba(255, 255, 255, 0.16)));
  background: var(--kw-menu-surface, color-mix(in srgb, var(--color-menu-bg, #1f1f1f) 90%, transparent));
  color: var(--color-text, #ffffff);
  box-shadow: 0 10px 26px rgba(0, 0, 0, 0.28);
  backdrop-filter: blur(16px) saturate(1.15);
  -webkit-backdrop-filter: blur(16px) saturate(1.15);
  font-size: 11px;
  line-height: 1.45;
  pointer-events: none;
  opacity: 0;
  transform: translate(-50%, -100%);
  transition: opacity 90ms ease;
}
.kw-stat-tooltip.is-on {
  opacity: 1;
}
.kw-stat-tooltip-title {
  font-weight: 600;
  margin-bottom: 2px;
}
.kw-stat-tooltip-row {
  display: flex;
  align-items: center;
  gap: 5px;
  white-space: nowrap;
  color: var(--color-text-muted, #aaaaaa);
}
.kw-stat-tooltip-row b {
  margin-left: auto;
  color: var(--color-text, #ffffff);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.kw-stat-tooltip-dot {
  width: 6px;
  height: 6px;
  border-radius: 2px;
  flex: none;
}
.kw-stat-models {
  display: flex;
  flex-direction: column;
  margin-top: 1px;
}
.kw-stat-model-row {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) minmax(0, auto) 42px;
  align-items: center;
  gap: 7px;
  min-height: 24px;
  padding: 2px 0;
}
.kw-stat-model-swatch {
  width: 8px;
  height: 8px;
  border-radius: 2px;
}
.kw-stat-model-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12px;
  font-weight: 550;
  color: var(--color-text, #ffffff);
}
.kw-stat-model-meta {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 10.5px;
  color: var(--color-text-muted, #999999);
  font-variant-numeric: tabular-nums;
  text-align: right;
}
.kw-stat-model-pct {
  font-size: 12px;
  font-weight: 600;
  text-align: right;
  font-variant-numeric: tabular-nums;
  color: var(--color-text, #ffffff);
}
.kw-stat-more {
  margin-top: 1px;
  align-self: flex-start;
  padding: 2px 0;
  border: none;
  background: transparent;
  color: var(--color-text-muted, #999999);
  font: inherit;
  font-size: 11px;
  cursor: pointer;
}
.kw-stat-more:hover {
  color: var(--color-text, #ffffff);
}
.kw-stat-quota-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}
.kw-stat-quota-title {
  color: var(--color-text-muted, #999999);
  font-size: 12px;
}
.kw-stat-quota-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 8px;
}
.kw-stat-quota-card {
  min-width: 0;
  padding: 10px 11px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  border-radius: 10px;
  border: 1px solid var(--kw-stat-soft-line);
  background: var(--kw-stat-soft);
}
.kw-stat-quota-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.kw-stat-quota-name {
  font-size: 13px;
  font-weight: 650;
  color: var(--color-text, #ffffff);
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.kw-stat-badge {
  flex: none;
  padding: 1px 8px;
  border-radius: 999px;
  border: 1px solid color-mix(in srgb, var(--color-accent, #1a88ff) 42%, transparent);
  background: color-mix(in srgb, var(--color-accent, #1a88ff) 14%, transparent);
  color: color-mix(in srgb, var(--color-accent, #1a88ff) 50%, var(--color-text, #ffffff));
  font-size: 10px;
  line-height: 1.6;
  font-weight: 550;
}
.kw-stat-badge[data-tone='warn'] {
  border-color: color-mix(in srgb, #f59e0b 46%, transparent);
  background: color-mix(in srgb, #f59e0b 14%, transparent);
  color: color-mix(in srgb, #f59e0b 52%, var(--color-text, #ffffff));
}
.kw-stat-badge[data-tone='danger'] {
  border-color: color-mix(in srgb, #ef4444 46%, transparent);
  background: color-mix(in srgb, #ef4444 14%, transparent);
  color: color-mix(in srgb, #ef4444 55%, var(--color-text, #ffffff));
}
.kw-stat-quota-row {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.kw-stat-quota-row-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  font-size: 11px;
  color: var(--color-text-muted, #999999);
}
.kw-stat-quota-row-val {
  color: var(--color-text, #ffffff);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  text-align: right;
}
.kw-stat-quota-pct {
  color: var(--color-text, #ffffff);
  font-weight: 650;
}
.kw-stat-quota-cd {
  color: var(--color-text-muted, #999999);
  font-size: 10.5px;
  font-weight: 500;
}
.kw-stat-quota-bar {
  height: 5px;
  overflow: hidden;
  border-radius: 999px;
  background: var(--kw-stat-bar);
}
.kw-stat-quota-fill {
  display: block;
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #6da8ff, #8bd8ff);
  transition: width 260ms var(--ease-out, ease-out);
}
.kw-stat-quota-fill.is-low {
  background: linear-gradient(90deg, #f59e0b, #fbbf24);
}
.kw-stat-quota-fill.is-empty {
  background: #ef4444;
}
.kw-stat-empty,
.kw-stat-error {
  padding: 16px 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  text-align: center;
  color: var(--color-text-muted, #999999);
  font-size: 12px;
}
.kw-stat-error-detail {
  color: var(--color-text-faint, #888888);
  font-size: 11px;
  max-width: 360px;
  word-break: break-word;
}
.kw-stat-quota-state {
  min-height: 148px;
  padding: 20px 16px 18px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  text-align: center;
  border-radius: 12px;
  border: 1px solid var(--kw-stat-soft-line);
  background: var(--kw-stat-soft);
}
.kw-stat-quota-state-icon {
  flex: none;
  width: 38px;
  height: 38px;
  margin-bottom: 3px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  border: 1px solid color-mix(in srgb, var(--color-accent, #1a88ff) 34%, transparent);
  background: color-mix(in srgb, var(--color-accent, #1a88ff) 12%, transparent);
  color: color-mix(in srgb, var(--color-accent, #1a88ff) 62%, var(--color-text, #ffffff));
}
.kw-stat-quota-state-icon svg {
  display: block;
}
.kw-stat-quota-state-title {
  color: var(--color-text, #ffffff);
  font-size: 12.5px;
  font-weight: 650;
  line-height: 1.4;
}
.kw-stat-quota-state-desc {
  max-width: 360px;
  color: var(--color-text-muted, #999999);
  font-size: 11px;
  line-height: 1.55;
}
.kw-stat-quota-state-detail {
  max-width: 360px;
  color: var(--color-text-faint, #888888);
  font-size: 10.5px;
  line-height: 1.45;
  word-break: break-word;
}
.kw-stat-quota-state .ui-button {
  margin-top: 4px;
}
.kw-stat-spinner {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  border: 2px solid color-mix(in srgb, var(--color-text, #ffffff) 16%, transparent);
  border-top-color: var(--color-text-muted, #999999);
  animation: kw-stat-spin 800ms linear infinite;
}
@keyframes kw-stat-spin {
  to { transform: rotate(360deg); }
}
.kw-stat-meta-line {
  color: var(--color-text-faint, #888888);
  font-size: 10.5px;
}

/* Expanded overview split and live quota sidebar */
.kw-stat-expanded-split {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 232px;
  gap: 14px;
  align-items: stretch;
}
.kw-stat-overview-main {
  box-sizing: border-box;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 9px;
}
.kw-stat-overview-main > .kw-stat-foot {
  margin-top: auto;
}
.kw-stat-side {
  box-sizing: border-box;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 9px;
  padding-left: 14px;
  border-left: 1px solid var(--kw-stat-soft-line);
}
.kw-stat-side-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 26px;
}
.kw-stat-side-title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  color: var(--color-text-muted, #999999);
  font-size: 12px;
  white-space: nowrap;
}
.kw-stat-side-dot {
  flex: none;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--color-accent, #1a88ff);
}
.kw-stat-sync-btn {
  flex: none;
  height: 24px;
  padding: 0 8px;
  border-radius: 7px;
  border: 1px solid var(--kw-stat-soft-line);
  background: var(--kw-stat-soft);
  color: var(--color-text-muted, #999999);
  font: inherit;
  font-size: 11px;
  line-height: 1;
  cursor: pointer;
  transition: background 120ms ease, color 120ms ease, opacity 120ms ease;
}
.kw-stat-sync-btn:hover:not(:disabled) {
  color: var(--color-text, #ffffff);
  background: color-mix(in srgb, var(--color-text, #ffffff) 8%, transparent);
}
.kw-stat-sync-btn:disabled {
  opacity: 0.55;
  cursor: default;
}
.kw-stat-sync-btn:focus-visible,
.kw-stat-side-link:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--color-accent, #1a88ff) 45%, transparent);
}
.kw-stat-side-card {
  min-width: 0;
  padding: 9px 10px;
  display: flex;
  flex-direction: column;
  gap: 7px;
  border-radius: 10px;
  border: 1px solid var(--kw-stat-soft-line);
  background: var(--kw-stat-soft);
}
.kw-stat-side-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.kw-stat-side-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--color-text, #ffffff);
  font-size: 12.5px;
  font-weight: 650;
}
.kw-stat-side-row {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.kw-stat-side-row-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  color: var(--color-text-muted, #999999);
  font-size: 11px;
}
.kw-stat-side-row-head > span:first-child {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.kw-stat-side-val {
  flex: none;
  display: inline-flex;
  align-items: baseline;
  gap: 4px;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.kw-stat-side-val .kw-stat-quota-pct {
  font-size: 11px;
}
.kw-stat-side-val .kw-stat-quota-cd {
  font-size: 10px;
}
.kw-stat-side-state {
  min-height: 106px;
  padding: 12px 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border-radius: 10px;
  border: 1px solid var(--kw-stat-soft-line);
  background: var(--kw-stat-soft);
  color: var(--color-text-muted, #999999);
  font-size: 11px;
  text-align: center;
}
.kw-stat-side-state .kw-stat-spinner {
  width: 14px;
  height: 14px;
}
.kw-stat-side-state-detail {
  max-width: 190px;
  color: var(--color-text-faint, #888888);
  font-size: 10px;
  line-height: 1.35;
  word-break: break-word;
}
.kw-stat-side-unavailable-title {
  color: var(--color-text, #ffffff);
  font-size: 12px;
  font-weight: 600;
  line-height: 1.35;
}
.kw-stat-side-foot {
  margin-top: auto;
  padding-top: 9px;
  border-top: 1px solid var(--kw-stat-soft-line);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 11px;
}
.kw-stat-side-pool {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  color: var(--color-text-muted, #999999);
  white-space: nowrap;
}
.kw-stat-side-link {
  flex: none;
  padding: 0;
  border: none;
  background: transparent;
  color: color-mix(in srgb, var(--color-accent, #1a88ff) 72%, var(--color-text, #ffffff));
  font: inherit;
  font-size: 11px;
  cursor: pointer;
  white-space: nowrap;
}
.kw-stat-side-link:hover {
  filter: brightness(1.12);
  text-decoration: underline;
}
.kw-stat-day-pop {
  --kw-stat-soft-line: color-mix(in srgb, var(--color-text, #ffffff) 8%, transparent);
  --kw-stat-bar: color-mix(in srgb, var(--color-text, #ffffff) 9%, transparent);
  position: fixed;
  z-index: 2147482999;
  box-sizing: border-box;
  width: 304px;
  max-width: calc(100vw - 16px);
  padding: 10px 12px 9px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  color: var(--color-text, #ffffff);
  font-family: var(--font-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft YaHei UI", sans-serif);
  font-size: var(--text-sm, 13px);
  line-height: 1.4;
  user-select: none;
  background: color-mix(in srgb, var(--color-menu-bg, #1f1f1f) 94%, transparent);
  border: 1px solid var(--kw-card-border, var(--color-line, rgba(255, 255, 255, 0.16)));
  border-radius: 12px;
  box-shadow: 0 18px 44px rgba(0, 0, 0, 0.32), inset 0 1px 0 rgba(255, 255, 255, 0.06);
  backdrop-filter: blur(24px) saturate(1.15);
  -webkit-backdrop-filter: blur(24px) saturate(1.15);
  animation: kw-stat-pop-in 120ms var(--ease-out, ease-out);
}
html:not(.kimi-wallpaper-on) .kw-stat-day-pop {
  background: color-mix(in srgb, var(--color-surface-raised, #ffffff) 94%, transparent);
  border-color: var(--color-line, rgba(0, 0, 0, 0.16));
}
.kw-stat-day-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.kw-stat-day-title {
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.kw-stat-day-date {
  color: var(--color-text, #ffffff);
  font-size: 13px;
  font-weight: 650;
  white-space: nowrap;
}
.kw-stat-day-sub {
  color: var(--color-text-muted, #999999);
  font-size: 11px;
  white-space: nowrap;
}
.kw-stat-day-close {
  flex: none;
  width: 22px;
  height: 22px;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--color-text-muted, #999999);
  cursor: pointer;
}
.kw-stat-day-close:hover {
  color: var(--color-text, #ffffff);
  background: color-mix(in srgb, var(--color-text, #ffffff) 9%, transparent);
}
.kw-stat-day-close:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--color-accent, #1a88ff) 45%, transparent);
}
.kw-stat-day-close svg {
  display: block;
  width: 12px;
  height: 12px;
}
.kw-stat-day-summary {
  color: var(--color-text-muted, #999999);
  font-size: 11px;
}
.kw-stat-day-summary b {
  color: var(--color-text, #ffffff);
  font-weight: 650;
  font-variant-numeric: tabular-nums;
}
.kw-stat-day-rows {
  display: flex;
  flex-direction: column;
  gap: 1px;
  max-height: 240px;
  overflow-y: auto;
  padding-right: 2px;
  scrollbar-width: thin;
  scrollbar-color: color-mix(in srgb, var(--color-text, #ffffff) 22%, transparent) transparent;
}
.kw-stat-day-rows::-webkit-scrollbar {
  width: 5px;
}
.kw-stat-day-rows::-webkit-scrollbar-thumb {
  border-radius: 999px;
  background: color-mix(in srgb, var(--color-text, #ffffff) 22%, transparent);
}
.kw-stat-day-rows::-webkit-scrollbar-track {
  background: transparent;
}
.kw-stat-day-row {
  display: grid;
  grid-template-columns: 14px 8px minmax(0, 1fr) auto;
  column-gap: 7px;
  row-gap: 4px;
  align-items: center;
  min-width: 0;
  padding: 4px 0;
}
.kw-stat-day-rank {
  color: var(--color-text-faint, #888888);
  font-size: 10px;
  font-variant-numeric: tabular-nums;
  text-align: right;
}
.kw-stat-day-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--color-text, #ffffff);
  font-size: 12px;
  font-weight: 550;
}
.kw-stat-day-val {
  display: inline-flex;
  align-items: baseline;
  gap: 3px;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
  font-size: 11px;
  color: var(--color-text-muted, #999999);
}
.kw-stat-day-val b {
  color: var(--color-text, #ffffff);
  font-weight: 650;
}
.kw-stat-day-pct {
  color: var(--color-text-muted, #999999);
  font-size: 10px;
}
.kw-stat-day-bar {
  grid-column: 2 / -1;
  display: block;
  height: 3px;
  border-radius: 999px;
  overflow: hidden;
  background: var(--kw-stat-bar);
}
.kw-stat-day-fill {
  display: block;
  height: 100%;
  border-radius: 999px;
}
.kw-stat-day-empty {
  padding: 10px 0;
  text-align: center;
  color: var(--color-text-muted, #999999);
  font-size: 11.5px;
}
.kw-stat-heat-tip {
  z-index: 2147483000 !important;
}

@container kwstats (max-width: 420px) {
  .kw-stat-card { padding: 11px 11px 10px; }
  .kw-stat-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .kw-stat-heat-box { padding: 8px 9px 7px; gap: 6px; }
  .kw-stat-heatmap { gap: 2px; }
  .kw-stat-heat-y { row-gap: 2px; }
  .kw-stat-heat-legend-bar { width: 58px; }
  .kw-stat-bars { height: 104px; }
  .kw-stat-chart-wrap { height: 145px; }
  .kw-stat-quota-grid { grid-template-columns: 1fr; }
  .kw-stat-model-meta { font-size: 10px; }
}
@container kwstats (max-width: 580px) {
  .kw-stat-expanded-split {
    grid-template-columns: 1fr;
    gap: 10px;
  }
  .kw-stat-side {
    padding-left: 0;
    padding-top: 10px;
    border-left: 0;
    border-top: 1px solid var(--kw-stat-soft-line);
  }
  .kw-stat-side-foot {
    margin-top: 0;
  }
  .kw-stat-head-actions .kw-stat-filters {
    flex-wrap: wrap;
  }
  .kw-stat-head-actions .kw-stat-select {
    flex: 1 1 130px;
    width: auto;
    max-width: none;
  }
}

@container kwstats (max-width: 340px) {
  .kw-stat-model-row { grid-template-columns: auto minmax(0, 1fr) 38px; }
  .kw-stat-model-meta { display: none; }
  .kw-stat-cell-value { font-size: 14px; }
}
@media (max-height: 900px) {
  .content-wrap > .kw-stats-shell { padding-bottom: 10px; }
  .kw-stat-card { padding-top: 10px; padding-bottom: 9px; gap: 7px; }
  .kw-stat-chart-wrap { height: 138px; }
  .kw-stat-bars { height: 100px; }
  .kw-stat-heat-box { padding: 8px 10px 7px; gap: 6px; }
  .kw-stat-heatmap { gap: 2px; }
  .kw-stat-heat-y { row-gap: 2px; }
  .kw-stat-heat-cell { border-radius: 2px; }
}

/* Expand / collapse motion */
.content-wrap > .kw-stats-shell.is-stretching {
  will-change: max-width;
}
.content-wrap > .kw-stats-shell.is-morphing {
  will-change: max-width, height;
}
.kw-stats-shell.is-stretching .kw-stat-card,
.kw-stats-shell.is-morphing .kw-stat-card {
  pointer-events: none;
}
.kw-stats-shell.is-morphing .kw-stat-card {
  height: 100%;
  overflow: hidden;
}
.kw-stats-shell.is-morphing .kw-stat-card > * {
  flex-shrink: 0;
}
.kw-stats-shell.is-morphing .kw-stat-side {
  overflow: hidden;
}
.kw-stat-flip-active {
  position: relative;
  z-index: 6;
  transform-origin: top left;
  will-change: transform;
  transition: none !important;
}
.kw-stat-models-main {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 9px;
}
.kw-stat-side-ghost {
  --kw-stat-soft-line: color-mix(in srgb, var(--color-text, #ffffff) 8%, transparent);
  --kw-stat-soft: color-mix(in srgb, var(--color-text, #ffffff) 4%, transparent);
  --kw-stat-bar: color-mix(in srgb, var(--color-text, #ffffff) 9%, transparent);
  position: fixed;
  z-index: 2147482400;
  margin: 0;
  pointer-events: none;
  box-sizing: border-box;
  overflow: hidden;
  background: var(--kw-glass-surface, color-mix(in srgb, var(--color-surface-raised, #292929) 78%, transparent));
  border: 1px solid var(--kw-card-border, var(--color-line, rgba(255, 255, 255, 0.16)));
  border-radius: 12px;
  backdrop-filter: blur(24px) saturate(1.22);
  -webkit-backdrop-filter: blur(24px) saturate(1.22);
}
`;

  const SETTINGS_CSS = `
#kimi-wallpaper-tab {
  order: 90;
}
#kimi-wallpaper-settings {
  display: none;
}
#kimi-wallpaper-settings.kws-on {
  display: block !important;
}
/* The panel borrows Kimi Code's settings row/section classes, but 1.9.0
   rewrote those templates and no longer ships styles for them, so the layout
   is declared here instead of depending on the client's scoped CSS. */
#kimi-wallpaper-settings {
  font-family: var(--font-ui, inherit);
}
#kimi-wallpaper-settings .sec + .sec {
  margin-top: 28px;
}
#kimi-wallpaper-settings .sec-title {
  margin: 0 0 8px;
  color: var(--color-text, #fff);
  font-size: var(--text-lg, 18px);
  font-weight: 500;
  line-height: 24px;
}
#kimi-wallpaper-settings .settings-group {
  overflow: hidden;
  border-radius: var(--radius-xl, 16px);
}
#kimi-wallpaper-settings .row {
  display: flex;
  align-items: center;
  gap: 24px;
  min-height: 42px;
  padding: 11px 16px;
  box-sizing: border-box;
}
#kimi-wallpaper-settings .row + .row {
  border-top: 1px solid var(--color-separator, rgba(255, 255, 255, 0.08));
}
#kimi-wallpaper-settings .rlabel {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  color: var(--color-text, #fff);
  font-size: var(--text-base, 14px);
  line-height: 20px;
}
#kimi-wallpaper-settings .rlabel > .hint {
  display: block;
  color: var(--color-text-faint, #888);
  font-size: var(--text-xs, 12px);
  line-height: 16px;
}
#kimi-wallpaper-settings .row > .ui-seg,
#kimi-wallpaper-settings .row > .ui-switch {
  flex: none;
}
.settings-region .body:has(> #kimi-wallpaper-settings.kws-on) > .panel:not(#kimi-wallpaper-settings),
.settings-region .body:has(> #kimi-wallpaper-settings.kws-on) > .settings-subpage,
.settings-dialog:has(#kimi-wallpaper-settings.kws-on) .settings-subpage,
.sd > .body:has(> #kimi-wallpaper-settings.kws-on) > :not(#kimi-wallpaper-settings) {
  display: none !important;
}
#kimi-wallpaper-settings .kws-presets {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 8px;
  width: 100%;
}
#kimi-wallpaper-settings .kws-heat-presets {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 7px;
  width: 100%;
}
#kimi-wallpaper-settings .kws-heat-preset {
  position: relative;
  height: 44px;
  padding: 0;
  overflow: hidden;
  border: 1px solid var(--color-line, rgba(255, 255, 255, 0.14));
  border-radius: var(--radius-md, 8px);
  color: #fff;
  font: inherit;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  transition: transform 140ms cubic-bezier(0.23, 1, 0.32, 1), box-shadow 140ms ease;
}
#kimi-wallpaper-settings .kws-heat-preset:active {
  transform: scale(0.97);
}
#kimi-wallpaper-settings .kws-heat-preset > span {
  position: absolute;
  inset: auto 0 0 0;
  padding: 2px 7px;
  background: linear-gradient(to top, rgba(0, 0, 0, 0.62), transparent 95%);
  text-align: left;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.72);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
#kimi-wallpaper-settings .kws-heat-preset.is-on {
  border-color: transparent;
  box-shadow: 0 0 0 2px var(--color-accent, #1783ff);
}
#kimi-wallpaper-settings .kws-heat-preset:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px var(--color-accent, #1783ff), 0 0 0 4px color-mix(in srgb, var(--color-accent, #1783ff) 28%, transparent);
}
#kimi-wallpaper-settings .kws-heat-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 2px;
  color: var(--color-text-muted, #9a9da8);
  font-size: 11px;
}
#kimi-wallpaper-settings .kws-heat-meta-dots {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
#kimi-wallpaper-settings .kws-heat-meta-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  box-shadow: inset 0 0 0 0.5px rgba(255, 255, 255, 0.28);
}
#kimi-wallpaper-settings .kws-heat-meta-hex {
  font-family: ui-monospace, "Cascadia Mono", Consolas, monospace;
  font-size: 10.5px;
  color: var(--color-text-faint, #888);
}
#kimi-wallpaper-settings .kws-preset {
  position: relative;
  height: 48px;
  padding: 0;
  overflow: hidden;
  border: 1px solid var(--color-line, rgba(0, 0, 0, 0.12));
  border-radius: var(--radius-md, 8px);
  background-color: var(--color-surface-sunken, #f2f2f2);
  background-position: center;
  background-size: cover;
  color: #fff;
  font: inherit;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
}
#kimi-wallpaper-settings .kws-preset > span {
  position: absolute;
  inset: auto 0 0 0;
  padding: 2px 7px;
  background: linear-gradient(to top, rgba(0, 0, 0, 0.55), transparent 90%);
  text-align: left;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.7);
}
#kimi-wallpaper-settings .kws-preset.is-on {
  border-color: transparent;
  box-shadow: 0 0 0 2px var(--color-accent, #1783ff);
}
#kimi-wallpaper-settings .kws-preset:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px var(--color-accent, #1783ff), 0 0 0 4px color-mix(in srgb, var(--color-accent, #1783ff) 28%, transparent);
}
#kimi-wallpaper-settings .kws-preset[data-preset='none'] {
  background: var(--color-surface-sunken, #f2f2f2);
  color: var(--color-text-muted, #888);
}
#kimi-wallpaper-settings .kws-preset[data-preset='none'] > span {
  background: transparent;
  text-shadow: none;
}
#kimi-wallpaper-settings .kws-block {
  flex-direction: column;
  align-items: stretch;
  gap: 10px;
}
#kimi-wallpaper-settings .kws-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}
#kimi-wallpaper-settings .kws-status {
  min-height: 14px;
  color: var(--color-text-faint, #999);
  font-size: var(--text-xs, 12px);
}
#kimi-wallpaper-settings .kws-range {
  display: flex;
  flex: none;
  align-items: center;
  gap: 10px;
}
#kimi-wallpaper-settings .kws-range input[type='range'] {
  width: 240px;
  accent-color: var(--color-accent, #1783ff);
}
#kimi-wallpaper-settings .kws-val {
  width: 40px;
  color: var(--color-text-muted, #888);
  font-size: var(--text-xs, 12px);
  font-variant-numeric: tabular-nums;
  text-align: right;
}
#kimi-wallpaper-debug {
  position: fixed;
  top: 12px;
  left: 12px;
  z-index: 2147483000;
  max-width: min(760px, calc(100vw - 32px));
  max-height: min(70vh, 620px);
  margin: 0;
  padding: 10px 12px;
  overflow: auto;
  border: 1px solid var(--color-line, rgba(0, 0, 0, 0.2));
  border-radius: 10px;
  background: color-mix(in srgb, var(--color-bg, #fff) 94%, transparent);
  color: var(--color-text, #222);
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.3);
  font: 11px/1.55 ui-monospace, "Cascadia Mono", Consolas, monospace;
  white-space: pre-wrap;
  word-break: break-all;
}
#kimi-wallpaper-debug[hidden] {
  display: none;
}
`;

  let config = { ...DEFAULTS };
  let settings = {};
  let state = { ...DEFAULTS };
  let customUrl = null;
  let customName = '';
  let customAvailable = false;
  let layer = null;
  let photo = null;
  let media = null;
  let veil = null;
  let styleEl = null;
  let settingsStyleEl = null;
  let debugEl = null;
  let fileInput = null;
  let settingsDialog = null;
  let settingsList = null;
  let settingsBody = null;
  let settingsTab = null;
  let settingsPanel = null;
  let settingsControls = null;
  let settingsActive = false;
  let statusTimer = 0;
  let refreshTimer = 0;
  let settingsScheduled = false;
  let settingsPanelFrame = 0;
  let surfaceObserver = null;
  let settingsObserver = null;
  let settingsListObserver = null;
  let enforceTimer = 0;
  let listFadeFrame = 0;
  let bandRecords = [];
  let bandPages = [];
  let statsUi = null;
  let statsShell = null;
  let statsMountFrame = 0;
  let statsLoadPromise = null;
  let statsResizeObserver = null;
  let statsChartFrame = 0;
  let statsQuotaClock = 0;
  let statsToggleAnim = null;
  let statsToggleToken = 0;
  let statsRangeAnim = null;
  let statsHeatTipEl = null;
  let statsHeatCardEl = null;
  let statsHeatSweep = null;
  let statsHeatRevealFrame = 0;
  let statsWasUnmounted = true;
  let statsLastComposer = null;
  let statsHeatHoveredCell = null;
  let statsHeatHoveredBox = null;
  let statsDayPopEl = null;
  let statsDayPopCell = null;
  let destroyed = false;
  const heatThemeCache = new Map();

  function heatHexToRgb(hex) {
    const clean = String(hex || '').replace('#', '');
    const n = parseInt(clean, 16);
    if (!Number.isFinite(n)) return [128, 128, 128];
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function heatSrgbToLin(c) {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  }

  function heatLinToSrgb(v) {
    const clamped = Math.max(0, Math.min(1, v));
    const s = clamped <= 0.0031308 ? 12.92 * clamped : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
    return Math.round(Math.max(0, Math.min(255, s * 255)));
  }

  function heatRgbToOklab(rgb) {
    const r = heatSrgbToLin(rgb[0]);
    const g = heatSrgbToLin(rgb[1]);
    const b = heatSrgbToLin(rgb[2]);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [
      0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
      1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
      0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
    ];
  }

  function heatOklabToRgb(lab) {
    const l_ = lab[0] + 0.3963377774 * lab[1] + 0.2158037573 * lab[2];
    const m_ = lab[0] - 0.1055613458 * lab[1] - 0.0638541728 * lab[2];
    const s_ = lab[0] - 0.0894841775 * lab[1] - 1.291485548 * lab[2];
    const l = l_ * l_ * l_;
    const m = m_ * m_ * m_;
    const s = s_ * s_ * s_;
    return [
      heatLinToSrgb(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
      heatLinToSrgb(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
      heatLinToSrgb(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
    ];
  }

  function heatThemeKey(id) {
    return Object.prototype.hasOwnProperty.call(HEATMAP_THEMES, id) ? id : HEATMAP_DEFAULT_THEME;
  }

  function getHeatThemeData(id) {
    const key = heatThemeKey(id);
    if (heatThemeCache.has(key)) return heatThemeCache.get(key);
    const meta = HEATMAP_THEMES[key];
    const rgbs = meta.stops.map(heatHexToRgb);
    const labs = rgbs.map(heatRgbToOklab);
    const sample = (u) => {
      const clamped = Math.max(0, Math.min(1, u));
      const scaled = clamped * (labs.length - 1);
      const idx = Math.min(labs.length - 2, Math.floor(scaled));
      const frac = scaled - idx;
      const a = labs[idx];
      const b = labs[idx + 1];
      return heatOklabToRgb([
        a[0] + (b[0] - a[0]) * frac,
        a[1] + (b[1] - a[1]) * frac,
        a[2] + (b[2] - a[2]) * frac,
      ]);
    };
    const linearCss = (angle = '90deg', start = 0) => {
      const parts = [];
      const steps = 6;
      for (let i = 0; i <= steps; i += 1) {
        const pct = Math.round((i / steps) * 100);
        const rgb = sample(start + (1 - start) * (i / steps));
        parts.push(`rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]}) ${pct}%`);
      }
      return `linear-gradient(${angle}, ${parts.join(', ')})`;
    };
    const midRgb = rgbs[2];
    const peakRgb = rgbs[3];
    const data = {
      id: key,
      label: meta.label,
      en: meta.en,
      film: meta.film,
      stops: meta.stops,
      rgbs,
      labs,
      sample,
      gradient90: linearCss('90deg', 0.04),
      gradient135: linearCss('135deg', 0.02),
      barGradient: linearCss('0deg', 0.28),
      barGlow: `rgba(${midRgb[0]}, ${midRgb[1]}, ${midRgb[2]}, 0.24)`,
      peakCss: meta.stops[3],
      peakGlow: `rgba(${peakRgb[0]}, ${peakRgb[1]}, ${peakRgb[2]}, 0.42)`,
    };
    heatThemeCache.set(key, data);
    return data;
  }

  function heatCellVisual(ratio, themeId) {
    const theme = getHeatThemeData(themeId);
    if (!(ratio > 0)) {
      return { active: false, peak: false, rgb: null, bg: '', glow: '' };
    }
    const clamped = Math.max(0, Math.min(1, ratio));
    const u = 0.2 + 0.8 * Math.pow(clamped, 0.58);
    const rgb = theme.sample(u);
    const peak = clamped >= 0.78;
    const glowAlpha = peak ? 0.48 : 0.34;
    return {
      active: true,
      peak,
      rgb,
      bg: `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`,
      glow: `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${glowAlpha})`,
    };
  }

  function applyHeatThemeVars(node, themeId) {
    if (!node) return;
    const theme = getHeatThemeData(themeId);
    node.style.setProperty('--kw-heat-legend-bg', theme.gradient90);
    node.style.setProperty('--kw-heat-bar-bg', theme.barGradient);
    node.style.setProperty('--kw-heat-bar-glow', theme.barGlow);
    node.style.setProperty('--kw-heat-peak-color', theme.peakCss);
  }

  function statsIsLightSurface(el) {
    try {
      const target = el || (statsUi && statsUi.els && statsUi.els.card) || document.body;
      const color = getComputedStyle(target).color || '';
      const match = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(color);
      if (!match) return false;
      const lum = 0.299 * Number(match[1]) + 0.587 * Number(match[2]) + 0.114 * Number(match[3]);
      return lum < 128;
    } catch {
      return false;
    }
  }

  function scopeName(selector, fallback) {
    const node = document.querySelector(selector);
    if (node) {
      for (const attr of node.attributes) {
        if (attr.name.startsWith('data-v-')) return attr.name;
      }
    }
    return fallback;
  }

  function resolveScopes() {
    return {
      shell: scopeName('.settings-tab-list', SCOPE_FALLBACK.shell),
      row: scopeName('.settings-group', SCOPE_FALLBACK.row),
      seg: scopeName('.ui-seg', SCOPE_FALLBACK.seg),
      toggle: scopeName('.ui-switch', SCOPE_FALLBACK.toggle),
      button: scopeName('.ui-button', SCOPE_FALLBACK.button),
    };
  }

  function scopedEl(tag, className, scope) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (scope) node.setAttribute(scope, '');
    return node;
  }

  function wallpaperIcon() {
    const source = document.querySelector('.settings-tab-list .tab:not(#kimi-wallpaper-tab) svg');
    const svg = source
      ? source.cloneNode(false)
      : document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    if (!svg.getAttribute('width')) svg.setAttribute('width', '16');
    if (!svg.getAttribute('height')) svg.setAttribute('height', '16');
    svg.innerHTML =
      '<rect x="3" y="4" width="18" height="16" rx="2.5"></rect>' +
      '<circle cx="8.5" cy="9.5" r="1.5"></circle>' +
      '<path d="m21 15-5-5L5 21"></path>';
    return svg;
  }

  function buildSettingsTab() {
    const scope = resolveScopes().shell;
    const tab = scopedEl('button', 'tab', scope);
    tab.type = 'button';
    tab.id = SETTINGS_TAB_ID;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-selected', 'false');
    tab.appendChild(wallpaperIcon());
    const label = document.createElement('span');
    label.textContent = '壁纸';
    tab.appendChild(label);
    return tab;
  }

  function settingsRow(scopes, labelText, hintText) {
    const row = scopedEl('div', 'row', scopes.row);
    const label = scopedEl('span', 'rlabel', scopes.row);
    label.appendChild(document.createTextNode(labelText));
    if (hintText !== undefined) {
      const hint = scopedEl('span', 'hint', scopes.row);
      hint.textContent = hintText;
      label.appendChild(hint);
    }
    row.appendChild(label);
    return row;
  }

  function settingsSeg(scopes, options, onPick) {
    const seg = scopedEl('div', 'ui-seg ui-seg--md', scopes.seg);
    seg.setAttribute('role', 'tablist');
    const items = [];
    for (const option of options) {
      const item = scopedEl('button', 'ui-seg__item', scopes.seg);
      item.type = 'button';
      item.dataset.value = option.value;
      item.setAttribute('role', 'tab');
      item.setAttribute('aria-selected', 'false');
      item.textContent = option.label;
      item.addEventListener('click', () => onPick(option.value));
      seg.appendChild(item);
      items.push(item);
    }
    return { seg, items };
  }

  function settingsSwitch(scopes, onToggle) {
    const button = scopedEl('button', 'ui-switch', scopes.toggle);
    button.type = 'button';
    button.setAttribute('role', 'switch');
    button.setAttribute('aria-checked', 'false');
    const thumb = scopedEl('span', 'ui-switch__thumb', scopes.toggle);
    thumb.setAttribute('aria-hidden', 'true');
    button.appendChild(thumb);
    button.addEventListener('click', onToggle);
    return button;
  }

  function settingsButton(scopes, labelText, onClick, variant = 'secondary') {
    const button = scopedEl('button', `ui-button ui-button--${variant} ui-button--sm`, scopes.button);
    button.type = 'button';
    const content = scopedEl('span', 'ui-button__content', scopes.button);
    content.textContent = labelText;
    button.appendChild(content);
    button.addEventListener('click', onClick);
    return button;
  }

  function settingsSlider(scopes, labelText, hintText, onInput) {
    const row = settingsRow(scopes, labelText, hintText);
    const wrap = document.createElement('div');
    wrap.className = 'kws-range';
    const input = document.createElement('input');
    input.type = 'range';
    input.min = '0';
    input.step = '1';
    input.setAttribute('aria-label', labelText);
    const value = document.createElement('span');
    value.className = 'kws-val';
    wrap.appendChild(input);
    wrap.appendChild(value);
    row.appendChild(wrap);
    input.addEventListener('input', () => onInput(Number(input.value)));
    return { row, input, value };
  }

  function buildHeatThemePresets(scopes) {
    const row = settingsRow(
      scopes,
      '热力图渐变',
      '10 组电影胶片渐变与经典配色，切换后立即同步到统计热力图与每日柱图'
    );
    row.classList.add('kws-block');
    const grid = document.createElement('div');
    grid.className = 'kws-heat-presets';
    const buttons = {};
    const meta = document.createElement('div');
    meta.className = 'kws-heat-meta';
    const dotsWrap = document.createElement('span');
    dotsWrap.className = 'kws-heat-meta-dots';
    const hexText = document.createElement('span');
    hexText.className = 'kws-heat-meta-hex';
    meta.append(dotsWrap, hexText);
    const showMeta = (id) => {
      const t = getHeatThemeData(id);
      dotsWrap.replaceChildren();
      for (const stop of t.stops) {
        const dot = document.createElement('span');
        dot.className = 'kws-heat-meta-dot';
        dot.style.background = stop;
        dotsWrap.appendChild(dot);
      }
      const nameNode = document.createElement('span');
      nameNode.textContent = `${t.label} · ${t.en}`;
      dotsWrap.appendChild(nameNode);
      hexText.textContent = t.stops.join(' · ');
    };
    for (const key of HEATMAP_THEME_KEYS) {
      const theme = getHeatThemeData(key);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'kws-heat-preset';
      button.dataset.heatTheme = key;
      button.setAttribute('aria-label', `${theme.label}（${theme.en}）`);
      button.title = `${theme.label} · ${theme.en} (${theme.stops.join(' → ')})`;
      button.style.backgroundImage = theme.gradient135;
      const label = document.createElement('span');
      label.textContent = theme.label;
      button.appendChild(label);
      button.addEventListener('pointerenter', () => showMeta(key));
      button.addEventListener('focus', () => showMeta(key));
      button.addEventListener('click', () => {
        selectStatsHeatTheme(key, { animate: true });
      });
      grid.appendChild(button);
      buttons[key] = button;
    }
    grid.addEventListener('pointerleave', () => showMeta(state.heatmapTheme));
    row.append(grid, meta);
    showMeta(state.heatmapTheme);
    return { row, buttons, showMeta };
  }

  function buildPresets(scopes) {
    const row = settingsRow(scopes, '内置渐变', '点击缩略图立即切换');
    row.classList.add('kws-block');
    const grid = document.createElement('div');
    grid.className = 'kws-presets';
    const buttons = {};
    for (const [key, preset] of Object.entries(PRESETS)) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'kws-preset';
      button.dataset.preset = key;
      button.setAttribute('aria-label', preset.label);
      if (preset.css !== 'none') button.style.backgroundImage = preset.css;
      const label = document.createElement('span');
      label.textContent = preset.label;
      button.appendChild(label);
      button.addEventListener('click', () => {
        state.source = 'preset';
        state.preset = key;
        state.enabled = key !== 'none';
        commit();
      });
      grid.appendChild(button);
      buttons[key] = button;
    }
    row.appendChild(grid);
    return { row, buttons };
  }

  function buildSettingsPanel() {
    const scopes = resolveScopes();
    const panel = scopedEl('section', 'panel', scopes.shell);
    panel.id = SETTINGS_PANEL_ID;
    panel.setAttribute('aria-label', '壁纸');

    const wallSec = scopedEl('section', 'sec', scopes.shell);
    const wallTitle = scopedEl('h3', 'sec-title', scopes.shell);
    wallTitle.textContent = '壁纸';
    wallSec.appendChild(wallTitle);
    const wallGroup = scopedEl('div', 'settings-group', scopes.row);
    wallSec.appendChild(wallGroup);

    const enableRow = settingsRow(scopes, '启用壁纸', '关闭后恢复 Kimi Code 原背景');
    const enableSwitch = settingsSwitch(scopes, () => {
      state.enabled = !state.enabled;
      if (state.enabled && resolveSource().type === 'none') state.preset = 'aurora';
      commit();
    });
    enableRow.appendChild(enableSwitch);
    wallGroup.appendChild(enableRow);

    const presets = buildPresets(scopes);
    wallGroup.appendChild(presets.row);

    const imageRow = settingsRow(scopes, '图片来源', '');
    imageRow.classList.add('kws-block');
    const imageHint = imageRow.querySelector('.hint');
    const actions = document.createElement('div');
    actions.className = 'kws-actions';
    const pickButton = settingsButton(
      scopes,
      '选择本地图片…',
      () => {
        if (fileInput) fileInput.click();
      },
      'primary'
    );
    const customButton = settingsButton(scopes, '本地图片', () => {
      state.source = 'custom';
      state.enabled = true;
      commit();
    });
    const pluginButton = settingsButton(scopes, '用插件图片', () => {
      state.source = 'auto';
      state.enabled = true;
      commit();
    });
    const status = document.createElement('span');
    status.className = 'kws-status';
    actions.append(pickButton, customButton, pluginButton);
    imageRow.append(actions, status);
    wallGroup.appendChild(imageRow);

    const fit = settingsSeg(
      scopes,
      [
        { value: 'cover', label: '铺满' },
        { value: 'contain', label: '完整' },
        { value: 'tile', label: '平铺' },
      ],
      (value) => {
        state.fit = value;
        commit();
      }
    );
    const fitRow = settingsRow(scopes, '铺放方式', '图片如何填满页面');
    fitRow.appendChild(fit.seg);
    wallGroup.appendChild(fitRow);

    const position = settingsSeg(
      scopes,
      [
        { value: 'center', label: '居中' },
        { value: 'left', label: '左' },
        { value: 'right', label: '右' },
        { value: 'top', label: '上' },
        { value: 'bottom', label: '下' },
      ],
      (value) => {
        state.position = value;
        commit();
      }
    );
    const positionRow = settingsRow(scopes, '对齐', '图片被裁切时调整主体位置');
    positionRow.appendChild(position.seg);
    wallGroup.appendChild(positionRow);

    const lookSec = scopedEl('section', 'sec', scopes.shell);
    const lookTitle = scopedEl('h3', 'sec-title', scopes.shell);
    lookTitle.textContent = '外观';
    lookSec.appendChild(lookTitle);
    const lookGroup = scopedEl('div', 'settings-group', scopes.row);
    lookSec.appendChild(lookGroup);

    const opacity = settingsSlider(scopes, '壁纸透明度', '整张壁纸的通透程度', (value) => {
      state.opacity = value / 100;
      commit();
    });
    const blur = settingsSlider(scopes, '模糊', '让背景更柔和，文字更清楚', (value) => {
      state.blur = value;
      commit();
    });
    const dim = settingsSlider(scopes, '主题遮罩', '遮罩越强，文字越清楚', (value) => {
      state.dim = value / 100;
      commit();
    });
    const glass = settingsSlider(scopes, '面板透明度', '侧栏、卡片和面板越透，壁纸越明显', (value) => {
      state.glass = value / 100;
      commit();
    });
    opacity.input.max = '100';
    blur.input.max = '32';
    dim.input.max = '90';
    glass.input.max = '95';
    lookGroup.append(opacity.row, blur.row, dim.row, glass.row);

    const tipsRow = settingsRow(scopes, '悬浮提示跟随主题', '鼠标悬停气泡改用和面板一致的半透明背景');
    const tipsSwitch = settingsSwitch(scopes, () => {
      state.tips = !state.tips;
      commit();
    });
    tipsRow.appendChild(tipsSwitch);
    lookGroup.appendChild(tipsRow);

    const statsSec = scopedEl('section', 'sec', scopes.shell);
    const statsTitle = scopedEl('h3', 'sec-title', scopes.shell);
    statsTitle.textContent = '统计页面';
    statsSec.appendChild(statsTitle);
    const statsGroup = scopedEl('div', 'settings-group', scopes.row);
    statsSec.appendChild(statsGroup);
    const statsRow = settingsRow(
      scopes,
      '主界面统计页面',
      '在新会话主界面显示本机会话统计、模型用量和 Kimi 会员配额，并将 Logo 与输入框下移'
    );
    const statsSwitch = settingsSwitch(scopes, () => {
      state.stats = !state.stats;
      commit();
    });
    statsSwitch.setAttribute('aria-label', '主界面统计页面');
    statsRow.appendChild(statsSwitch);
    statsGroup.appendChild(statsRow);

    const heatThemes = buildHeatThemePresets(scopes);
    statsGroup.appendChild(heatThemes.row);

    const resetSec = scopedEl('section', 'sec', scopes.shell);
    const resetTitle = scopedEl('h3', 'sec-title', scopes.shell);
    resetTitle.textContent = '其他';
    resetSec.appendChild(resetTitle);
    const resetGroup = scopedEl('div', 'settings-group', scopes.row);
    resetSec.appendChild(resetGroup);
    const resetRow = settingsRow(scopes, '恢复默认', '清除页内设置和本地图片，回到 CLI 配置');
    resetRow.appendChild(settingsButton(scopes, '恢复默认', resetAll));
    resetGroup.appendChild(resetRow);

    // Kimi Code 1.6.0 maps Ctrl+R to the embedded browser when one is open, so
    // a reload button is the only reliable way to pick up a freshly installed
    // in-page script without restarting the whole app.
    const reloadRow = settingsRow(scopes, '重新加载界面', '让刚写入的壁纸脚本和样式立即生效');
    reloadRow.appendChild(settingsButton(scopes, '重新加载', () => window.location.reload()));
    resetGroup.appendChild(reloadRow);

    fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = 'image/*';
    fileInput.style.display = 'none';
    fileInput.addEventListener('change', () => {
      const file = fileInput.files && fileInput.files[0];
      fileInput.value = '';
      if (file) chooseFile(file);
    });

    panel.append(wallSec, lookSec, statsSec, resetSec, fileInput);

    settingsControls = {
      enableSwitch,
      presets: presets.buttons,
      heatThemes: heatThemes.buttons,
      showHeatMeta: heatThemes.showMeta,
      image: { hint: imageHint, status, customButton, pluginButton },
      fit,
      position,
      sliders: { opacity, blur, dim, glass },
      tipsSwitch,
      statsSwitch,
    };
    return panel;
  }

  function setSlider(slider, value, text) {
    if (!slider) return;
    const next = String(value);
    if (slider.input.value !== next) slider.input.value = next;
    slider.value.textContent = text;
  }

  function updateSettingsUi() {
    const controls = settingsControls;
    if (!controls) return;
    controls.enableSwitch.classList.toggle('is-on', state.enabled);
    controls.enableSwitch.setAttribute('aria-checked', String(state.enabled));
    const presetActive =
      (state.source === 'preset' || (state.source === 'auto' && !state.file)) && state.preset;
    for (const [key, button] of Object.entries(controls.presets)) {
      const on = key === presetActive;
      button.classList.toggle('is-on', on);
      button.setAttribute('aria-pressed', String(on));
    }
    for (const item of controls.fit.items) {
      const on = item.dataset.value === state.fit;
      item.classList.toggle('is-on', on);
      item.setAttribute('aria-selected', String(on));
    }
    for (const item of controls.position.items) {
      const on = item.dataset.value === state.position;
      item.classList.toggle('is-on', on);
      item.setAttribute('aria-selected', String(on));
    }
    setSlider(controls.sliders.opacity, Math.round(state.opacity * 100), `${Math.round(state.opacity * 100)}%`);
    setSlider(controls.sliders.blur, Math.round(state.blur), `${Math.round(state.blur)}px`);
    setSlider(controls.sliders.dim, Math.round(state.dim * 100), `${Math.round(state.dim * 100)}%`);
    setSlider(controls.sliders.glass, Math.round(state.glass * 100), `${Math.round(state.glass * 100)}%`);
    controls.tipsSwitch.classList.toggle('is-on', state.tips);
    controls.tipsSwitch.setAttribute('aria-checked', String(state.tips));
    if (controls.statsSwitch) {
      controls.statsSwitch.classList.toggle('is-on', state.stats !== false);
      controls.statsSwitch.setAttribute('aria-checked', String(state.stats !== false));
    }
    if (controls.heatThemes) {
      const activeHeat = heatThemeKey(state.heatmapTheme);
      for (const [key, button] of Object.entries(controls.heatThemes)) {
        const on = key === activeHeat;
        button.classList.toggle('is-on', on);
        button.setAttribute('aria-pressed', String(on));
      }
      if (typeof controls.showHeatMeta === 'function') controls.showHeatMeta(activeHeat);
    }
    controls.image.hint.textContent = currentLabel();
    controls.image.customButton.style.display = customAvailable ? '' : 'none';
    controls.image.pluginButton.style.display = state.file ? '' : 'none';
  }

  function commit() {
    apply();
    saveSettings();
    updateSettingsUi();
  }

  function flash(message) {
    const status = settingsControls && settingsControls.image.status;
    if (!status) return;
    status.textContent = message;
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => {
      if (status.textContent === message) status.textContent = '';
    }, 2400);
  }

  function injectSettingsStyle() {
    if (document.getElementById(SETTINGS_STYLE_ID)) return;
    settingsStyleEl = document.createElement('style');
    settingsStyleEl.id = SETTINGS_STYLE_ID;
    settingsStyleEl.textContent = SETTINGS_CSS;
    (document.head || document.documentElement).appendChild(settingsStyleEl);
  }

  function onTabListClick(event) {
    const tab = event.target && event.target.closest ? event.target.closest('.tab') : null;
    if (!tab || !settingsDialog) return;
    const wasActive = settingsActive;
    if (tab.id === SETTINGS_TAB_ID) {
      event.preventDefault();
      event.stopPropagation();
      settingsActive = true;
      ensureSettingsPanel();
    } else {
      settingsActive = false;
      tab.classList.add('on');
      tab.setAttribute('aria-selected', 'true');
    }
    syncSettingsActive();
    if (settingsActive && !wasActive && settingsBody) settingsBody.scrollTop = 0;
  }

  function syncSettingsActive() {
    if (!settingsDialog || !settingsTab || !settingsPanel || !settingsBody) return;
    settingsTab.classList.toggle('on', settingsActive);
    settingsTab.setAttribute('aria-selected', String(settingsActive));
    settingsPanel.classList.toggle('kws-on', settingsActive);
    if (settingsActive) {
      for (const tab of settingsDialog.querySelectorAll('.settings-tab-list .tab')) {
        if (tab === settingsTab) continue;
        tab.classList.remove('on');
        tab.setAttribute('aria-selected', 'false');
      }
    }
  }

  function cancelSettingsPanel() {
    if (!settingsPanelFrame) return;
    if (typeof window.cancelAnimationFrame === 'function') {
      window.cancelAnimationFrame(settingsPanelFrame);
    } else {
      clearTimeout(settingsPanelFrame);
    }
    settingsPanelFrame = 0;
  }

  function resetSettingsUi() {
    clearTimeout(statusTimer);
    statusTimer = 0;
    cancelSettingsPanel();
    if (settingsListObserver) settingsListObserver.disconnect();
    settingsListObserver = null;
    settingsDialog = null;
    settingsList = null;
    settingsBody = null;
    settingsTab = null;
    settingsPanel = null;
    settingsControls = null;
    settingsActive = false;
    fileInput = null;
  }

  function settingsNeedsService(dialog = document.querySelector('.settings-dialog')) {
    if (!dialog) return Boolean(settingsDialog);
    return (
      dialog !== settingsDialog ||
      !settingsList ||
      !settingsList.isConnected ||
      settingsList.querySelectorAll(`#${SETTINGS_TAB_ID}`).length !== 1 ||
      !settingsTab ||
      !settingsList.contains(settingsTab) ||
      !settingsBody ||
      !settingsBody.isConnected ||
      !settingsPanel ||
      !settingsBody.contains(settingsPanel)
    );
  }

  function touchesSettingsSurface(node) {
    if (!node || (node.nodeType !== 1 && node.nodeType !== 11)) return false;
    if (typeof node.matches === 'function' && node.matches(SETTINGS_SURFACE_SELECTOR)) return true;
    return typeof node.querySelector === 'function' && Boolean(node.querySelector(SETTINGS_SURFACE_SELECTOR));
  }

  function settingsRelevant(records) {
    const dialog = document.querySelector('.settings-dialog');
    if (dialog) return settingsNeedsService(dialog);
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (touchesSettingsSurface(node)) return true;
      }
      for (const node of record.removedNodes) {
        if (touchesSettingsSurface(node)) return true;
      }
    }
    return false;
  }

  function watchSettingsList(list) {
    if (settingsListObserver) settingsListObserver.disconnect();
    settingsListObserver = new MutationObserver(() => {
      if (destroyed || settingsList !== list || !list.isConnected) return;
      const tabs = list.querySelectorAll(`#${SETTINGS_TAB_ID}`);
      if (tabs.length === 1 && tabs[0] === settingsTab) return;
      scheduleSettings();
    });
    settingsListObserver.observe(list, { childList: true });
  }

  function ensureSettingsPanel() {
    cancelSettingsPanel();
    if (destroyed) return;
    const dialog = settingsDialog;
    const body = settingsBody;
    if (!dialog || !dialog.isConnected || !body || !body.isConnected) return;
    if (settingsPanel && body.contains(settingsPanel)) {
      syncSettingsActive();
      return;
    }
    if (settingsPanel && settingsPanel.isConnected) settingsPanel.remove();
    settingsPanel = null;
    settingsControls = null;
    body.querySelectorAll(`#${SETTINGS_PANEL_ID}`).forEach((node) => node.remove());
    settingsPanel = buildSettingsPanel();
    body.appendChild(settingsPanel);
    updateSettingsUi();
    if (settingsActive) body.scrollTop = 0;
    syncSettingsActive();
  }

  function scheduleSettingsPanel() {
    if (settingsPanelFrame) return;
    const run = () => {
      settingsPanelFrame = 0;
      ensureSettingsPanel();
    };
    if (typeof window.requestAnimationFrame === 'function') {
      settingsPanelFrame = window.requestAnimationFrame(run);
    } else {
      settingsPanelFrame = window.setTimeout(run, 0);
    }
  }

  function serviceSettings() {
    if (destroyed) return;
    const dialog = document.querySelector('.settings-dialog');
    if (!dialog) {
      if (settingsDialog) resetSettingsUi();
      return;
    }
    const list = dialog.querySelector('.settings-tab-list');
    const body = dialog.querySelector(SETTINGS_BODY_SELECTOR);
    if (!list) return;
    if (dialog !== settingsDialog) {
      resetSettingsUi();
      dialog.querySelectorAll(`#${SETTINGS_TAB_ID}`).forEach((node) => node.remove());
      dialog.querySelectorAll(`#${SETTINGS_PANEL_ID}`).forEach((node) => node.remove());
      settingsDialog = dialog;
      injectSettingsStyle();
    }
    if (settingsList !== list) {
      if (settingsList) settingsList.removeEventListener('click', onTabListClick, true);
      settingsList = list;
      list.addEventListener('click', onTabListClick, true);
      watchSettingsList(list);
    }
    if (body && settingsBody !== body) {
      settingsBody = body;
      if (settingsPanel && !body.contains(settingsPanel)) {
        if (settingsPanel.isConnected) settingsPanel.remove();
        settingsPanel = null;
        settingsControls = null;
      }
    }
    if (!settingsTab || !list.contains(settingsTab)) {
      list.querySelectorAll(`#${SETTINGS_TAB_ID}`).forEach((node) => node.remove());
      if (settingsTab && settingsTab.isConnected) settingsTab.remove();
      settingsTab = buildSettingsTab();
      list.appendChild(settingsTab);
    } else {
      for (const node of list.querySelectorAll(`#${SETTINGS_TAB_ID}`)) {
        if (node !== settingsTab) node.remove();
      }
    }
    // The tab is already in the DOM; defer the heavier panel to the next frame
    // so mounting the tab stays on the fast path.
    if (settingsBody && settingsBody.isConnected && (!settingsPanel || !settingsBody.contains(settingsPanel))) {
      scheduleSettingsPanel();
    }
    syncSettingsActive();
    scheduleListFades();
  }

  function scheduleSettings() {
    if (destroyed || settingsScheduled) return;
    settingsScheduled = true;
    queueMicrotask(() => {
      settingsScheduled = false;
      if (destroyed) return;
      if (settingsNeedsService()) serviceSettings();
    });
  }

  function num(value, fallback) {
    const n = Number(value);
    return Number.isFinite(n) ? n : fallback;
  }

  function clamp(n, min, max) {
    return Math.min(max, Math.max(min, n));
  }

  function round(n, digits = 2) {
    const p = 10 ** digits;
    return Math.round(n * p) / p;
  }

  function normalize(input) {
    const s = { ...DEFAULTS, ...(input && typeof input === 'object' ? input : {}) };
    return {
      enabled: s.enabled !== false,
      source: SOURCES.includes(s.source) ? s.source : 'auto',
      preset: Object.prototype.hasOwnProperty.call(PRESETS, s.preset) ? s.preset : 'aurora',
      file: typeof s.file === 'string' && s.file.trim() !== '' ? s.file.trim() : null,
      fit: FITS.includes(s.fit) ? s.fit : 'cover',
      position: POSITIONS.includes(s.position) ? s.position : 'center',
      opacity: round(clamp(num(s.opacity, DEFAULTS.opacity), 0, 1)),
      blur: round(clamp(num(s.blur, DEFAULTS.blur), 0, 32)),
      dim: round(clamp(num(s.dim, DEFAULTS.dim), 0, 0.9)),
      glass: round(clamp(num(s.glass, DEFAULTS.glass), 0, 0.95)),
      tips: s.tips !== false,
      stats: s.stats !== false,
      heatmapTheme: heatThemeKey(s.heatmapTheme),
      customName: typeof s.customName === 'string' ? s.customName : '',
    };
  }

  async function loadConfig() {
    try {
      const response = await fetch(CONFIG_URL, { cache: 'no-store' });
      if (!response.ok) return {};
      return await response.json();
    } catch {
      return {};
    }
  }

  function readSettings() {
    try {
      const raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
      const out = {};
      for (const key of SETTING_KEYS) {
        if (Object.prototype.hasOwnProperty.call(raw, key)) out[key] = raw[key];
      }
      return out;
    } catch {
      return {};
    }
  }

  function saveSettings() {
    try {
      const out = {};
      for (const key of SETTING_KEYS) out[key] = state[key];
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(out));
      settings = out;
    } catch {
      // localStorage may be unavailable; the session still works.
    }
  }

  function resolveSource() {
    if (!state.enabled || state.source === 'none') return { type: 'none' };
    if (state.source === 'custom') {
      if (customUrl) return { type: 'image', url: customUrl };
      if (state.file) return { type: 'image', url: new URL(state.file, ASSET_BASE).href };
      if (state.preset !== 'none') return { type: 'preset', preset: state.preset };
      return { type: 'none' };
    }
    if (state.source === 'preset') {
      return state.preset === 'none' ? { type: 'none' } : { type: 'preset', preset: state.preset };
    }
    if (state.file) return { type: 'image', url: new URL(state.file, ASSET_BASE).href };
    if (state.preset === 'none') return { type: 'none' };
    return { type: 'preset', preset: state.preset };
  }

  function injectStyle() {
    const existing = document.getElementById(STYLE_ID);
    if (existing) existing.remove();
    styleEl = document.createElement('style');
    styleEl.id = STYLE_ID;
    styleEl.textContent = PAGE_CSS;
    (document.head || document.documentElement).appendChild(styleEl);
  }

  function createLayer() {
    const existing = document.getElementById(ROOT_ID);
    if (existing) existing.remove();
    layer = document.createElement('div');
    layer.id = ROOT_ID;
    layer.setAttribute('aria-hidden', 'true');
    photo = document.createElement('div');
    photo.className = 'kw-photo';
    media = document.createElement('div');
    media.className = 'kw-media';
    veil = document.createElement('div');
    veil.className = 'kw-veil';
    layer.appendChild(photo);
    layer.appendChild(media);
    layer.appendChild(veil);
    document.body.insertBefore(layer, document.body.firstChild);
  }

  function createDebug() {
    const existing = document.getElementById(DEBUG_ID);
    if (existing) existing.remove();
    debugEl = document.createElement('pre');
    debugEl.id = DEBUG_ID;
    debugEl.hidden = true;
    document.body.appendChild(debugEl);
  }

  function bindShortcuts() {
    document.addEventListener('keydown', (event) => {
      if (event.ctrlKey && event.shiftKey && (event.key === 'W' || event.key === 'w')) {
        event.preventDefault();
        toggleDebug();
      }
    });
  }

  function describeElement(node) {
    if (!node) return 'null';
    const cls = typeof node.className === 'string' ? node.className.trim() : '';
    const id = node.id ? `#${node.id}` : '';
    const classes = cls ? `.${cls.split(/\s+/).join('.')}` : '';
    const cs = getComputedStyle(node);
    const bg = cs.backgroundColor;
    const img = cs.backgroundImage === 'none' ? 'none' : cs.backgroundImage.slice(0, 90);
    return `<${node.tagName.toLowerCase()}${id}${classes}> bg=${bg} img=${img} backdrop=${cs.backdropFilter} filter=${cs.filter} opacity=${cs.opacity} z=${cs.zIndex} pos=${cs.position}`;
  }

  function debugText() {
    const lines = [];
    lines.push(`Kimi Wallpaper debug (${WALLPAPER_BUILD}) · Ctrl+Shift+W 关闭`);
    lines.push(
      `state: source=${state.source} preset=${state.preset} file=${state.file || '-'} fit=${state.fit} position=${state.position} opacity=${state.opacity} blur=${state.blur} dim=${state.dim} glass=${state.glass} tips=${state.tips} heatmapTheme=${state.heatmapTheme}`
    );
    const layer = document.getElementById(ROOT_ID);
    if (layer) {
      const photo = layer.querySelector('.kw-photo');
      const media = layer.querySelector('.kw-media');
      const veil = layer.querySelector('.kw-veil');
      const pc = photo ? getComputedStyle(photo) : null;
      const mc = media ? getComputedStyle(media) : null;
      const vc = veil ? getComputedStyle(veil) : null;
      lines.push(
        `layer: hidden=${layer.hidden} photo bg=${pc ? pc.backgroundImage.slice(0, 120) : '-'} size=${pc ? pc.backgroundSize : '-'} pos=${pc ? pc.backgroundPosition : '-'} opacity=${pc ? pc.opacity : '-'} backdrop=${mc ? mc.backdropFilter : '-'} veil=${vc ? `${vc.backgroundColor}/${vc.opacity}` : '-'}`
      );
    } else {
      lines.push('layer: missing');
    }
    const points = [
      ['center', innerWidth * 0.5, innerHeight * 0.5],
      ['main-left', innerWidth * 0.42, innerHeight * 0.5],
      ['main-right', innerWidth * 0.72, innerHeight * 0.5],
      ['topbar', innerWidth * 0.5, 20],
      ['sidebar-top', innerWidth * 0.1, 100],
      ['sidebar-tabs', innerWidth * 0.1, 170],
      ['sidebar-footer', innerWidth * 0.1, innerHeight - 40],
      ['panel-menu', innerWidth * 0.86, 170],
      ['bottom', innerWidth * 0.5, innerHeight - 90],
    ];
    for (const [name, x, y] of points) {
      lines.push(`--- ${name} (${Math.round(x)},${Math.round(y)})`);
      let node = document.elementFromPoint(x, y);
      for (let i = 0; node && i < 10; i += 1) {
        lines.push(`${i}: ${describeElement(node)}`);
        node = node.parentElement;
      }
    }
    return lines.join('\n');
  }

  function toggleDebug() {
    if (!debugEl) return;
    if (debugEl.hidden) {
      debugEl.textContent = debugText();
      debugEl.hidden = false;
    } else {
      debugEl.hidden = true;
    }
  }

  function enforceSurfaces() {
    // Safe mode: no inline overrides. The app keeps its own surfaces.
  }

  function updateFade() {
    const dock = document.querySelector('.chat-dock');
    const composer = document.querySelector('.composer-card');
    const panes = document.querySelector('.panes');
    const height = Math.max(
      dock ? dock.getBoundingClientRect().height : 0,
      composer ? composer.getBoundingClientRect().height : 0,
      96
    );
    const total = Math.max(1, panes ? panes.getBoundingClientRect().height : window.innerHeight);
    const fadeLength = Math.round(Math.max(80, Math.min(120, height * 0.8)));
    const maxEnd = Math.max(0, Math.round(total - 16));
    const end = Math.min(Math.round(height + 8), maxEnd);
    const start = Math.min(end + fadeLength, maxEnd);
    const root = document.documentElement.style;
    root.setProperty('--kw-fade-start', `${start}px`);
    root.setProperty('--kw-fade-end', `${end}px`);
  }

  function updateListFade(list) {
    const top = list.scrollTop > 0;
    const bottom = list.scrollTop + list.clientHeight < list.scrollHeight - 1;
    const fade = top && bottom ? 'both' : top ? 'top' : bottom ? 'bottom' : '';
    if (fade) {
      if (list.dataset.kwFade !== fade) list.dataset.kwFade = fade;
    } else if (list.dataset.kwFade) {
      delete list.dataset.kwFade;
    }
  }

  function pinStyle(node, prop, value) {
    if (node.style[prop] !== value) node.style[prop] = value;
  }

  function pixels(value, fallback = 0) {
    const n = parseFloat(value);
    return Number.isFinite(n) ? n : fallback;
  }

  function visibleBand(node) {
    return node && node.getClientRects().length ? node : null;
  }

  function firstVisibleBand(root, selector) {
    for (const node of root.querySelectorAll(selector)) {
      if (node.getClientRects().length) return node;
    }
    return null;
  }

  function demoteBand(band, saved) {
    band.classList.remove(BAND_POP_CLASS);
    band.removeAttribute('popover');
    for (const item of saved) {
      if (item.value) band.style.setProperty(item.prop, item.value, item.priority);
      else band.style.removeProperty(item.prop);
    }
  }

  function releaseBand(record) {
    try {
      if (record.band.matches(':popover-open')) record.band.hidePopover();
    } catch {
      // Already hidden, or detached with the page it came from.
    }
    demoteBand(record.band, record.saved);
  }

  function promoteBand(band) {
    if (bandRecords.some((record) => record.band === band)) return true;
    const computed = getComputedStyle(band);
    const saved = [...BAND_BOX_PROPS, 'left', 'top', 'width'].map((prop) => ({
      prop,
      value: band.style.getPropertyValue(prop),
      priority: band.style.getPropertyPriority(prop),
      pinned: BAND_BOX_PROPS.includes(prop) ? computed.getPropertyValue(prop) : '',
    }));
    for (const item of saved) {
      if (item.pinned) band.style.setProperty(item.prop, item.pinned, 'important');
    }
    band.classList.add(BAND_POP_CLASS);
    band.setAttribute('popover', 'manual');
    try {
      band.showPopover();
    } catch {
      // A hidden ancestor or a re-entrant show: keep the band in flow instead
      // of leaving it under the popover display:none rule.
      demoteBand(band, saved);
      return false;
    }
    bandRecords.push({ band, saved });
    return true;
  }

  function padPage(page, prop, value) {
    let record = bandPages.find((item) => item.page === page);
    if (!record) {
      record = {
        page,
        saved: ['padding-top', 'padding-bottom'].map((name) => ({
          prop: name,
          value: page.style.getPropertyValue(name),
          priority: page.style.getPropertyPriority(name),
        })),
      };
      bandPages.push(record);
    }
    const original = record.saved.find((item) => item.prop === prop);
    if (value === null) {
      if (page.style.getPropertyValue(prop) === '') return;
      if (original.value) page.style.setProperty(prop, original.value, original.priority);
      else page.style.removeProperty(prop);
      return;
    }
    if (page.style.getPropertyValue(prop) !== value) page.style.setProperty(prop, value);
  }

  function clearBandBody(body) {
    if (!body.dataset.kwBandPop) return;
    delete body.dataset.kwBandPop;
    delete body.dataset.kwBand;
    body.style.removeProperty('--kw-band-top');
    body.style.removeProperty('--kw-band-bottom');
  }

  function teardownBandPopovers() {
    for (const record of bandRecords) releaseBand(record);
    bandRecords = [];
    for (const record of bandPages) {
      for (const item of record.saved) {
        if (item.value) record.page.style.setProperty(item.prop, item.value, item.priority);
        else record.page.style.removeProperty(item.prop);
      }
    }
    bandPages = [];
    for (const body of document.querySelectorAll(BAND_SCROLL_SELECTOR)) clearBandBody(body);
  }

  // The bands cannot lose their background to the fade mask, so they move to
  // the top layer (a mask never reaches top layer content) and keep their
  // sticky geometry by being pinned to the scroll container's box.
  function ensureBandPopovers() {
    if (destroyed) return;
    if (!document.documentElement.classList.contains('kimi-wallpaper-on')) {
      teardownBandPopovers();
      return;
    }
    const bodies = document.querySelectorAll(BAND_SCROLL_SELECTOR);
    if (!bodies.length) {
      teardownBandPopovers();
      return;
    }
    // A page switch or a hidden band leaves stale promotions and padding.
    if (bandRecords.some((record) => !visibleBand(record.band))) teardownBandPopovers();
    for (const body of bodies) {
      let top = firstVisibleBand(body, BAND_TOP_SELECTOR);
      let foot = firstVisibleBand(body, BAND_FOOT_SELECTOR);
      const box = body.getBoundingClientRect();
      if ((!top && !foot) || !box.width || !box.height || body.querySelector(':scope > #kimi-wallpaper-settings.kws-on')) {
        clearBandBody(body);
        continue;
      }
      if (top && !promoteBand(top)) top = null;
      if (foot && !promoteBand(foot)) foot = null;
      if (!top && !foot) {
        clearBandBody(body);
        continue;
      }
      const style = getComputedStyle(body);
      const padBottom = pixels(style.paddingBottom);
      const page = (top || foot).parentElement;
      // The scroll container reserves a stable gutter for its scrollbar, so its
      // padding box is wider than the content the page container actually gets.
      const pageBox = page ? page.getBoundingClientRect() : null;
      const usePage = Boolean(pageBox && pageBox.width && pageBox.height);
      const left = usePage
        ? `${Math.round(pageBox.left)}px`
        : `${Math.round(box.left + pixels(style.paddingLeft))}px`;
      const width = usePage
        ? `${Math.round(pageBox.width)}px`
        : `${Math.round(Math.max(0, box.width - pixels(style.paddingLeft) - pixels(style.paddingRight)))}px`;
      const gap = pixels(page ? getComputedStyle(page).rowGap : '', BAND_ROW_GAP);
      let topHeight = 0;
      let footHeight = 0;
      if (top) {
        pinStyle(top, 'left', left);
        pinStyle(top, 'width', width);
        pinStyle(top, 'top', `${Math.round(box.top)}px`);
        topHeight = Math.round(top.getBoundingClientRect().height);
      }
      if (foot) {
        pinStyle(foot, 'left', left);
        pinStyle(foot, 'width', width);
        footHeight = Math.round(foot.getBoundingClientRect().height);
        pinStyle(foot, 'top', `${Math.round(box.bottom - padBottom - footHeight)}px`);
      }
      if (page) {
        padPage(page, 'padding-top', top ? `${Math.round(topHeight + gap)}px` : null);
        padPage(page, 'padding-bottom', foot ? `${Math.round(footHeight + gap)}px` : null);
      }
      body.dataset.kwBandPop = '1';
      const bandTop = `${topHeight}px`;
      const bandBottom = `${Math.round(padBottom + footHeight)}px`;
      if (body.style.getPropertyValue('--kw-band-top') !== bandTop) body.style.setProperty('--kw-band-top', bandTop);
      if (body.style.getPropertyValue('--kw-band-bottom') !== bandBottom) {
        body.style.setProperty('--kw-band-bottom', bandBottom);
      }
    }
  }

  function updateBandFade(body) {
    if (!body.dataset.kwBandPop) return;
    const top = body.scrollTop > 2;
    const bottom = body.scrollTop + body.clientHeight < body.scrollHeight - 2;
    const band = top && bottom ? 'both' : top ? 'top' : bottom ? 'bottom' : '';
    if (band) {
      if (body.dataset.kwBand !== band) body.dataset.kwBand = band;
    } else if (body.dataset.kwBand) {
      delete body.dataset.kwBand;
    }
  }

  function updateListFades() {
    for (const list of document.querySelectorAll(FADE_LIST_SELECTOR)) updateListFade(list);
    for (const body of document.querySelectorAll(BAND_SCROLL_SELECTOR)) updateBandFade(body);
  }

  function scheduleListFades() {
    if (listFadeFrame || destroyed) return;
    listFadeFrame = window.requestAnimationFrame(() => {
      listFadeFrame = 0;
      if (destroyed) return;
      ensureBandPopovers();
      updateListFades();
    });
  }

  function onListScroll(event) {
    const target = event.target;
    if (!target || typeof target.matches !== 'function') return;
    if (target.matches(FADE_LIST_SELECTOR)) {
      updateListFade(target);
    } else if (target.matches(BAND_SCROLL_SELECTOR)) {
      updateBandFade(target);
      scheduleListFades();
    }
  }

  function onBandTransitionEnd(event) {
    const target = event.target;
    if (!target || typeof target.matches !== 'function' || !target.matches('.settings-dialog')) return;
    scheduleListFades();
  }

  function scheduleEnforce() {
    if (enforceTimer) return;
    enforceTimer = setTimeout(() => {
      enforceTimer = 0;
      enforceSurfaces();
      updateFade();
    }, 300);
  }

  function apply() {
    if (!layer) return;
    const source = resolveSource();
    const on = state.enabled && source.type !== 'none';
    document.documentElement.classList.toggle('kimi-wallpaper-on', on);
    document.documentElement.classList.toggle('kw-tips-on', on && state.tips);
    layer.hidden = !on;
    updateSettingsUi();
    syncStatsHeatThemeFromState();
    scheduleStatsMount();
    if (!on) {
      teardownBandPopovers();
      return;
    }

    const root = document.documentElement.style;
    root.setProperty('--kw-opacity', String(state.opacity));
    root.setProperty('--kw-blur', `${state.blur}px`);
    root.setProperty('--kw-dim', String(state.dim));
    const alpha = Math.round((1 - state.glass) * 100);
    root.setProperty(
      '--kw-surface',
      `color-mix(in srgb, var(--color-bg, #121212) ${alpha}%, transparent)`
    );
    root.setProperty(
      '--kw-sidebar-surface',
      `color-mix(in srgb, var(--color-sidebar-bg, var(--color-bg, #121212)) ${alpha}%, transparent)`
    );
    const cardAlpha = Math.max(12, Math.min(64, alpha - 18));
    const headerAlpha = Math.max(18, Math.min(72, alpha - 8));
    // Code blocks and file-change cards get one readable glass layer; code
    // block renderers stay transparent so the wallpaper shows through.
    const glassAlpha = Math.max(48, Math.min(84, cardAlpha + 26));
    const glassHeaderAlpha = Math.min(90, glassAlpha + 8);
    root.setProperty(
      '--kw-card-surface',
      `color-mix(in srgb, var(--color-surface-raised, #292929) ${cardAlpha}%, transparent)`
    );
    root.setProperty(
      '--kw-card-header',
      `color-mix(in srgb, var(--color-surface-raised, #292929) ${headerAlpha}%, transparent)`
    );
    root.setProperty(
      '--kw-glass-surface',
      `color-mix(in srgb, var(--color-surface-raised, #292929) ${glassAlpha}%, transparent)`
    );
    root.setProperty(
      '--kw-glass-header',
      `color-mix(in srgb, var(--color-surface-raised, #292929) ${glassHeaderAlpha}%, transparent)`
    );
    root.setProperty(
      '--kw-card-border',
      'color-mix(in srgb, var(--color-line, rgba(255, 255, 255, 0.18)) 90%, transparent)'
    );
    const dialogAlpha = Math.max(14, Math.min(70, alpha - 18));
    root.setProperty(
      '--kw-dialog-surface',
      `color-mix(in srgb, var(--color-surface-raised, #292929) ${dialogAlpha}%, transparent)`
    );
    // Menus float over arbitrary text and photos, so they keep a much higher
    // floor than the sidebar or cards. Too little surface turns white labels
    // into a grey blur over a bright wallpaper.
    const menuAlpha = Math.max(80, Math.min(95, alpha + 44));
    root.setProperty(
      '--kw-menu-surface',
      `color-mix(in srgb, var(--color-menu-bg, #1f1f1f) ${menuAlpha}%, transparent)`
    );
    const tipAlpha = Math.max(20, Math.min(92, alpha + 16));
    root.setProperty(
      '--kw-tip-surface',
      `color-mix(in srgb, var(--color-menu-bg, #1f1f1f) ${tipAlpha}%, transparent)`
    );
    const activeAlpha = Math.max(32, Math.min(88, alpha + 8));
    root.setProperty(
      '--kw-active-surface',
      `color-mix(in srgb, var(--color-surface-raised, #292929) ${activeAlpha}%, transparent)`
    );
    scheduleEnforce();
    scheduleListFades();
    media.classList.toggle('has-blur', state.blur > 0);

    if (source.type === 'image') {
      layer.style.background = 'var(--color-bg, #121212)';
      photo.style.backgroundImage = `url("${source.url}")`;
      photo.style.backgroundSize =
        state.fit === 'cover' ? 'cover' : state.fit === 'contain' ? 'contain' : 'auto';
      photo.style.backgroundRepeat = state.fit === 'tile' ? 'repeat' : 'no-repeat';
      const positions = {
        center: 'center center',
        top: 'center top',
        bottom: 'center bottom',
        left: 'left center',
        right: 'right center',
      };
      photo.style.backgroundPosition = positions[state.position] || 'center center';
    } else {
      layer.style.background = 'var(--color-bg, #121212)';
      photo.style.backgroundImage = PRESETS[source.preset].css;
      photo.style.backgroundSize = 'cover';
      photo.style.backgroundRepeat = 'no-repeat';
      photo.style.backgroundPosition = 'center center';
    }
    try {
      updateFade();
    } catch {
      // The wallpaper must stay visible even if fade measurement fails.
    }
  }

  function currentLabel() {
    if (!state.enabled) return '壁纸已关闭';
    if (state.source === 'custom' && customUrl) {
      return customName ? `本地图片：${customName}` : '本地图片';
    }
    if (state.source === 'preset') {
      return state.preset === 'none' ? '未使用壁纸' : `内置渐变：${PRESETS[state.preset].label}`;
    }
    if (state.file) return `插件图片：${state.file}`;
    if (state.preset === 'none') return '未使用壁纸';
    return `内置渐变：${PRESETS[state.preset].label}`;
  }

  function openDb() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB 不可用'));
        return;
      }
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(DB_STORE)) db.createObjectStore(DB_STORE);
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('IndexedDB 打开失败'));
    });
  }

  async function idbPut(blob) {
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, 'readwrite');
      tx.objectStore(DB_STORE).put(blob, 'custom');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('保存失败'));
    });
    db.close();
  }

  async function idbGet() {
    const db = await openDb();
    const blob = await new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, 'readonly');
      const request = tx.objectStore(DB_STORE).get('custom');
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error || new Error('读取失败'));
    });
    db.close();
    return blob;
  }

  async function idbDelete() {
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, 'readwrite');
      tx.objectStore(DB_STORE).delete('custom');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('删除失败'));
    });
    db.close();
  }

  async function chooseFile(file) {
    if (!file || !file.type || !file.type.startsWith('image/')) {
      flash('请选择图片文件');
      return;
    }
    try {
      await idbPut(file);
      if (customUrl) URL.revokeObjectURL(customUrl);
      customUrl = URL.createObjectURL(file);
      customName = file.name || '本地图片';
      customAvailable = true;
      state.source = 'custom';
      state.enabled = true;
      state.customName = customName;
      commit();
      flash('壁纸已更新');
    } catch (err) {
      flash(`保存失败：${err && err.message ? err.message : err}`);
    }
  }

  async function resetAll() {
    try {
      localStorage.removeItem(SETTINGS_KEY);
    } catch {
      // ignore
    }
    settings = {};
    try {
      await idbDelete();
    } catch {
      // ignore
    }
    if (customUrl) {
      URL.revokeObjectURL(customUrl);
      customUrl = null;
    }
    customName = '';
    customAvailable = false;
    config = normalize(await loadConfig());
    state = normalize(config);
    commit();
    flash('已恢复默认');
  }

  async function refreshConfig() {
    const next = normalize(await loadConfig());
    config = next;
    settings = readSettings();
    state = normalize({ ...config, ...settings });
    if (!customUrl && state.customName) customName = state.customName;
    apply();
    updateSettingsUi();
  }

  /* ---- Main-page session statistics and Kimi membership quota ---- */

  const STATS_SVG_NS = 'http://www.w3.org/2000/svg';
  const STATS_ICON_PATHS = {
    chevron:
      '<path d="M4 6.2 8 10.2l4-4"></path>',
    branch:
      '<circle cx="4" cy="3.1" r="1.4"></circle>' +
      '<circle cx="4" cy="12.9" r="1.4"></circle>' +
      '<circle cx="12" cy="5" r="1.4"></circle>' +
      '<path d="M4 4.5v7M4 8h3.4a4.6 4.6 0 0 0 4.6-1.6V6.4"></path>',
    expand:
      '<path d="M9.5 2.6h3.9v3.9M13.4 2.6 8.7 7.3M6.5 13.4H2.6v-3.9M2.6 13.4l4.7-4.7"></path>',
    refresh:
      '<path d="M13.2 8a5.2 5.2 0 1 1-1.5-3.7M13.5 2.2v3.1h-3.1"></path>',
    check:
      '<path d="m3.1 8.3 3.3 3.3 6.5-7"></path>',
    close:
      '<path d="m4 4 8 8M12 4l-8 8"></path>',
    info:
      '<circle cx="8" cy="8" r="6.2"></circle>' +
      '<path d="M8 7.3v3.5M8 5.15h.01"></path>',
    user:
      '<circle cx="8" cy="5.4" r="2.6"></circle>' +
      '<path d="M3.2 13.3a4.8 4.8 0 0 1 9.6 0"></path>',
  };

  function statsEl(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function statsIcon(name, size = 14) {
    const svg = document.createElementNS(STATS_SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 16 16');
    svg.setAttribute('width', String(size));
    svg.setAttribute('height', String(size));
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.55');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = STATS_ICON_PATHS[name] || '';
    return svg;
  }

  function statsPickReferenceBook(books, totalTokens) {
    const source = Array.isArray(books) && books.length > 0 ? books : STATS_BOOKS;
    const total = Math.max(0, Number(totalTokens) || 0);
    const scored = [];
    for (const entry of source) {
      if (!entry || typeof entry.name !== 'string' || !entry.name.trim()) continue;
      const tokens = Number(entry.tokens);
      if (!Number.isFinite(tokens) || tokens <= 0) continue;
      const raw = total / Math.max(1, tokens);
      scored.push({
        name: entry.name.trim(),
        tokens: Math.round(tokens),
        raw,
        count: Math.round(raw),
      });
    }
    if (scored.length === 0) return null;
    let eligible = total > 0 ? scored.filter((item) => item.count >= 1) : scored;
    if (eligible.length === 0) eligible = scored;
    let minRaw = Infinity;
    for (const item of eligible) {
      if (item.raw < minRaw) minRaw = item.raw;
    }
    let choices = eligible.filter(
      (item) => item.raw <= minRaw * STATS_BOOK_COUNT_FACTOR + 1e-9
    );
    if (choices.length === 0) choices = eligible;
    if (choices.length > 1 && statsLastBookName) {
      const withoutLast = choices.filter((item) => item.name !== statsLastBookName);
      if (withoutLast.length > 0) choices = withoutLast;
    }
    const picked = choices[Math.floor(Math.random() * choices.length)];
    statsLastBookName = picked.name;
    return {
      ...picked,
      totalBooks: scored.length,
      choiceCount: choices.length,
    };
  }

  function statsFormatInt(value) {
    const n = Math.round(Number(value) || 0);
    return n.toLocaleString('zh-CN');
  }

  function statsTrimNumber(text) {
    return text.replace(/\.0$/, '');
  }

  function statsFormatCompact(value) {
    const n = Math.max(0, Number(value) || 0);
    if (n >= 1e9) {
      const v = n / 1e9;
      return `${statsTrimNumber(v.toFixed(v >= 100 ? 0 : 1))}B`;
    }
    if (n >= 1e6) {
      const v = n / 1e6;
      return `${statsTrimNumber(v.toFixed(v >= 100 ? 0 : 1))}M`;
    }
    if (n >= 1e3) {
      return `${statsTrimNumber((n / 1e3).toFixed(1))}k`;
    }
    return String(Math.round(n));
  }

  function statsModelName(model) {
    const raw = String(model || '');
    const at = raw.lastIndexOf('/');
    return at >= 0 && at < raw.length - 1 ? raw.slice(at + 1) : raw;
  }

  function statsFormatPercent(value, digits = 1) {
    const n = Number(value);
    if (!Number.isFinite(n)) return '—';
    return `${n.toFixed(digits).replace(/\.0$/, '')}%`;
  }

  function statsLocalDay(date) {
    const d = date instanceof Date ? date : new Date(date);
    if (!Number.isFinite(d.getTime())) return '';
    const y = d.getFullYear();
    const m = d.getMonth() + 1;
    const day = d.getDate();
    return `${y}-${m < 10 ? `0${m}` : m}-${day < 10 ? `0${day}` : day}`;
  }

  function statsParseDay(day) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(day || ''));
    if (!match) return new Date();
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12);
  }

  function statsAddDays(day, delta) {
    const d = statsParseDay(day);
    d.setDate(d.getDate() + delta);
    return statsLocalDay(d);
  }

  function statsLastDays(today, count) {
    const out = [];
    for (let i = count - 1; i >= 0; i -= 1) out.push(statsAddDays(today, -i));
    return out;
  }

  function statsRangeCutoff(range, today) {
    if (range === '7d') return statsAddDays(today, -6);
    if (range === '30d') return statsAddDays(today, -29);
    return '';
  }

  function statsMonthDay(day, today) {
    const d = statsParseDay(day);
    const t = statsParseDay(today);
    if (d.getFullYear() === t.getFullYear()) return `${d.getMonth() + 1}月${d.getDate()}日`;
    return `${String(d.getFullYear()).slice(-2)}年${d.getMonth() + 1}月${d.getDate()}日`;
  }

  function statsShortDay(day) {
    const d = statsParseDay(day);
    return `${d.getMonth() + 1}/${d.getDate()}`;
  }

  function statsFullDay(day) {
    const d = statsParseDay(day);
    return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
  }

  function statsFormatMoney(cents, currency) {
    const n = Number(cents);
    if (!Number.isFinite(n)) return '—';
    const symbol =
      currency === 'USD' ? '$' : currency === 'CNY' || !currency ? '¥' : `${currency} `;
    return `${symbol}${(n / 100).toFixed(2)}`;
  }

  function statsFormatUsd(amount) {
    const n = Number(amount);
    if (!Number.isFinite(n) || n < 0) return '—';
    if (n === 0) return '$0.00';
    if (n < 0.0001) return '<$0.0001';
    if (n < 0.01) return `$${n.toFixed(4)}`;
    if (n >= 1000) {
      return `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }
    return `$${n.toFixed(2)}`;
  }

  function statsFormatRate(value) {
    const n = Number(value);
    if (!Number.isFinite(n)) return '—';
    if (n === 0) return '0';
    if (n >= 1) return n.toFixed(2).replace(/\.?0+$/, '');
    if (n >= 0.01) return n.toFixed(3).replace(/\.?0+$/, '');
    return n.toFixed(4).replace(/\.?0+$/, '');
  }

  function statsPriceSummary(price) {
    if (!price) return '';
    return `$${statsFormatRate(price.input)} 输入 / $${statsFormatRate(price.output)} 输出 · 缓存读 $${statsFormatRate(price.cacheRead)} / 写 $${statsFormatRate(price.cacheWrite)} · 每 1M tokens`;
  }

  function statsUsageCost(usage, price) {
    if (!price) return 0;
    const input = Math.max(0, Number(usage && usage.input) || 0);
    const output = Math.max(0, Number(usage && usage.output) || 0);
    const cacheRead = Math.min(input, Math.max(0, Number(usage && usage.cacheRead) || 0));
    const cacheWrite = Math.min(
      Math.max(0, input - cacheRead),
      Math.max(0, Number(usage && usage.cacheWrite) || 0)
    );
    const uncached = Math.max(0, input - cacheRead - cacheWrite);
    const rate = (value) => Math.max(0, Number(value) || 0);
    return (
      (uncached * rate(price.input) +
        cacheRead * rate(price.cacheRead) +
        cacheWrite * rate(price.cacheWrite) +
        output * rate(price.output)) /
      1e6
    );
  }

  function statsFootText(view) {
    const parts = ['仅统计本机已保存会话（不含云端）'];
    const pricing = view && view.pricing;
    if (pricing && view.hasPricing) {
      const source = pricing.source || 'API 标价';
      const date = pricing.fetchedAt ? `（${pricing.fetchedAt}）` : '';
      parts.push(`等价 API 价格按 ${source}${date} 标价估算`);
    }
    if (view && view.unpricedModels && view.unpricedModels.length > 0) {
      parts.push(`${view.unpricedModels.length} 个模型未收录`);
    }
    return parts.join(' · ');
  }

  function statsResetCountdown(resetAt) {
    if (!resetAt) return '';
    const ms = Date.parse(resetAt);
    if (!Number.isFinite(ms)) return '';
    const seconds = Math.floor((ms - Date.now()) / 1000);
    if (seconds <= 0) return '即将重置';
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    if (days > 0) return `${days}天${hours}小时`;
    if (hours > 0) return minutes > 0 ? `${hours}小时${minutes}分` : `${hours}小时`;
    return `${Math.max(1, minutes)}分钟`;
  }

  function statsSegmented(className, options, active, onPick) {
    const seg = statsEl('div', className ? `kw-stat-seg ${className}` : 'kw-stat-seg');
    seg.setAttribute('role', 'tablist');
    const items = [];
    for (const option of options) {
      const item = statsEl('button', 'kw-stat-seg__item');
      item.type = 'button';
      item.dataset.value = option.value;
      item.setAttribute('role', 'tab');
      const on = option.value === active;
      item.classList.toggle('is-on', on);
      item.setAttribute('aria-selected', String(on));
      item.textContent = option.label;
      item.addEventListener('click', () => onPick(option.value));
      seg.appendChild(item);
      items.push(item);
    }
    return { seg, items };
  }

  function restoreStatsHeatAxis(box) {
    if (!box || !box._heatData) return;
    const peakRow = box._heatData.peakRow;
    const peakMonthIdx = box._heatData.peakMonthIdx;
    for (const lab of box.querySelectorAll('.kw-stat-heat-ylab')) {
      lab.classList.remove('is-active');
      lab.classList.toggle('is-peak', peakRow >= 0 && Number(lab.dataset.row) === peakRow);
    }
    for (const lab of box.querySelectorAll('.kw-stat-heat-xlab')) {
      lab.classList.remove('is-active');
      lab.classList.toggle('is-peak', peakMonthIdx >= 0 && Number(lab.dataset.monthIdx) === peakMonthIdx);
    }
  }

  function clearStatsHeatHover() {
    if (statsHeatHoveredCell) {
      statsHeatHoveredCell.classList.remove('is-hovered');
      statsHeatHoveredCell = null;
    }
    if (statsHeatHoveredBox) {
      statsHeatHoveredBox.classList.remove('is-hovering');
      restoreStatsHeatAxis(statsHeatHoveredBox);
      statsHeatHoveredBox = null;
    }
  }

  function setStatsHeatHover(cell) {
    const box = cell && typeof cell.closest === 'function' ? cell.closest('.kw-stat-heat-box') : null;
    if (!box) {
      clearStatsHeatHover();
      return;
    }
    if (statsHeatHoveredBox && statsHeatHoveredBox !== box) {
      clearStatsHeatHover();
    }
    if (statsHeatHoveredCell && statsHeatHoveredCell !== cell) {
      statsHeatHoveredCell.classList.remove('is-hovered');
    }
    statsHeatHoveredBox = box;
    statsHeatHoveredCell = cell;
    box.classList.add('is-hovering');
    cell.classList.add('is-hovered');
    if (cell.style.opacity && cell.style.opacity !== '1') {
      cell.style.removeProperty('opacity');
      cell.style.removeProperty('transform');
    }
    const row = Number(cell.dataset.row);
    const col = Number(cell.dataset.col);
    for (const lab of box.querySelectorAll('.kw-stat-heat-ylab')) {
      const match = Number(lab.dataset.row) === row;
      lab.classList.toggle('is-active', match);
      if (match) lab.classList.remove('is-peak');
    }
    const xLabs = Array.from(box.querySelectorAll('.kw-stat-heat-xlab'));
    let activeMonth = null;
    for (const lab of xLabs) {
      const startCol = Number(lab.dataset.col);
      if (startCol <= col) activeMonth = lab;
    }
    if (!activeMonth && xLabs.length > 0) activeMonth = xLabs[0];
    for (const lab of xLabs) {
      const match = lab === activeMonth;
      lab.classList.toggle('is-active', match);
      if (match) lab.classList.remove('is-peak');
    }
  }

  function hideStatsHeatTip() {
    clearStatsHeatHover();
    if (statsHeatTipEl) {
      statsHeatTipEl.classList.remove('positioned');
      statsHeatTipEl.setAttribute('aria-hidden', 'true');
    }
    if (statsHeatCardEl) {
      statsHeatCardEl.classList.remove('positioned');
      statsHeatCardEl.setAttribute('aria-hidden', 'true');
    }
    if (statsUi) statsUi.heatTipCell = null;
  }

  function ensureStatsHeatTip() {
    if (statsHeatTipEl && statsHeatTipEl.isConnected) return statsHeatTipEl;
    const tip = document.createElement('div');
    tip.className = 'ui-tip-surface ui-tip__bubble kw-stat-heat-tip';
    tip.setAttribute('role', 'tooltip');
    tip.setAttribute('aria-hidden', 'true');
    const scope = scopeName('.ui-tip__bubble:not(.kw-stat-heat-tip)', 'data-v-5aac5305');
    if (scope) tip.setAttribute(scope, '');
    document.body.appendChild(tip);
    statsHeatTipEl = tip;
    return tip;
  }

  function ensureStatsHeatCard() {
    if (statsHeatCardEl && statsHeatCardEl.isConnected) return statsHeatCardEl;
    const card = document.createElement('div');
    card.className = 'ui-tip-surface ui-tip__bubble kw-stat-heat-tip kw-stat-heat-card';
    card.setAttribute('role', 'tooltip');
    card.setAttribute('aria-hidden', 'true');
    const scope = scopeName('.ui-tip__bubble:not(.kw-stat-heat-tip)', 'data-v-5aac5305');
    if (scope) card.setAttribute(scope, '');
    const head = statsEl('div', 'kw-stat-hc-head');
    const titleWrap = statsEl('div', 'kw-stat-hc-title-wrap');
    const dot = statsEl('span', 'kw-stat-hc-dot');
    const dayEl = statsEl('span', 'kw-stat-hc-day');
    titleWrap.append(dot, dayEl);
    const dateEl = statsEl('span', 'kw-stat-hc-date');
    head.append(titleWrap, dateEl);

    const hero = statsEl('div', 'kw-stat-hc-hero');
    const valRow = statsEl('div', 'kw-stat-hc-val-row');
    const valEl = statsEl('span', 'kw-stat-hc-val');
    const badgeEl = statsEl('span', 'kw-stat-hc-badge');
    valRow.append(valEl, badgeEl);
    const subEl = statsEl('div', 'kw-stat-hc-sub');
    hero.append(valRow, subEl);

    const tiles = statsEl('div', 'kw-stat-hc-tiles');
    const tile1 = statsEl('div', 'kw-stat-hc-tile');
    const t1Label = statsEl('span', 'kw-stat-hc-tile-label');
    const t1ValWrap = statsEl('div', 'kw-stat-hc-tile-val');
    const t1Val = statsEl('b');
    const t1Rank = statsEl('span');
    t1ValWrap.append(t1Val, t1Rank);
    tile1.append(t1Label, t1ValWrap);

    const tile2 = statsEl('div', 'kw-stat-hc-tile');
    const t2Label = statsEl('span', 'kw-stat-hc-tile-label');
    const t2ValWrap = statsEl('div', 'kw-stat-hc-tile-val');
    const t2Val = statsEl('b');
    const t2Rank = statsEl('span');
    t2ValWrap.append(t2Val, t2Rank);
    tile2.append(t2Label, t2ValWrap);
    tiles.append(tile1, tile2);

    const foot = statsEl('div', 'kw-stat-hc-foot');
    const footLabel = statsEl('span', 'kw-stat-hc-foot-label');
    const footVal = statsEl('span', 'kw-stat-hc-foot-val');
    foot.append(footLabel, footVal);

    card.append(head, hero, tiles, foot);
    card._refs = {
      dot,
      dayEl,
      dateEl,
      valEl,
      badgeEl,
      subEl,
      t1Label,
      t1Val,
      t1Rank,
      t2Label,
      t2Val,
      t2Rank,
      footLabel,
      footVal,
    };
    document.body.appendChild(card);
    statsHeatCardEl = card;
    return card;
  }

  function showStatsHeatCard(cell) {
    if (statsDayPopEl) return;
    const meta = cell && cell._heatMeta;
    if (!meta) return;
    if (statsHeatTipEl) {
      statsHeatTipEl.classList.remove('positioned');
      statsHeatTipEl.setAttribute('aria-hidden', 'true');
    }
    const card = ensureStatsHeatCard();
    const r = card._refs;
    const themeId = heatThemeKey(state.heatmapTheme);
    const visual = heatCellVisual(meta.ratio, themeId);
    r.dot.style.background = visual.active
      ? visual.bg
      : 'color-mix(in srgb, currentColor 18%, transparent)';
    r.dayEl.textContent = meta.weekdayFull;
    r.dateEl.textContent = meta.dateLabel;
    r.valEl.textContent = meta.tokens > 0 ? statsFormatCompact(meta.tokens) : '0';

    if (meta.tokens > 0 && meta.avgActive > 0) {
      const mult = meta.tokens / meta.avgActive;
      const multText = `${mult.toFixed(1)}×`;
      if (mult >= 1.05) {
        r.badgeEl.textContent = `↗ ${multText}`;
        r.badgeEl.dataset.tone = 'up';
      } else if (mult <= 0.95) {
        r.badgeEl.textContent = `↘ ${multText}`;
        r.badgeEl.dataset.tone = 'down';
      } else {
        r.badgeEl.textContent = `→ ${multText}`;
        delete r.badgeEl.dataset.tone;
      }
      r.badgeEl.hidden = false;
    } else {
      r.badgeEl.hidden = true;
      delete r.badgeEl.dataset.tone;
    }

    const subParts = [];
    if (meta.tokens > 0) {
      subParts.push(
        meta.avgActive > 0
          ? `tokens · 对比活跃日均 ${statsFormatCompact(meta.avgActive)}`
          : 'tokens'
      );
      if (meta.pricedTokens > 0) subParts.push(`约 ${statsFormatUsd(meta.cost)}`);
    } else {
      subParts.push('当日无用量记录');
    }
    r.subEl.textContent = subParts.join(' · ');

    r.t1Label.textContent = `${meta.weekdayFull}均值`;
    r.t1Val.textContent = meta.weekdayAvg > 0 ? statsFormatCompact(meta.weekdayAvg) : '—';
    r.t1Rank.textContent = meta.weekdayRank > 0 ? `#${meta.weekdayRank} / 7` : '';

    r.t2Label.textContent = '该周日均';
    r.t2Val.textContent = meta.weekAvg > 0 ? statsFormatCompact(meta.weekAvg) : '—';
    r.t2Rank.textContent =
      meta.weekRank > 0 && meta.activeWeekCount > 0
        ? `#${meta.weekRank} / ${meta.activeWeekCount}`
        : '';

    r.footLabel.textContent = meta.tokens > 0 ? '活跃日排名' : '提示';
    r.footVal.textContent =
      meta.tokens > 0 && meta.overallRank > 0
        ? `#${meta.overallRank} / ${meta.activeDayCount} · 点击看排行`
        : '点击查看当日记录';

    const rect = cell.getBoundingClientRect();
    const cardW = card.offsetWidth || 232;
    const cardH = card.offsetHeight || 152;
    const margin = 10;
    let left = rect.right + 12;
    if (left + cardW > window.innerWidth - margin) {
      left = rect.left - cardW - 12;
    }
    left = Math.max(margin, Math.min(window.innerWidth - cardW - margin, left));
    let top = rect.top - 10;
    if (top + cardH > window.innerHeight - margin) {
      top = window.innerHeight - cardH - margin;
    }
    if (top < margin) top = margin;
    card.style.transform = `translate3d(${Math.round(left)}px, ${Math.round(top)}px, 0)`;
    if (!card.classList.contains('positioned')) {
      card.classList.add('positioned');
      card.setAttribute('aria-hidden', 'false');
    }
    setStatsHeatHover(cell);
    if (statsUi) statsUi.heatTipCell = cell;
  }

  function showStatsHeatTip(cell) {
    if (statsDayPopEl) return;
    if (!cell) return;
    if (cell._heatMeta) {
      showStatsHeatCard(cell);
      return;
    }
    if (!cell.dataset.tip) return;
    clearStatsHeatHover();
    if (statsHeatCardEl) {
      statsHeatCardEl.classList.remove('positioned');
      statsHeatCardEl.setAttribute('aria-hidden', 'true');
    }
    const tip = ensureStatsHeatTip();
    if (tip.textContent !== cell.dataset.tip) tip.textContent = cell.dataset.tip;
    tip.classList.add('positioned');
    tip.setAttribute('aria-hidden', 'false');
    const rect = cell.getBoundingClientRect();
    const tipRect = tip.getBoundingClientRect();
    let left = rect.left + rect.width / 2 - tipRect.width / 2;
    left = Math.max(8, Math.min(window.innerWidth - tipRect.width - 8, left));
    let top = rect.top - tipRect.height - 7;
    if (top < 8) top = rect.bottom + 7;
    tip.style.left = `${Math.round(left)}px`;
    tip.style.top = `${Math.round(top)}px`;
    if (statsUi) statsUi.heatTipCell = cell;
  }

  function resetHeatBoxCells(box) {
    if (!box || !box._heatData) return;
    const hd = box._heatData;
    for (const cell of hd.cells) {
      cell.style.removeProperty('opacity');
      cell.style.removeProperty('transform');
    }
    if (hd.peakValEl) {
      hd.peakValEl.classList.remove('is-ticking');
      hd.peakValEl.textContent = hd.finalPeakText;
    }
  }

  function cancelStatsHeatSweep(snapTheme = true) {
    if (statsHeatRevealFrame) {
      window.cancelAnimationFrame(statsHeatRevealFrame);
      statsHeatRevealFrame = 0;
    }
    const anim = statsHeatSweep;
    if (!anim) return;
    statsHeatSweep = null;
    if (anim.frame) window.cancelAnimationFrame(anim.frame);
    anim.frame = 0;
    if (anim.ctx && anim.canvas) {
      anim.ctx.clearRect(0, 0, anim.canvas.width, anim.canvas.height);
    }
    const box = anim.box;
    if (box && box._heatData) {
      if (snapTheme) applyHeatBoxVisuals(box, heatThemeKey(state.heatmapTheme));
      resetHeatBoxCells(box);
    }
  }

  function scheduleStatsHeatReveal(box, attempt = 0) {
    if (!box || destroyed) return;
    if (statsHeatRevealFrame) {
      window.cancelAnimationFrame(statsHeatRevealFrame);
      statsHeatRevealFrame = 0;
    }
    statsHeatRevealFrame = window.requestAnimationFrame(() => {
      statsHeatRevealFrame = 0;
      if (destroyed || !box.isConnected || statsToggleAnim || statsRangeAnim) {
        resetHeatBoxCells(box);
        return;
      }
      const rect = box._heatData && box._heatData.stage ? box._heatData.stage.getBoundingClientRect() : null;
      if (!rect || !(rect.width > 0) || !(rect.height > 0)) {
        if (attempt < 2) {
          scheduleStatsHeatReveal(box, attempt + 1);
        } else {
          resetHeatBoxCells(box);
        }
        return;
      }
      startStatsHeatSweep(box, 'reveal');
    });
  }

  function applyHeatCellStyle(cell, visual) {
    if (visual.active) {
      cell.dataset.active = '1';
      cell.dataset.peak = visual.peak ? '1' : '0';
      cell.style.backgroundColor = visual.bg;
      cell.style.setProperty('--kw-cell-glow', visual.glow);
    } else {
      cell.dataset.active = '0';
      cell.dataset.peak = '0';
      cell.style.removeProperty('background-color');
      cell.style.removeProperty('--kw-cell-glow');
    }
  }

  function applyHeatBoxVisuals(box, themeId) {
    if (!box || !box._heatData) return;
    const key = heatThemeKey(themeId);
    const theme = getHeatThemeData(key);
    box.dataset.theme = key;
    applyHeatThemeVars(box, key);
    const hd = box._heatData;
    if (hd.themeTagEl) hd.themeTagEl.textContent = theme.label;
    for (const cell of hd.cells) {
      const ratio = cell._heatMeta ? cell._heatMeta.ratio : 0;
      applyHeatCellStyle(cell, heatCellVisual(ratio, key));
    }
  }

  function startStatsHeatSweep(box, mode = 'reveal', { themeId } = {}) {
    if (!box || !box.isConnected || !box._heatData) return;
    const key = heatThemeKey(themeId || state.heatmapTheme);
    const hd = box._heatData;
    const theme = getHeatThemeData(key);

    if (statsHeatRevealFrame) {
      window.cancelAnimationFrame(statsHeatRevealFrame);
      statsHeatRevealFrame = 0;
    }
    if (statsHeatSweep) {
      const prev = statsHeatSweep;
      statsHeatSweep = null;
      if (prev.frame) window.cancelAnimationFrame(prev.frame);
      if (prev.ctx && prev.canvas) prev.ctx.clearRect(0, 0, prev.canvas.width, prev.canvas.height);
      if (prev.box && prev.box._heatData) resetHeatBoxCells(prev.box);
    }

    box.dataset.theme = key;
    applyHeatThemeVars(box, key);
    if (hd.themeTagEl) hd.themeTagEl.textContent = theme.label;

    const canvas = hd.canvas;
    const stage = hd.stage;
    const grid = hd.grid;
    if (!canvas || !stage || !grid) {
      applyHeatBoxVisuals(box, key);
      resetHeatBoxCells(box);
      return;
    }
    const stageRect = stage.getBoundingClientRect();
    const gridRect = grid.getBoundingClientRect();
    if (!(stageRect.width > 0) || !(stageRect.height > 0) || !(gridRect.width > 0)) {
      applyHeatBoxVisuals(box, key);
      resetHeatBoxCells(box);
      return;
    }

    const pad = 10;
    const cssW = stageRect.width + pad * 2;
    const cssH = stageRect.height + pad * 2;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(cssW * dpr));
    canvas.height = Math.max(1, Math.round(cssH * dpr));
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      applyHeatBoxVisuals(box, key);
      resetHeatBoxCells(box);
      return;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const gridOffX = gridRect.left - stageRect.left + pad;
    const gridOffY = gridRect.top - stageRect.top + pad;
    const colW = gridRect.width / STATS_HEAT_WEEKS;
    const rowH = gridRect.height / 7;

    const cellEntries = [];
    for (const cell of hd.cells) {
      const col = Number(cell.dataset.col);
      const row = Number(cell.dataset.row);
      const visual = heatCellVisual(cell._heatMeta ? cell._heatMeta.ratio : 0, key);
      cellEntries.push({
        cell,
        col,
        row,
        visual,
        meta: cell._heatMeta,
        threshold: col + row * 0.42,
        revealed: false,
      });
      if (mode === 'reveal') {
        applyHeatCellStyle(cell, visual);
        cell.style.opacity = '0';
        cell.style.transform = 'scale(0.84)';
      } else {
        cell.style.removeProperty('opacity');
        cell.style.removeProperty('transform');
      }
    }

    if (mode === 'reveal' && hd.peakValEl) {
      hd.peakValEl.classList.add('is-ticking');
      hd.peakValEl.textContent = hd.hasData ? '--/-- · —' : '—';
    }

    const lightMode = statsIsLightSurface(box);
    const particles = [];
    const sparkRgb = lightMode ? theme.rgbs[1] : theme.rgbs[3];
    const midRgb = theme.rgbs[2];
    const deepRgb = theme.rgbs[1];
    let runningBestTokens = 0;
    let runningBestLabel = '';

    const spawnCellDust = (entry) => {
      const cx = gridOffX + (entry.col + 0.5) * colW;
      const cy = gridOffY + (entry.row + 0.5) * rowH;
      const ratio = entry.meta ? entry.meta.ratio : 0;
      const count = ratio > 0.65 ? 7 : ratio > 0.2 ? 5 : ratio > 0 ? 4 : 2;
      for (let p = 0; p < count; p += 1) {
        let rgb;
        const roll = Math.random();
        if (entry.visual.rgb && roll < 0.52) rgb = entry.visual.rgb;
        else if (roll < 0.76) rgb = sparkRgb;
        else if (roll < 0.92) rgb = midRgb;
        else rgb = deepRgb;
        const isSpark = p === 0 && roll > 0.55;
        particles.push({
          x: cx + (Math.random() - 0.5) * colW * 1.45,
          y: cy + (Math.random() - 0.5) * rowH * 1.35,
          vx: 0.55 + Math.random() * 1.55,
          vy: (Math.random() - 0.56) * 1.25,
          r: isSpark ? 1.5 + Math.random() * 1.15 : 0.7 + Math.random() * 1.1,
          age: 0,
          life: 320 + Math.random() * 290,
          rgb,
          phase: Math.random() * Math.PI * 2,
        });
      }
    };

    const sweepDuration = mode === 'morph' ? 860 : 1080;
    const maxThreshold = STATS_HEAT_WEEKS + 3.2;
    const anim = {
      frame: 0,
      box,
      canvas,
      ctx,
      startedAt: 0,
      lastAt: 0,
    };
    statsHeatSweep = anim;

    const tick = (now) => {
      if (statsHeatSweep !== anim || !box.isConnected) {
        if (statsHeatSweep === anim) statsHeatSweep = null;
        ctx.clearRect(0, 0, cssW, cssH);
        resetHeatBoxCells(box);
        return;
      }
      if (!anim.startedAt) {
        anim.startedAt = now;
        anim.lastAt = now;
      }
      const dt = Math.min(34, Math.max(8, now - anim.lastAt));
      anim.lastAt = now;
      const elapsed = now - anim.startedAt;
      const rawT = Math.min(1, elapsed / sweepDuration);
      const eased = 1 - Math.pow(1 - rawT, 1.75);
      const front = rawT >= 1 ? Infinity : eased * maxThreshold;

      let peakChanged = false;
      for (let i = 0; i < cellEntries.length; i += 1) {
        const entry = cellEntries[i];
        if (entry.revealed || entry.threshold > front) continue;
        entry.revealed = true;
        spawnCellDust(entry);
        if (mode === 'morph') {
          applyHeatCellStyle(entry.cell, entry.visual);
        } else {
          entry.cell.style.removeProperty('opacity');
          entry.cell.style.removeProperty('transform');
        }
        if (mode === 'reveal' && entry.meta && entry.meta.tokens > runningBestTokens) {
          runningBestTokens = entry.meta.tokens;
          runningBestLabel = `${entry.meta.shortLabel} · ${statsFormatCompact(entry.meta.tokens)}`;
          peakChanged = true;
        }
      }
      if (peakChanged && hd.peakValEl && runningBestLabel) {
        hd.peakValEl.textContent = runningBestLabel;
      }

      ctx.clearRect(0, 0, cssW, cssH);
      ctx.globalCompositeOperation = lightMode ? 'source-over' : 'lighter';
      if (rawT < 0.96) {
        const bandX = gridOffX + (Math.min(maxThreshold, front) / maxThreshold) * gridRect.width;
        const bandY = gridOffY + gridRect.height * 0.5;
        const rx = Math.max(28, colW * 3.2);
        const ry = gridRect.height * 0.72;
        const bandAlpha = Math.sin(rawT * Math.PI) * (lightMode ? 0.14 : 0.22);
        ctx.save();
        ctx.translate(bandX, bandY);
        ctx.scale(1, ry / rx);
        const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
        grad.addColorStop(0, `rgba(${sparkRgb[0]}, ${sparkRgb[1]}, ${sparkRgb[2]}, ${(bandAlpha * 0.9).toFixed(3)})`);
        grad.addColorStop(0.42, `rgba(${midRgb[0]}, ${midRgb[1]}, ${midRgb[2]}, ${(bandAlpha * 0.65).toFixed(3)})`);
        grad.addColorStop(0.75, `rgba(${deepRgb[0]}, ${deepRgb[1]}, ${deepRgb[2]}, ${(bandAlpha * 0.25).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${deepRgb[0]}, ${deepRgb[1]}, ${deepRgb[2]}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      const stepScale = dt / 16.67;
      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const pt = particles[i];
        pt.age += dt;
        if (pt.age >= pt.life) {
          particles.splice(i, 1);
          continue;
        }
        const progress = pt.age / pt.life;
        pt.vx *= Math.pow(0.974, stepScale);
        pt.vy = pt.vy * Math.pow(0.972, stepScale) + Math.sin(pt.phase + progress * 5.6) * 0.045 * stepScale;
        pt.x += pt.vx * stepScale;
        pt.y += pt.vy * stepScale;
        const fadeIn = Math.min(1, progress * 6);
        const fadeOut = Math.pow(1 - progress, 1.3);
        const twinkle = 0.74 + 0.26 * Math.sin(pt.phase + progress * 15);
        const alpha = Math.max(0, Math.min(0.95, fadeIn * fadeOut * twinkle * (lightMode ? 0.76 : 0.95)));
        ctx.fillStyle = `rgba(${pt.rgb[0]}, ${pt.rgb[1]}, ${pt.rgb[2]}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';

      if (rawT < 1 || particles.length > 0) {
        anim.frame = window.requestAnimationFrame(tick);
      } else {
        anim.frame = 0;
        statsHeatSweep = null;
        resetHeatBoxCells(box);
      }
    };
    anim.frame = window.requestAnimationFrame(tick);
  }

  function selectStatsHeatTheme(themeId, { animate = true } = {}) {
    const key = heatThemeKey(themeId);
    state.heatmapTheme = key;
    saveSettings();
    updateSettingsUi();
    if (statsUi) statsUi.renderedHeatTheme = key;
    if (statsUi && statsUi.els && statsUi.els.card) {
      applyHeatThemeVars(statsUi.els.card, key);
      const bars = statsUi.els.card.querySelector('.kw-stat-bars');
      if (bars) applyHeatThemeVars(bars, key);
      const box = statsUi.els.card.querySelector('.kw-stat-heat-box');
      if (box && box._heatData) {
        if (animate && !statsToggleAnim && !statsRangeAnim) {
          startStatsHeatSweep(box, 'morph', { themeId: key });
        } else {
          applyHeatBoxVisuals(box, key);
        }
      }
    }
  }

  function syncStatsHeatThemeFromState() {
    if (!statsUi || !statsUi.els || !statsUi.els.card) return;
    const key = heatThemeKey(state.heatmapTheme);
    applyHeatThemeVars(statsUi.els.card, key);
    const bars = statsUi.els.card.querySelector('.kw-stat-bars');
    if (bars) applyHeatThemeVars(bars, key);
    if (statsUi.renderedHeatTheme === key) return;
    statsUi.renderedHeatTheme = key;
    const box = statsUi.els.card.querySelector('.kw-stat-heat-box');
    if (box && box._heatData) applyHeatBoxVisuals(box, key);
  }

  function closeStatsDayPop() {
    if (statsDayPopCell) statsDayPopCell.classList.remove('is-selected');
    statsDayPopCell = null;
    if (statsDayPopEl) {
      statsDayPopEl.remove();
      statsDayPopEl = null;
    }
  }

  function openStatsDayPop(cell) {
    if (!statsUi || !cell || !cell.dataset.day) return;
    if (statsDayPopEl && statsDayPopCell === cell) {
      closeStatsDayPop();
      return;
    }
    closeStatsDayPop();
    hideStatsHeatTip();
    const view = computeStatsView(statsUi);
    statsUi.view = view;
    const day = cell.dataset.day;
    const dayData = view.daily.get(day);
    const pop = statsEl('div', 'kw-stat-day-pop');
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', `${statsFullDay(day)}模型排行`);
    const head = statsEl('div', 'kw-stat-day-head');
    const title = statsEl('div', 'kw-stat-day-title');
    title.append(
      statsEl('span', 'kw-stat-side-dot'),
      statsEl('span', 'kw-stat-day-date', statsMonthDay(day, view.today)),
      statsEl('span', 'kw-stat-day-sub', '当日模型排行')
    );
    const close = statsEl('button', 'kw-stat-day-close');
    close.type = 'button';
    close.setAttribute('aria-label', '关闭当日模型排行');
    close.title = '关闭';
    close.appendChild(statsIcon('close', 12));
    close.addEventListener('click', (event) => {
      event.stopPropagation();
      closeStatsDayPop();
    });
    head.append(title, close);
    pop.appendChild(head);

    const rows = dayData
      ? Object.entries(dayData.models)
          .map(([model, values]) => {
            const input = Math.max(0, Number(values && values[0]) || 0);
            const output = Math.max(0, Number(values && values[1]) || 0);
            const cache = Math.max(0, Number(values && values[2]) || 0);
            const cacheWrite = Math.max(0, Number(values && values[3]) || 0);
            const price =
              view.pricing && view.pricing.models ? view.pricing.models[model] || null : null;
            const cost = price
              ? statsUsageCost({ input, output, cacheRead: cache, cacheWrite }, price)
              : 0;
            return {
              model,
              input,
              output,
              cache,
              cacheWrite,
              cost,
              price,
              total: input + output,
              pct: dayData.total > 0 ? (input + output) / dayData.total : 0,
            };
          })
          .filter((row) => row.total > 0)
          .sort((a, b) => b.total - a.total)
      : [];

    const summary = statsEl('div', 'kw-stat-day-summary');
    if (dayData && dayData.total > 0) {
      summary.append('已用 ');
      summary.appendChild(statsEl('b', '', `${statsFormatCompact(dayData.total)} tokens`));
      if (dayData.messages > 0) {
        summary.append(` · ${statsFormatInt(dayData.messages)} 条消息`);
      }
      if (dayData.pricedTokens > 0) {
        summary.append(` · 约 ${statsFormatUsd(dayData.cost)}`);
      }
    } else {
      summary.append('当日无用量记录');
    }
    pop.appendChild(summary);

    if (rows.length > 0) {
      const list = statsEl('div', 'kw-stat-day-rows');
      rows.forEach((row, index) => {
        const item = statsEl('div', 'kw-stat-day-row');
        const color =
          view.modelColors.get(row.model) || STATS_PALETTE[index % STATS_PALETTE.length];
        const rank = statsEl('span', 'kw-stat-day-rank', String(index + 1));
        const swatch = statsEl('span', 'kw-stat-model-swatch');
        swatch.style.background = color;
        const name = statsEl('span', 'kw-stat-day-name', statsModelName(row.model));
        name.title = row.price
          ? `${row.model} · 约 ${statsFormatUsd(row.cost)}（${statsPriceSummary(row.price)}）`
          : row.model;
        const value = statsEl('span', 'kw-stat-day-val');
        value.append(
          statsEl('b', '', statsFormatCompact(row.total)),
          statsEl('span', 'kw-stat-day-pct', statsFormatPercent(row.pct * 100, 1))
        );
        item.append(rank, swatch, name, value);
        const bar = statsEl('span', 'kw-stat-day-bar');
        const fill = statsEl('span', 'kw-stat-day-fill');
        fill.style.width = `${Math.max(2, Math.min(100, row.pct * 100))}%`;
        fill.style.background = color;
        bar.appendChild(fill);
        item.appendChild(bar);
        list.appendChild(item);
      });
      pop.appendChild(list);
    } else {
      pop.appendChild(statsEl('div', 'kw-stat-day-empty', '这一天还没有模型用量'));
    }
    pop.appendChild(statsEl('div', 'kw-stat-foot', statsFootText(view)));

    statsDayPopEl = pop;
    statsDayPopCell = cell;
    cell.classList.add('is-selected');
    document.body.appendChild(pop);
    const rect = cell.getBoundingClientRect();
    const popRect = pop.getBoundingClientRect();
    const margin = 8;
    let left = rect.left + rect.width / 2 - popRect.width / 2;
    left = Math.max(margin, Math.min(window.innerWidth - popRect.width - margin, left));
    let top = rect.bottom + 8;
    if (top + popRect.height > window.innerHeight - margin) {
      const above = rect.top - popRect.height - 8;
      top = above >= margin ? above : Math.max(margin, window.innerHeight - popRect.height - margin);
    }
    pop.style.left = `${Math.round(left)}px`;
    pop.style.top = `${Math.round(top)}px`;
  }

  function onStatsViewportChange() {
    hideStatsHeatTip();
    closeStatsDayPop();
  }

  function onStatsDocumentScroll(event) {
    hideStatsHeatTip();
    if (statsDayPopEl && event && event.target && typeof statsDayPopEl.contains === 'function') {
      if (statsDayPopEl.contains(event.target)) return;
    }
    closeStatsDayPop();
  }

  function bindStatsHeatmapHover(grid, cellSelector = '.kw-stat-heat-cell') {
    const isHeatGrid = cellSelector === '.kw-stat-heat-cell';
    const pick = (event) => {
      const target = event.target;
      if (!target || typeof target.closest !== 'function') return null;
      const cell = target.closest(cellSelector);
      return cell && grid.contains(cell) ? cell : null;
    };
    const move = (event) => {
      if (statsDayPopEl) {
        hideStatsHeatTip();
        return;
      }
      const cell = pick(event);
      if (!cell) {
        // Keep focus & native tooltip steady while traversing 3px inter-cell gaps
        if (isHeatGrid) return;
        const target = event.target;
        if (!target || typeof target.closest !== 'function' || !target.closest('.kw-stat-bar-plot')) {
          hideStatsHeatTip();
        }
        return;
      }
      const tipActive = cell._heatMeta
        ? Boolean(statsHeatCardEl && statsHeatCardEl.classList.contains('positioned'))
        : Boolean(statsHeatTipEl && statsHeatTipEl.classList.contains('positioned'));
      if (tipActive && statsUi && statsUi.heatTipCell === cell) {
        return;
      }
      showStatsHeatTip(cell);
    };
    grid.addEventListener('pointermove', move);
    grid.addEventListener('pointerover', move);
    grid.addEventListener('pointerleave', hideStatsHeatTip);
    grid.addEventListener('pointercancel', hideStatsHeatTip);
    grid.addEventListener('click', (event) => {
      const cell = pick(event);
      if (!cell) return;
      event.stopPropagation();
      openStatsDayPop(cell);
    });
  }

  function createStatsUi() {
    return {
      tab: 'overview',
      project: 'all',
      includeHistory: true,
      range: 'all',
      showAllModels: false,
      expanded: false,
      data: null,
      dataAt: 0,
      dataLoading: false,
      dataError: '',
      quotaStatus: 'idle',
      quotaReason: '',
      quota: null,
      quotaError: '',
      quotaAt: 0,
      account: null,
      accountAt: 0,
      accountLoading: false,
      countdowns: [],
      els: null,
      view: null,
      chartWrap: null,
      chartSvg: null,
      chartTip: null,
      chartData: null,
      selectEl: null,
      menuEl: null,
      triggerEl: null,
      projectMenuOpen: false,
      heatTipCell: null,
      heatSweepSig: '',
      renderedHeatTheme: '',
      composerObserved: null,
      pendingRender: false,
    };
  }

  function statsEnabled() {
    return state.stats !== false;
  }

  function statsStateBlock(kind, text, detail, buttonLabel, onClick) {
    const box = statsEl('div', kind === 'error' ? 'kw-stat-error' : 'kw-stat-empty');
    if (kind === 'loading') box.appendChild(statsEl('div', 'kw-stat-spinner'));
    box.appendChild(statsEl('div', '', text));
    if (detail) box.appendChild(statsEl('div', 'kw-stat-error-detail', detail));
    if (buttonLabel && onClick) {
      const scopes = resolveScopes();
      box.appendChild(settingsButton(scopes, buttonLabel, onClick, 'secondary'));
    }
    return box;
  }

  function statsProjectName(projectId) {
    if (!projectId || projectId === 'all' || !statsUi || !statsUi.data) return '全部项目';
    const found = (statsUi.data.projects || []).find((item) => item.id === projectId);
    return found ? found.name : '全部项目';
  }

  function closeStatsMenu() {
    if (!statsUi) return;
    statsUi.projectMenuOpen = false;
    if (statsUi.menuEl && statsUi.menuEl.isConnected) statsUi.menuEl.hidden = true;
    if (statsUi.selectEl && statsUi.selectEl.isConnected) statsUi.selectEl.classList.remove('is-open');
    if (statsUi.triggerEl && statsUi.triggerEl.isConnected) {
      statsUi.triggerEl.setAttribute('aria-expanded', 'false');
    }
  }

  function syncStatsComposerWidth() {
    if (!statsShell) return 0;
    const composer = document.querySelector('.empty-composer');
    if (!composer) return 0;
    const target = composer.querySelector('.composer-card') || composer;
    const width = Math.round(target.getBoundingClientRect().width);
    if (width > 0) {
      const value = `${width}px`;
      if (statsShell.style.getPropertyValue('--kw-stats-expanded-w') !== value) {
        statsShell.style.setProperty('--kw-stats-expanded-w', value);
      }
      return width;
    }
    return 0;
  }

  function requestStatsBodyRender() {
    if (!statsUi || !statsUi.els) return;
    if (statsToggleAnim || statsRangeAnim) {
      statsUi.pendingRender = true;
      return;
    }
    renderStatsBody();
  }

  function cancelStatsRangeAnimation(discardDom = false) {
    const anim = statsRangeAnim;
    if (!anim) return;
    statsRangeAnim = null;
    if (anim.frame) window.cancelAnimationFrame(anim.frame);
    anim.frame = 0;
    if (anim.ghost) anim.ghost.remove();
    if (statsShell) statsShell.classList.remove('is-reranging');
    if (anim.cells) {
      for (const cell of anim.cells) {
        if (!cell) continue;
        cell.classList.remove('kw-stat-viz-enter');
        cell.style.removeProperty('animation-delay');
      }
    }
    if (anim.heatmap) {
      anim.heatmap.style.removeProperty('opacity');
      anim.heatmap.style.removeProperty('transform');
    }
    if (!discardDom && anim.sweepHeatBox) {
      resetHeatBoxCells(anim.sweepHeatBox);
    }
    if (!discardDom && anim.stage && anim.stage.parentNode) {
      if (anim.heatmap && anim.heatmap.parentNode === anim.stage) {
        anim.heatmap.style.removeProperty('margin-top');
        anim.stage.parentNode.replaceChild(anim.heatmap, anim.stage);
      } else {
        anim.stage.remove();
      }
    }
  }

  function finishStatsRangeAnimation(anim) {
    if (statsRangeAnim !== anim) return;
    const pending = Boolean(statsUi && statsUi.pendingRender);
    const sweepBox = anim.sweepHeatBox || null;
    if (statsUi) statsUi.pendingRender = false;
    cancelStatsRangeAnimation(false);
    if (pending && statsUi && !statsToggleAnim) {
      renderStatsBody();
    } else if (sweepBox && sweepBox.isConnected) {
      startStatsHeatSweep(sweepBox, 'reveal');
    }
  }

  function startStatsRangeSwitch(value) {
    if (!statsUi || statsUi.range === value) return;
    if (statsRangeAnim) cancelStatsRangeAnimation(false);
    cancelStatsHeatSweep(true);
    const oldHeatmap =
      statsUi.els && statsUi.els.card ? statsUi.els.card.querySelector('.kw-stat-viz') : null;
    const oldRect = oldHeatmap ? oldHeatmap.getBoundingClientRect() : null;
    const canAnimate = Boolean(
      statsUi.tab === 'overview' &&
        !statsToggleAnim &&
        statsShell &&
        statsShell.isConnected &&
        oldHeatmap &&
        oldRect &&
        oldRect.width > 0 &&
        oldRect.height > 0
    );
    statsUi.projectMenuOpen = false;
    if (!canAnimate) {
      statsUi.range = value;
      renderStatsBody();
      return;
    }
    hideStatsHeatTip();
    closeStatsDayPop();
    const ghost = oldHeatmap.cloneNode(true);
    for (const c of ghost.querySelectorAll('canvas')) c.remove();
    ghost.classList.add('kw-stat-viz-ghost');
    ghost.setAttribute('aria-hidden', 'true');
    ghost.style.left = `${oldRect.left}px`;
    ghost.style.top = `${oldRect.top}px`;
    ghost.style.width = `${oldRect.width}px`;
    ghost.style.height = `${oldRect.height}px`;
    for (const node of ghost.querySelectorAll('button')) node.tabIndex = -1;
    document.body.appendChild(ghost);
    statsUi.range = value;
    statsUi.pendingRender = false;
    if (value === 'all') statsUi.heatSweepSig = '__defer__';
    renderStatsBody();
    if (!statsUi || !statsUi.els || !statsUi.els.card) {
      ghost.remove();
      return;
    }
    const newHeatmap = statsUi.els.card.querySelector('.kw-stat-viz');
    if (!newHeatmap || !newHeatmap.parentNode) {
      ghost.remove();
      return;
    }
    const newRect = newHeatmap.getBoundingClientRect();
    if (!(newRect.height > 0)) {
      ghost.remove();
      return;
    }
    const heatMarginTop = parseFloat(getComputedStyle(newHeatmap).marginTop) || 0;
    const stage = statsEl('div', 'kw-stat-viz-stage');
    const parent = newHeatmap.parentNode;
    parent.insertBefore(stage, newHeatmap);
    stage.appendChild(newHeatmap);
    stage.style.marginTop = `${heatMarginTop}px`;
    newHeatmap.style.marginTop = '0px';
    const fromHeight = oldRect.height;
    const toHeight = newRect.height;
    stage.style.height = `${fromHeight}px`;
    if (statsShell) statsShell.classList.add('is-reranging');
    const isCalendar = newHeatmap.dataset.layout === 'calendar';
    const cells = isCalendar
      ? []
      : Array.from(newHeatmap.querySelectorAll('.kw-stat-bar-col'));
    const maxDelay = 90;
    const stepDelay = cells.length > 1 ? maxDelay / (cells.length - 1) : 0;
    cells.forEach((cell, index) => {
      cell.style.animationDelay = `${(index * stepDelay).toFixed(1)}ms`;
      cell.classList.add('kw-stat-viz-enter');
    });
    const anim = {
      frame: 0,
      ghost,
      stage,
      heatmap: newHeatmap,
      sweepHeatBox: isCalendar ? newHeatmap : null,
      cells,
      fromHeight,
      toHeight,
      startedAt: 0,
    };
    statsRangeAnim = anim;
    const duration = 320;
    const tick = (now) => {
      if (statsRangeAnim !== anim) return;
      if (!anim.startedAt) anim.startedAt = now;
      const t = Math.max(0, Math.min(1, (now - anim.startedAt) / duration));
      const eased = 1 - Math.pow(1 - t, 3);
      if (stage.isConnected) {
        const height = fromHeight + (toHeight - fromHeight) * eased;
        stage.style.height = `${Math.max(0, height).toFixed(2)}px`;
      }
      if (ghost.isConnected) {
        ghost.style.opacity = Math.max(0, 1 - eased).toFixed(3);
        ghost.style.transform = `scale(${(1 - 0.02 * eased).toFixed(4)})`;
      }
      if (t < 1) {
        anim.frame = window.requestAnimationFrame(tick);
      } else {
        anim.frame = 0;
        finishStatsRangeAnimation(anim);
      }
    };
    anim.frame = window.requestAnimationFrame(tick);
  }

  function measureStatsNaturalHeight(widthOverride, padOverride) {
    if (!statsShell) return 0;
    const card = statsUi && statsUi.els && statsUi.els.card;
    const prevShellHeight = statsShell.style.height;
    const prevCardHeight = card ? card.style.height : '';
    const prevMaxWidth = statsShell.style.maxWidth;
    const prevPadLeft = statsShell.style.paddingLeft;
    const prevPadRight = statsShell.style.paddingRight;
    if (widthOverride !== undefined) {
      statsShell.style.maxWidth = `${widthOverride}px`;
      statsShell.style.paddingLeft = `${padOverride}px`;
      statsShell.style.paddingRight = `${padOverride}px`;
    }
    statsShell.style.height = 'auto';
    if (card) card.style.height = 'auto';
    const height = statsShell.getBoundingClientRect().height;
    if (card) card.style.height = prevCardHeight;
    statsShell.style.height = prevShellHeight;
    statsShell.style.maxWidth = prevMaxWidth;
    statsShell.style.paddingLeft = prevPadLeft;
    statsShell.style.paddingRight = prevPadRight;
    return height;
  }

  function captureStatsFlipRects() {
    const map = new Map();
    if (!statsUi || !statsUi.els || !statsUi.els.card) return map;
    for (const el of statsUi.els.card.querySelectorAll('[data-kw-flip]')) {
      const key = el.getAttribute('data-kw-flip');
      if (!key || map.has(key)) continue;
      map.set(key, el.getBoundingClientRect());
    }
    return map;
  }

  function prepareStatsFlip(firstRects, state, skipKeys) {
    state.flips = [];
    if (!statsUi || !statsUi.els || !statsUi.els.card) return;
    for (const el of statsUi.els.card.querySelectorAll('[data-kw-flip]')) {
      const key = el.getAttribute('data-kw-flip');
      if (!key || (skipKeys && skipKeys.has(key))) continue;
      const first = firstRects.get(key);
      if (!first) continue;
      const last = el.getBoundingClientRect();
      const dx = first.left - last.left;
      const dy = first.top - last.top;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) continue;
      el.classList.add('kw-stat-flip-active');
      el.style.transform = `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px)`;
      state.flips.push({ el, dx, dy });
    }
  }

  function applyStatsFlipProgress(state, eased) {
    if (!state.flips) return;
    const remaining = 1 - eased;
    for (const item of state.flips) {
      if (!item.el || !item.el.isConnected) continue;
      item.el.style.transform = `translate(${(item.dx * remaining).toFixed(2)}px, ${(item.dy * remaining).toFixed(2)}px)`;
    }
  }

  function runStatsFrameLoop(state, token, duration, onFrame) {
    return new Promise((resolve) => {
      if (statsToggleAnim !== state || token !== statsToggleToken) {
        resolve(false);
        return;
      }
      state.resolve = resolve;
      const start = performance.now();
      const step = (now) => {
        if (statsToggleAnim !== state || token !== statsToggleToken) {
          resolve(false);
          return;
        }
        const t = Math.max(0, Math.min(1, (now - start) / duration));
        const eased = 1 - Math.pow(1 - t, 3);
        onFrame(t, eased);
        if (t < 1) {
          state.frame = window.requestAnimationFrame(step);
        } else {
          state.frame = 0;
          state.resolve = null;
          resolve(true);
        }
      };
      state.frame = window.requestAnimationFrame(step);
    });
  }

  function cleanupStatsMorph(state) {
    if (statsShell) {
      statsShell.classList.remove('is-morphing');
      statsShell.style.removeProperty('height');
    }
    if (state && state.split) {
      state.split.style.removeProperty('grid-template-columns');
      state.split.style.removeProperty('column-gap');
      state.split = null;
      state.splitParams = null;
    }
    if (state && state.wrapper) {
      state.wrapper.style.removeProperty('width');
      state.wrapper.style.removeProperty('transform');
      state.wrapper = null;
      state.wrapperAnim = null;
    }
    if (state && state.ghost) {
      state.ghost.remove();
      state.ghost = null;
    }
    if (state && state.animations) {
      for (const anim of state.animations) {
        try {
          anim.cancel();
        } catch {
          // ignore
        }
      }
      state.animations = [];
    }
    if (state && state.timers) {
      for (const timer of state.timers) window.clearTimeout(timer);
      state.timers = [];
    }
    if (state && state.flips) {
      for (const item of state.flips) {
        if (item.el) {
          item.el.style.removeProperty('transform');
          void item.el.offsetWidth;
          item.el.classList.remove('kw-stat-flip-active');
        }
      }
      state.flips = [];
    }
    if (state && state.side) {
      state.side.style.removeProperty('opacity');
      state.side.style.removeProperty('transform');
      state.side = null;
      state.sideDy = 0;
    }
    if (statsUi && statsUi.els && statsUi.els.card) {
      for (const el of statsUi.els.card.querySelectorAll('.kw-stat-flip-active')) {
        el.style.removeProperty('transform');
        void el.offsetWidth;
        el.classList.remove('kw-stat-flip-active');
      }
    }
  }

  function finalizeStatsToggle(state) {
    cleanupStatsMorph(state);
    if (statsShell) {
      statsShell.classList.remove('is-stretching');
      statsShell.style.removeProperty('max-width');
      statsShell.style.removeProperty('height');
      statsShell.style.removeProperty('padding-left');
      statsShell.style.removeProperty('padding-right');
    }
  }

  function cancelStatsToggleAnimation() {
    const state = statsToggleAnim;
    if (!state) return;
    statsToggleAnim = null;
    statsToggleToken += 1;
    if (state.frame) window.cancelAnimationFrame(state.frame);
    const resolve = state.resolve;
    state.resolve = null;
    finalizeStatsToggle(state);
    if (resolve) resolve(false);
  }

  async function runStatsStretchPhase(state, token, expanding) {
    if (!statsShell) return false;
    const wrap = statsShell.parentElement;
    const style = getComputedStyle(statsShell);
    const rect = statsShell.getBoundingClientRect();
    const wrapWidth = wrap ? wrap.getBoundingClientRect().width : window.innerWidth;
    const composerWidth = syncStatsComposerWidth();
    const fromWidth = Math.max(0, rect.width);
    const fromPadLeft = parseFloat(style.paddingLeft) || 0;
    const fromPadRight = parseFloat(style.paddingRight) || 0;
    const toWidth = expanding
      ? Math.min(wrapWidth, composerWidth > 0 ? composerWidth : wrapWidth)
      : Math.min(wrapWidth, 560);
    const toPad = expanding ? 0 : 14;
    statsShell.classList.add('is-stretching');
    statsShell.style.height = 'auto';
    statsShell.style.maxWidth = `${fromWidth}px`;
    statsShell.style.paddingLeft = `${fromPadLeft}px`;
    statsShell.style.paddingRight = `${fromPadRight}px`;
    const ok = await runStatsFrameLoop(state, token, 260, (_t, eased) => {
      const width = fromWidth + (toWidth - fromWidth) * eased;
      const padLeft = fromPadLeft + (toPad - fromPadLeft) * eased;
      const padRight = fromPadRight + (toPad - fromPadRight) * eased;
      statsShell.style.maxWidth = `${width.toFixed(2)}px`;
      statsShell.style.paddingLeft = `${padLeft.toFixed(2)}px`;
      statsShell.style.paddingRight = `${padRight.toFixed(2)}px`;
    });
    if (!ok) return false;
    statsShell.classList.remove('is-stretching');
    statsShell.style.maxWidth = `${toWidth}px`;
    statsShell.style.paddingLeft = `${toPad}px`;
    statsShell.style.paddingRight = `${toPad}px`;
    return true;
  }

  async function runStatsExpandMorphPhase(state, token) {
    if (!statsShell || !statsUi) return false;
    const tab = statsUi.tab;
    const firstRects = captureStatsFlipRects();
    const fromHeight = statsShell.getBoundingClientRect().height;
    statsShell.classList.add('is-morphing');
    statsUi.expanded = true;
    statsShell.classList.toggle('is-expanded', true);
    renderStatsBody();
    if (!statsShell || !statsUi || !statsUi.els || !statsUi.els.card) return false;
    const card = statsUi.els.card;
    const toHeight = measureStatsNaturalHeight();
    statsShell.style.height = `${fromHeight}px`;
    const duration = 300;
    let splitParams = null;
    let mainDy = 0;
    if (tab === 'overview') {
      const oldMain = firstRects.get('overview-main');
      const newMain = card.querySelector('.kw-stat-overview-main');
      if (oldMain && newMain) mainDy = oldMain.top - newMain.getBoundingClientRect().top;
      const split = card.querySelector('.kw-stat-expanded-split');
      const aside = card.querySelector('.kw-stat-side');
      if (aside) {
        aside.style.opacity = '0';
        aside.style.transform = `translate(16px, ${mainDy.toFixed(2)}px)`;
        state.side = aside;
        state.sideDy = mainDy;
      }
      if (split) {
        const splitRect = split.getBoundingClientRect();
        const splitStyle = getComputedStyle(split);
        const cols = splitStyle.gridTemplateColumns
          .split(' ')
          .map((value) => parseFloat(value))
          .filter((value) => Number.isFinite(value));
        if (cols.length === 2 && cols[1] > 10) {
          const gapFinal = parseFloat(splitStyle.columnGap) || 14;
          const sideFinal = cols[1];
          const splitWidth = splitRect.width;
          const leftFinal = Math.max(0, splitWidth - sideFinal - gapFinal);
          splitParams = { split, splitWidth, leftFinal, sideFinal, gapFinal };
          state.split = split;
          state.splitParams = splitParams;
          split.style.gridTemplateColumns = `${splitWidth}px 0px`;
          split.style.columnGap = '0px';
        }
      }
    }
    prepareStatsFlip(firstRects, state);
    const ok = await runStatsFrameLoop(state, token, duration, (_t, eased) => {
      const height = fromHeight + (toHeight - fromHeight) * eased;
      statsShell.style.height = `${Math.max(0, height).toFixed(2)}px`;
      if (splitParams) {
        const left = splitParams.splitWidth + (splitParams.leftFinal - splitParams.splitWidth) * eased;
        const side = splitParams.sideFinal * eased;
        const gap = splitParams.gapFinal * eased;
        splitParams.split.style.gridTemplateColumns = `${left.toFixed(2)}px ${side.toFixed(2)}px`;
        splitParams.split.style.columnGap = `${gap.toFixed(2)}px`;
      }
      applyStatsFlipProgress(state, eased);
      if (state.side) {
        state.side.style.opacity = eased.toFixed(3);
        state.side.style.transform = `translate(${(16 * (1 - eased)).toFixed(2)}px, ${(state.sideDy * (1 - eased)).toFixed(2)}px)`;
      }
    });
    if (!ok) return false;
    cleanupStatsMorph(state);
    return true;
  }

  async function runStatsCollapseMorphPhase(state, token) {
    if (!statsShell || !statsUi) return false;
    const tab = statsUi.tab;
    const oldCard = statsUi.els.card;
    const firstRects = captureStatsFlipRects();
    const oldRect = statsShell.getBoundingClientRect();
    const style = getComputedStyle(statsShell);
    const fromWidth = oldRect.width;
    const fromHeight = oldRect.height;
    const fromPadLeft = parseFloat(style.paddingLeft) || 0;
    const fromPadRight = parseFloat(style.paddingRight) || 0;
    const oldMainRect = firstRects.get('overview-main') || null;
    const oldSide = oldCard.querySelector('.kw-stat-side');
    if (oldSide) {
      const sr = oldSide.getBoundingClientRect();
      const ghost = oldSide.cloneNode(true);
      ghost.classList.add('kw-stat-side-ghost');
      ghost.setAttribute('aria-hidden', 'true');
      ghost.style.left = `${sr.left}px`;
      ghost.style.top = `${sr.top}px`;
      ghost.style.width = `${sr.width}px`;
      ghost.style.height = `${sr.height}px`;
      for (const node of ghost.querySelectorAll('button, a, input, [tabindex]')) {
        node.tabIndex = -1;
      }
      ghost.style.opacity = '1';
      ghost.style.transform = 'translateX(0px)';
      document.body.appendChild(ghost);
      state.ghost = ghost;
    }
    statsShell.style.maxWidth = `${fromWidth}px`;
    statsShell.style.paddingLeft = `${fromPadLeft}px`;
    statsShell.style.paddingRight = `${fromPadRight}px`;
    statsShell.style.height = `${fromHeight}px`;
    statsShell.classList.add('is-morphing');
    statsUi.expanded = false;
    statsShell.classList.toggle('is-expanded', false);
    renderStatsBody();
    if (!statsShell || !statsUi || !statsUi.els || !statsUi.els.card) return false;
    const newCard = statsUi.els.card;
    const toHeight = measureStatsNaturalHeight();
    statsShell.style.height = `${fromHeight}px`;
    const duration = 300;
    const skipKeys = new Set();
    if (tab === 'overview' && oldMainRect) {
      const newMain = newCard.querySelector('.kw-stat-overview-main');
      if (newMain) {
        const fullRect = newMain.getBoundingClientRect();
        const fullWidth = fullRect.width;
        const newTop = fullRect.top;
        const oldWidth = oldMainRect.width;
        const dy = oldMainRect.top - newTop;
        newMain.style.width = `${oldWidth}px`;
        newMain.style.transform = `translateY(${dy.toFixed(2)}px)`;
        state.wrapper = newMain;
        state.wrapperAnim = { fromWidth: oldWidth, toWidth: fullWidth, fromY: dy };
        skipKeys.add('overview-main');
      }
    }
    prepareStatsFlip(firstRects, state, skipKeys);
    const ok = await runStatsFrameLoop(state, token, duration, (_t, eased) => {
      const height = fromHeight + (toHeight - fromHeight) * eased;
      statsShell.style.height = `${Math.max(0, height).toFixed(2)}px`;
      if (state.wrapper && state.wrapperAnim) {
        const wa = state.wrapperAnim;
        const width = wa.fromWidth + (wa.toWidth - wa.fromWidth) * eased;
        const y = wa.fromY * (1 - eased);
        state.wrapper.style.width = `${width.toFixed(2)}px`;
        state.wrapper.style.transform = `translateY(${y.toFixed(2)}px)`;
      }
      applyStatsFlipProgress(state, eased);
      if (state.ghost) {
        state.ghost.style.opacity = (1 - eased).toFixed(3);
        state.ghost.style.transform = `translateX(${(18 * eased).toFixed(2)}px)`;
      }
    });
    if (!ok) return false;
    cleanupStatsMorph(state);
    return true;
  }

  function finishStatsToggle(state) {
    if (statsToggleAnim !== state) return;
    statsToggleAnim = null;
    const pending = Boolean(statsUi && statsUi.pendingRender);
    if (statsUi) statsUi.pendingRender = false;
    if (pending) requestStatsBodyRender();
  }

  async function toggleStatsExpanded() {
    if (!statsUi || statsToggleAnim) return;
    if (statsRangeAnim) cancelStatsRangeAnimation(false);
    cancelStatsHeatSweep(true);
    hideStatsHeatTip();
    closeStatsDayPop();
    const expanding = !statsUi.expanded;
    if (!statsShell) {
      statsUi.expanded = expanding;
      renderStatsBody();
      return;
    }
    const tab = statsUi.tab;
    const state = {
      frame: 0,
      resolve: null,
      animations: [],
      timers: [],
      ghost: null,
      wrapper: null,
      wrapperAnim: null,
      split: null,
      splitParams: null,
      flips: [],
      side: null,
      sideDy: 0,
    };
    statsToggleToken += 1;
    const token = statsToggleToken;
    statsToggleAnim = state;
    if (
      expanding &&
      tab === 'overview' &&
      (statsUi.quotaStatus === 'idle' ||
        (statsUi.quotaStatus === 'ok' && Date.now() - statsUi.quotaAt > 60_000))
    ) {
      // Warm the quota while the width stretches so the sidebar is ready for the morph.
      loadQuota(false);
    }
    if (tab === 'quota') {
      const ok = await runStatsStretchPhase(state, token, expanding);
      if (!ok || statsToggleAnim !== state) return;
      statsUi.expanded = expanding;
      statsShell.classList.toggle('is-expanded', expanding);
      renderStatsBody();
      finalizeStatsToggle(state);
      finishStatsToggle(state);
      return;
    }
    if (expanding) {
      let ok = await runStatsStretchPhase(state, token, true);
      if (!ok) return;
      ok = await runStatsExpandMorphPhase(state, token);
      if (!ok) return;
    } else {
      let ok = await runStatsCollapseMorphPhase(state, token);
      if (!ok) return;
      ok = await runStatsStretchPhase(state, token, false);
      if (!ok) return;
    }
    finalizeStatsToggle(state);
    finishStatsToggle(state);
  }

  function applyStatsWidth() {
    syncStatsComposerWidth();
    if (!statsShell) return;
    if (statsToggleAnim) return;
    statsShell.classList.toggle('is-expanded', Boolean(statsUi && statsUi.expanded));
  }

  function statsExpandButton() {
    const button = statsEl('button', 'kw-stat-icon-btn');
    button.dataset.kwFlip = 'expand-toggle';
    button.type = 'button';
    button.title = statsUi.expanded ? '收起统计面板' : '展开统计面板';
    button.setAttribute('aria-label', button.title);
    button.setAttribute('aria-pressed', String(Boolean(statsUi.expanded)));
    button.appendChild(statsIcon('expand', 14));
    button.addEventListener('click', () => {
      if (!statsUi) return;
      toggleStatsExpanded();
    });
    return button;
  }

  function buildStatsFilters(withExpand = false) {
    const row = statsEl('div', 'kw-stat-filters');
    if (!statsUi) return row;
    const data = statsUi.data;
    const counts = new Map();
    for (const session of (data && data.sessions) || []) {
      counts.set(session.project, (counts.get(session.project) || 0) + 1);
    }
    const projects = (data && data.projects) || [];
    const options = [
      { id: 'all', name: '全部项目', count: (data && data.sessions ? data.sessions.length : 0) },
      ...projects.map((project) => ({
        id: project.id,
        name: project.name || '未命名项目',
        count: counts.get(project.id) || 0,
      })),
    ];

    const select = statsEl('div', 'kw-stat-select');
    select.dataset.kwFlip = 'filters-project';
    if (statsUi.projectMenuOpen) select.classList.add('is-open');
    const trigger = statsEl('button', 'kw-stat-select-btn');
    trigger.type = 'button';
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', String(Boolean(statsUi.projectMenuOpen)));
    const label = statsEl('span', 'kw-stat-select-label', statsProjectName(statsUi.project));
    label.title = label.textContent;
    trigger.appendChild(label);
    trigger.appendChild(statsIcon('chevron', 13));

    const menu = statsEl('div', 'kw-stat-menu');
    menu.setAttribute('role', 'listbox');
    menu.setAttribute('aria-label', '按项目筛选');
    menu.hidden = !statsUi.projectMenuOpen;
    for (const option of options) {
      const item = statsEl('button', 'kw-stat-menu-item');
      item.type = 'button';
      item.setAttribute('role', 'option');
      item.setAttribute('aria-selected', String(option.id === statsUi.project));
      if (option.id === statsUi.project) item.classList.add('is-on');
      item.appendChild(statsEl('span', '', option.name));
      item.appendChild(statsEl('small', '', String(option.count)));
      item.title = option.name;
      item.addEventListener('click', () => {
        if (!statsUi) return;
        statsUi.project = option.id;
        statsUi.projectMenuOpen = false;
        renderStatsBody();
      });
      menu.appendChild(item);
    }
    trigger.addEventListener('click', (event) => {
      event.stopPropagation();
      if (!statsUi) return;
      statsUi.projectMenuOpen = !statsUi.projectMenuOpen;
      select.classList.toggle('is-open', statsUi.projectMenuOpen);
      menu.hidden = !statsUi.projectMenuOpen;
      trigger.setAttribute('aria-expanded', String(statsUi.projectMenuOpen));
    });
    select.append(trigger, menu);
    statsUi.selectEl = select;
    statsUi.triggerEl = trigger;
    statsUi.menuEl = menu;
    row.appendChild(select);

    const hist = statsEl('button', 'kw-stat-chip');
    hist.dataset.kwFlip = 'filters-history';
    hist.type = 'button';
    hist.setAttribute('aria-pressed', String(Boolean(statsUi.includeHistory)));
    hist.title = '包含已归档的历史会话';
    hist.append(statsIcon('branch', 13), statsEl('span', '', '含历史'));
    hist.addEventListener('click', () => {
      if (!statsUi) return;
      statsUi.includeHistory = !statsUi.includeHistory;
      renderStatsBody();
    });
    row.appendChild(hist);

    const rangeSeg = statsSegmented(
      'kw-stat-range',
      [
        { value: 'all', label: '全部' },
        { value: '30d', label: '30天' },
        { value: '7d', label: '7天' },
      ],
      statsUi.range,
      (value) => {
        if (!statsUi) return;
        startStatsRangeSwitch(value);
      }
    );
    rangeSeg.seg.dataset.kwFlip = 'filters-range';
    row.appendChild(rangeSeg.seg);

    if (withExpand) row.appendChild(statsExpandButton());
    return row;
  }

  function computeStatsView(ui) {
    const data = ui.data;
    const today = statsLocalDay(new Date());
    const cutoff = statsRangeCutoff(ui.range, today);
    const pricingModels =
      data && data.pricing && data.pricing.models && typeof data.pricing.models === 'object'
        ? data.pricing.models
        : {};
    const view = {
      data,
      today,
      cutoff,
      range: ui.range === '7d' || ui.range === '30d' ? ui.range : 'all',
      daily: new Map(),
      modelMap: new Map(),
      modelRows: [],
      modelColors: new Map(),
      pricing: data && data.pricing ? data.pricing : null,
      hasPricing: Object.keys(pricingModels).length > 0,
      totalInput: 0,
      totalOutput: 0,
      totalCache: 0,
      totalTokens: 0,
      totalCost: 0,
      pricedTokens: 0,
      unpricedTokens: 0,
      unpricedModels: [],
      unpricedSet: new Set(),
      totalModels: 0,
      pricedModels: 0,
      totalMessages: 0,
      mainTokens: 0,
      subTokens: 0,
      mainPct: 0,
      subPct: 0,
      cacheHit: 0,
      activeDays: 0,
      mostUsed: null,
      currentSessions: 0,
      historySessions: 0,
      sessionCount: 0,
    };
    if (!data) return view;

    const projectIds =
      ui.project === 'all' ? (data.projects || []).map((item) => item.id) : [ui.project];
    for (const projectId of projectIds) {
      const scope = data.buckets && data.buckets[projectId];
      if (!scope) continue;
      for (const flag of ['current', 'history']) {
        if (flag === 'history' && !ui.includeHistory) continue;
        const days = scope[flag];
        if (!days) continue;
        for (const [day, bucket] of Object.entries(days)) {
          if (!bucket || (cutoff && day < cutoff)) continue;
          const messages = Math.max(0, Number(bucket.messages) || 0);
          const mainTokens = Math.max(0, Number(bucket.mainTokens) || 0);
          const subTokens = Math.max(0, Number(bucket.subTokens) || 0);
          let dayData = view.daily.get(day);
          if (!dayData) {
            dayData = {
              models: {},
              messages: 0,
              mainTokens: 0,
              subTokens: 0,
              total: 0,
              cost: 0,
              pricedTokens: 0,
            };
            view.daily.set(day, dayData);
          }
          dayData.messages += messages;
          dayData.mainTokens += mainTokens;
          dayData.subTokens += subTokens;
          view.totalMessages += messages;
          view.mainTokens += mainTokens;
          view.subTokens += subTokens;
          for (const [model, values] of Object.entries(bucket.models || {})) {
            if (!Array.isArray(values)) continue;
            const input = Math.max(0, Number(values[0]) || 0);
            const output = Math.max(0, Number(values[1]) || 0);
            const cache = Math.max(0, Number(values[2]) || 0);
            const cacheWrite = Math.max(0, Number(values[3]) || 0);
            const total = input + output;
            const price = pricingModels[model] || null;
            const cost = price
              ? statsUsageCost({ input, output, cacheRead: cache, cacheWrite }, price)
              : 0;
            dayData.total += total;
            dayData.cost += cost;
            if (price) dayData.pricedTokens += total;
            const dayModel = dayData.models[model] || [0, 0, 0, 0];
            dayModel[0] += input;
            dayModel[1] += output;
            dayModel[2] += cache;
            dayModel[3] += cacheWrite;
            dayData.models[model] = dayModel;
            const modelEntry =
              view.modelMap.get(model) || {
                model,
                input: 0,
                output: 0,
                cacheRead: 0,
                cacheWrite: 0,
                cost: 0,
                price: null,
                priced: false,
              };
            modelEntry.input += input;
            modelEntry.output += output;
            modelEntry.cacheRead += cache;
            modelEntry.cacheWrite += cacheWrite;
            if (price) {
              modelEntry.price = price;
              modelEntry.priced = true;
              modelEntry.cost += cost;
              view.pricedTokens += total;
              view.totalCost += cost;
            } else {
              view.unpricedTokens += total;
              view.unpricedSet.add(model);
            }
            view.modelMap.set(model, modelEntry);
            view.totalInput += input;
            view.totalOutput += output;
            view.totalCache += cache;
          }
        }
      }
    }

    for (const session of data.sessions || []) {
      if (ui.project !== 'all' && session.project !== ui.project) continue;
      if (cutoff) {
        const days = Array.isArray(session.days) ? session.days : [];
        if (!days.some((day) => day >= cutoff)) continue;
      }
      if (session.archived) view.historySessions += 1;
      else view.currentSessions += 1;
    }
    view.sessionCount = ui.includeHistory
      ? view.currentSessions + view.historySessions
      : view.currentSessions;
    view.totalTokens = view.totalInput + view.totalOutput;
    view.cacheHit = view.totalInput > 0 ? view.totalCache / view.totalInput : 0;
    view.activeDays = view.daily.size;
    view.mainPct =
      view.totalTokens > 0 ? Math.round((view.mainTokens / view.totalTokens) * 100) : 0;
    view.subPct = view.totalTokens > 0 ? Math.max(0, 100 - view.mainPct) : 0;
    view.unpricedModels = [...view.unpricedSet];
    delete view.unpricedSet;

    const rows = [...view.modelMap.values()]
      .map((entry) => {
        const total = entry.input + entry.output;
        return {
          ...entry,
          total,
          cacheHit: entry.input > 0 ? entry.cacheRead / entry.input : 0,
        };
      })
      .sort((a, b) => b.total - a.total);
    const modelTokenTotal = rows.reduce((sum, item) => sum + item.total, 0);
    rows.forEach((item, index) => {
      item.index = index;
      item.color = STATS_PALETTE[index % STATS_PALETTE.length];
      item.pct = modelTokenTotal > 0 ? item.total / modelTokenTotal : 0;
    });
    view.modelRows = rows;
    view.modelColors = new Map(rows.map((item) => [item.model, item.color]));
    view.mostUsed = rows[0] || null;
    view.totalModels = rows.length;
    view.pricedModels = rows.filter((item) => item.price).length;
    return view;
  }

  function statsCell(label, value, hint, title) {
    const cell = statsEl('div', 'kw-stat-cell');
    cell.appendChild(statsEl('div', 'kw-stat-cell-label', label));
    const valueEl = statsEl('div', 'kw-stat-cell-value', value);
    if (title) valueEl.title = title;
    cell.appendChild(valueEl);
    if (hint) cell.appendChild(statsEl('div', 'kw-stat-cell-hint', hint));
    return cell;
  }

  function buildStatsHeatmap(view) {
    const todayDay = view.today || statsLocalDay(new Date());
    const todayDate = statsParseDay(todayDay);
    const dow = (todayDate.getDay() + 6) % 7;
    const startDate = new Date(
      todayDate.getFullYear(),
      todayDate.getMonth(),
      todayDate.getDate() - ((STATS_HEAT_WEEKS - 1) * 7 + dow),
      12
    );
    const items = [];
    for (let col = 0; col < STATS_HEAT_WEEKS; col += 1) {
      for (let row = 0; row < 7; row += 1) {
        const date = new Date(
          startDate.getFullYear(),
          startDate.getMonth(),
          startDate.getDate() + col * 7 + row,
          12
        );
        const day = statsLocalDay(date);
        const dayData = view.daily.get(day);
        const tokens = dayData ? dayData.total : 0;
        items.push({
          col,
          row,
          day,
          date,
          dayData,
          tokens,
          cost: dayData ? dayData.cost || 0 : 0,
          pricedTokens: dayData ? dayData.pricedTokens || 0 : 0,
        });
      }
    }

    let maxDay = 0;
    let peakItem = null;
    let totalWindowTokens = 0;
    const activeItems = [];
    const weekdaySums = new Array(7).fill(0);
    const weekdayCounts = new Array(7).fill(0);
    const weekSums = new Array(STATS_HEAT_WEEKS).fill(0);
    const weekCounts = new Array(STATS_HEAT_WEEKS).fill(0);

    for (const item of items) {
      if (item.tokens > 0) {
        totalWindowTokens += item.tokens;
        activeItems.push(item);
        weekdaySums[item.row] += item.tokens;
        weekdayCounts[item.row] += 1;
        weekSums[item.col] += item.tokens;
        weekCounts[item.col] += 1;
        if (item.tokens > maxDay) {
          maxDay = item.tokens;
          peakItem = item;
        }
      }
    }

    const avgActive = activeItems.length > 0 ? totalWindowTokens / activeItems.length : 0;
    const weekdayAvgs = weekdaySums.map((sum, idx) =>
      weekdayCounts[idx] > 0 ? sum / weekdayCounts[idx] : 0
    );
    const weekAvgs = weekSums.map((sum, idx) =>
      weekCounts[idx] > 0 ? sum / weekCounts[idx] : 0
    );

    const weekdayRanks = new Array(7).fill(0);
    weekdayAvgs
      .map((val, idx) => ({ val, idx }))
      .filter((entry) => entry.val > 0)
      .sort((a, b) => b.val - a.val)
      .forEach((entry, rank) => {
        weekdayRanks[entry.idx] = rank + 1;
      });

    const weekRankEntries = weekAvgs
      .map((val, idx) => ({ val, idx }))
      .filter((entry) => entry.val > 0)
      .sort((a, b) => b.val - a.val);
    const activeWeekCount = weekRankEntries.length;
    const weekRanks = new Array(STATS_HEAT_WEEKS).fill(0);
    weekRankEntries.forEach((entry, rank) => {
      weekRanks[entry.idx] = rank + 1;
    });

    const overallRankMap = new Map();
    [...activeItems]
      .sort((a, b) => b.tokens - a.tokens)
      .forEach((entry, idx) => {
        overallRankMap.set(entry.day, idx + 1);
      });

    const themeKey = heatThemeKey(state.heatmapTheme);
    const theme = getHeatThemeData(themeKey);
    if (statsUi) statsUi.renderedHeatTheme = themeKey;

    const box = statsEl('div', 'kw-stat-heat-box kw-stat-viz');
    box.dataset.range = 'all';
    box.dataset.layout = 'calendar';
    box.dataset.theme = themeKey;
    applyHeatThemeVars(box, themeKey);

    const finalPeakText = peakItem
      ? `${peakItem.date.getMonth() + 1}月${peakItem.date.getDate()}日 · ${statsFormatCompact(peakItem.tokens)}`
      : '—';

    const head = statsEl('div', 'kw-stat-heat-head');
    const titleWrap = statsEl('div', 'kw-stat-heat-title-wrap');
    titleWrap.append(
      statsEl('div', 'kw-stat-heat-title', '活跃热力图'),
      statsEl(
        'div',
        'kw-stat-heat-sub',
        activeItems.length > 0
          ? `近 30 周每日 Token 用量 · 活跃 ${statsFormatInt(activeItems.length)} 天`
          : '近 30 周每日 Token 用量分布'
      )
    );
    const peakWrap = statsEl('div', 'kw-stat-heat-peak');
    const peakLabel = statsEl('span', 'kw-stat-heat-peak-label', '峰值单日');
    const peakValEl = statsEl('span', 'kw-stat-heat-peak-val', finalPeakText);
    if (peakItem) {
      peakValEl.title = `${HEATMAP_WEEKDAY_FULL[peakItem.row]} ${statsFullDay(peakItem.day)} · ${statsFormatInt(peakItem.tokens)} tokens`;
    }
    peakWrap.append(peakLabel, peakValEl);
    head.append(titleWrap, peakWrap);
    box.appendChild(head);

    const stage = statsEl('div', 'kw-stat-heat-stage');
    const yAxis = statsEl('div', 'kw-stat-heat-y');
    yAxis.setAttribute('aria-hidden', 'true');
    for (let row = 0; row < 7; row += 1) {
      const lab = statsEl('span', 'kw-stat-heat-ylab', HEATMAP_WEEKDAYS[row]);
      lab.dataset.row = String(row);
      if (peakItem && peakItem.row === row) lab.classList.add('is-peak');
      yAxis.appendChild(lab);
    }

    const mainCol = statsEl('div', 'kw-stat-heat-main');
    const grid = statsEl('div', 'kw-stat-heatmap');
    grid.setAttribute('aria-label', '近 30 周 Token 使用热力图');

    const monthMarkers = [];
    let lastMonth = -1;
    for (let col = 0; col < STATS_HEAT_WEEKS; col += 1) {
      const colStart = items[col * 7].date;
      const month = colStart.getMonth();
      if (month !== lastMonth) {
        if (monthMarkers.length === 0 || col - monthMarkers[monthMarkers.length - 1].col >= 3) {
          monthMarkers.push({ col, label: `${month + 1}月` });
        }
        lastMonth = month;
      }
    }

    let peakMonthIdx = -1;
    if (peakItem && monthMarkers.length > 0) {
      for (let i = 0; i < monthMarkers.length; i += 1) {
        if (monthMarkers[i].col <= peakItem.col) peakMonthIdx = i;
      }
      if (peakMonthIdx < 0) peakMonthIdx = 0;
    }

    const cellNodes = [];
    for (const item of items) {
      const ratio = item.tokens > 0 && maxDay > 0 ? item.tokens / maxDay : 0;
      const level =
        ratio > 0.78 ? 5 : ratio > 0.5 ? 4 : ratio > 0.28 ? 3 : ratio > 0.12 ? 2 : ratio > 0 ? 1 : 0;
      const visual = heatCellVisual(ratio, themeKey);
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'kw-stat-heat-cell';
      cell.tabIndex = -1;
      cell.dataset.level = String(level);
      cell.dataset.day = item.day;
      cell.dataset.col = String(item.col);
      cell.dataset.row = String(item.row);
      applyHeatCellStyle(cell, visual);
      const dateLabel = `${item.date.getMonth() + 1}月${item.date.getDate()}日`;
      let tipText =
        item.tokens > 0
          ? `${dateLabel} · 已用 ${statsFormatCompact(item.tokens)} tokens`
          : `${dateLabel} · 无记录`;
      if (item.pricedTokens > 0) tipText += ` · 约 ${statsFormatUsd(item.cost)}`;
      cell.dataset.tip = tipText;
      cell.setAttribute('aria-label', tipText);
      cell._heatMeta = {
        day: item.day,
        dateLabel,
        shortLabel: `${item.date.getMonth() + 1}月${item.date.getDate()}日`,
        weekdayFull: HEATMAP_WEEKDAY_FULL[item.row],
        tokens: item.tokens,
        cost: item.cost,
        pricedTokens: item.pricedTokens,
        ratio,
        avgActive,
        weekdayAvg: weekdayAvgs[item.row],
        weekdayRank: weekdayRanks[item.row],
        weekAvg: weekAvgs[item.col],
        weekRank: weekRanks[item.col],
        activeWeekCount,
        overallRank: overallRankMap.get(item.day) || 0,
        activeDayCount: activeItems.length,
      };
      grid.appendChild(cell);
      cellNodes.push(cell);
    }

    const xAxis = statsEl('div', 'kw-stat-heat-x');
    xAxis.setAttribute('aria-hidden', 'true');
    monthMarkers.forEach((marker, idx) => {
      const lab = statsEl('span', 'kw-stat-heat-xlab', marker.label);
      lab.dataset.col = String(marker.col);
      lab.dataset.monthIdx = String(idx);
      if (idx === peakMonthIdx) lab.classList.add('is-peak');
      lab.style.left = `${((marker.col / STATS_HEAT_WEEKS) * 100).toFixed(2)}%`;
      xAxis.appendChild(lab);
    });

    mainCol.append(grid, xAxis);
    const canvas = document.createElement('canvas');
    canvas.className = 'kw-stat-heat-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    stage.append(yAxis, mainCol, canvas);
    box.appendChild(stage);

    const foot = statsEl('div', 'kw-stat-heat-foot');
    const legend = statsEl('div', 'kw-stat-heat-legend');
    legend.append(
      statsEl('span', 'kw-stat-heat-legend-min', '0'),
      statsEl('span', 'kw-stat-heat-legend-bar'),
      statsEl('span', 'kw-stat-heat-legend-max', maxDay > 0 ? statsFormatCompact(maxDay) : '峰值')
    );

    const themeTagEl = statsEl('span', 'kw-stat-heat-theme-tag', theme.label);
    themeTagEl.title = '可在 设置 → 壁纸 → 统计页面 切换热力图渐变配色';
    foot.append(legend, themeTagEl);
    box.appendChild(foot);

    box._heatData = {
      stage,
      grid,
      canvas,
      cells: cellNodes,
      peakValEl,
      themeTagEl,
      finalPeakText,
      hasData: activeItems.length > 0,
      peakRow: peakItem ? peakItem.row : -1,
      peakMonthIdx,
    };

    bindStatsHeatmapHover(grid);

    const sweepSig = `${statsUi ? statsUi.project : 'all'}|${statsUi && statsUi.includeHistory ? 1 : 0}|${activeItems.length}|${maxDay}`;
    if (
      statsUi &&
      !statsToggleAnim &&
      statsUi.heatSweepSig !== '__defer__' &&
      statsUi.heatSweepSig !== sweepSig
    ) {
      statsUi.heatSweepSig = sweepSig;
      scheduleStatsHeatReveal(box);
    } else if (statsUi && statsUi.heatSweepSig === '__defer__') {
      statsUi.heatSweepSig = sweepSig;
      for (const cell of cellNodes) {
        cell.style.opacity = '0';
        cell.style.transform = 'scale(0.84)';
      }
      peakValEl.classList.add('is-ticking');
      peakValEl.textContent = activeItems.length > 0 ? '--/-- · —' : '—';
    }

    return box;
  }

  function buildStatsDailyBars(view, range) {
    const isWeek = range === '7d';
    const count = isWeek ? 7 : 30;
    const today = view.today || statsLocalDay(new Date());
    const days = statsLastDays(today, count);
    const rows = days.map((day) => {
      const dayData = view.daily.get(day);
      const tokens = dayData ? dayData.total : 0;
      return { day, dayData, tokens };
    });
    let maxTotal = 0;
    for (const row of rows) {
      if (row.tokens > maxTotal) maxTotal = row.tokens;
    }
    const niceMax = statsNiceMax(maxTotal);
    const chart = statsEl('div', 'kw-stat-bars kw-stat-viz');
    chart.dataset.range = range;
    chart.dataset.layout = 'bars';
    chart.style.setProperty('--kw-bar-cols', String(count));
    applyHeatThemeVars(chart, state.heatmapTheme);
    chart.setAttribute('role', 'img');
    chart.setAttribute(
      'aria-label',
      isWeek ? '近 7 天每日 Token 用量柱状图' : '近 30 天每日 Token 用量柱状图'
    );
    const plot = statsEl('div', 'kw-stat-bar-plot');
    for (const row of rows) {
      const col = document.createElement('button');
      col.type = 'button';
      col.className = 'kw-stat-bar-col';
      col.tabIndex = -1;
      col.dataset.day = row.day;
      const dateLabel = statsMonthDay(row.day, today);
      let tipText =
        row.tokens > 0
          ? `${dateLabel} · 已用 ${statsFormatCompact(row.tokens)} tokens`
          : `${dateLabel} · 无记录`;
      if (row.dayData && row.dayData.pricedTokens > 0) {
        tipText += ` · 约 ${statsFormatUsd(row.dayData.cost)}`;
      }
      col.dataset.tip = tipText;
      col.setAttribute('aria-label', tipText);
      const fill = statsEl('span', 'kw-stat-bar-fill');
      if (row.tokens > 0) {
        const pct = Math.max(2, Math.min(100, (row.tokens / niceMax) * 100));
        fill.style.height = `${pct.toFixed(2)}%`;
      } else {
        fill.classList.add('is-zero');
      }
      col.appendChild(fill);
      plot.appendChild(col);
    }
    chart.appendChild(plot);
    const axis = statsEl('div', 'kw-stat-bar-axis');
    const labelIndexes = isWeek
      ? days.map((_, index) => index)
      : [0, 6, 12, 18, 24, count - 1];
    for (const index of labelIndexes) {
      if (index < 0 || index >= days.length) continue;
      const label = statsEl('span', 'kw-stat-bar-axis-label', statsShortDay(days[index]));
      if (!isWeek && index === 0) {
        label.style.left = '0';
      } else if (!isWeek && index === count - 1) {
        label.style.left = '100%';
        label.style.transform = 'translateX(-100%)';
      } else {
        label.style.left = `${(((index + 0.5) / count) * 100).toFixed(2)}%`;
        label.style.transform = 'translateX(-50%)';
      }
      axis.appendChild(label);
    }
    chart.appendChild(axis);
    bindStatsHeatmapHover(chart, '.kw-stat-bar-col');
    return chart;
  }

  function buildStatsOverviewContent() {
    const frag = document.createDocumentFragment();
    if (!statsUi.data) {
      if (statsUi.dataLoading) {
        frag.appendChild(statsStateBlock('loading', '正在读取本机会话统计…'));
      } else if (statsUi.dataError) {
        frag.appendChild(
          statsStateBlock(
            'error',
            '统计加载失败',
            statsUi.dataError,
            '重试',
            () => loadStatsData(true)
          )
        );
      } else {
        frag.appendChild(statsStateBlock('loading', '正在读取本机会话统计…'));
      }
      return frag;
    }
    const view = computeStatsView(statsUi);
    statsUi.view = view;
    const grid = statsEl('div', 'kw-stat-grid');
    grid.appendChild(
      statsCell(
        '会话数',
        statsFormatInt(view.sessionCount),
        `当前 ${statsFormatInt(view.currentSessions)} · 历史 ${statsFormatInt(view.historySessions)}`
      )
    );
    grid.appendChild(statsCell('消息数', statsFormatInt(view.totalMessages)));
    grid.appendChild(
      statsCell(
        'Token 总量',
        statsFormatCompact(view.totalTokens),
        view.totalTokens > 0
          ? `主会话 ${view.mainPct}% · 子代理 ${view.subPct}%`
          : '暂无用量'
      )
    );
    grid.appendChild(statsCell('活跃天数', statsFormatInt(view.activeDays)));
    grid.appendChild(
      statsCell(
        '缓存命中率',
        view.totalInput > 0 ? statsFormatPercent(view.cacheHit * 100, 1) : '—',
        '仅本地'
      )
    );
    grid.appendChild(
      statsCell(
        '最常用模型',
        view.mostUsed ? statsModelName(view.mostUsed.model) : '—',
        '',
        view.mostUsed ? view.mostUsed.model : ''
      )
    );
    frag.appendChild(grid);
    frag.appendChild(
      view.range === '7d' || view.range === '30d'
        ? buildStatsDailyBars(view, view.range)
        : buildStatsHeatmap(view)
    );

    const book = statsEl('div', 'kw-stat-book');
    book.append('你的 Token 用量相当于 ');
    const pickedBook = statsPickReferenceBook(
      statsUi.data && Array.isArray(statsUi.data.books) ? statsUi.data.books : STATS_BOOKS,
      view.totalTokens
    );
    if (pickedBook) {
      book.appendChild(statsEl('strong', '', statsFormatInt(pickedBook.count)));
      book.append(` 本《${pickedBook.name}》`);
      book.title = `从 ${statsFormatInt(pickedBook.totalBooks)} 本参考书中随机选择较长书目对比（每本约 ${statsFormatInt(
        pickedBook.tokens
      )} tokens，折算册数保持在较小范围）`;
    } else {
      book.append('—');
    }
    if (view.hasPricing) {
      book.append('，等价 API 价格约 ');
      const canFormat = view.totalTokens === 0 || view.pricedTokens > 0;
      const priceEl = statsEl('strong', '', canFormat ? statsFormatUsd(view.totalCost) : '—');
      const hints = [];
      if (view.pricing && view.pricing.source) hints.push(`按 ${view.pricing.source} API 标价估算`);
      if (view.pricing && view.pricing.fetchedAt) hints.push(`价格库更新于 ${view.pricing.fetchedAt}`);
      if (view.unpricedModels.length > 0) {
        hints.push(`未收录：${view.unpricedModels.map((name) => statsModelName(name)).join('、')}`);
      }
      if (hints.length > 0) priceEl.title = hints.join(' · ');
      book.appendChild(priceEl);
    }
    book.append('。');
    frag.appendChild(book);

    frag.appendChild(statsEl('div', 'kw-stat-foot', statsFootText(view)));
    return frag;
  }

  function buildStatsOverviewTab() {
    const frag = document.createDocumentFragment();
    frag.appendChild(buildStatsFilters(true));
    const main = statsEl('div', 'kw-stat-overview-main');
    main.dataset.kwFlip = 'overview-main';
    main.appendChild(buildStatsOverviewContent());
    frag.appendChild(main);
    return frag;
  }

  function buildStatsOverviewExpanded() {
    const split = statsEl('div', 'kw-stat-expanded-split');
    const main = statsEl('div', 'kw-stat-overview-main');
    main.dataset.kwFlip = 'overview-main';
    main.appendChild(buildStatsOverviewContent());
    split.append(main, buildStatsQuotaSidebar());
    statsQueueQuotaLoad();
    return split;
  }

  function statsNiceMax(maxValue) {
    if (!(maxValue > 0)) return 100;
    const rough = maxValue / 4;
    const mag = 10 ** Math.floor(Math.log10(rough));
    const norm = rough / mag;
    const step = (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10) * mag;
    return step * 4;
  }

  function statsSmoothPath(points) {
    if (!points.length) return '';
    if (points.length === 1) return `M${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
    let d = `M${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
    for (let i = 0; i < points.length - 1; i += 1) {
      const p0 = points[i - 1] || points[i];
      const p1 = points[i];
      const p2 = points[i + 1];
      const p3 = points[i + 2] || p2;
      const c1x = p1.x + (p2.x - p0.x) / 6;
      const c1y = p1.y + (p2.y - p0.y) / 6;
      const c2x = p2.x - (p3.x - p1.x) / 6;
      const c2y = p2.y - (p3.y - p1.y) / 6;
      d += ` C${c1x.toFixed(2)} ${c1y.toFixed(2)}, ${c2x.toFixed(2)} ${c2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
    }
    return d;
  }

  function statsBuildBuckets(view, ui) {
    const today = view.today;
    const daily = view.daily;
    const modeMap = { day: 'day', week: 'week', month: 'month' };
    let mode = modeMap.day;
    let buckets = [];

    const addDayData = (bucket, dayData) => {
      if (!bucket || !dayData) return;
      bucket.total += dayData.total;
      bucket.cost += dayData.cost || 0;
      bucket.pricedTokens += dayData.pricedTokens || 0;
      for (const [model, values] of Object.entries(dayData.models)) {
        if (!Array.isArray(values)) continue;
        const tokens = Math.max(0, Number(values[0]) || 0) + Math.max(0, Number(values[1]) || 0);
        if (tokens > 0) bucket.models[model] = (bucket.models[model] || 0) + tokens;
      }
    };

    const makeDayBucket = (day) => {
      const bucket = {
        startDay: day,
        endDay: day,
        label: statsMonthDay(day, today),
        fullLabel: statsFullDay(day),
        total: 0,
        cost: 0,
        pricedTokens: 0,
        models: {},
      };
      addDayData(bucket, daily.get(day));
      return bucket;
    };

    if (ui.range === '7d' || ui.range === '30d') {
      const days = statsLastDays(today, ui.range === '7d' ? 7 : 30);
      buckets = days.map(makeDayBucket);
      return { mode, buckets };
    }

    const days = [...daily.keys()].sort();
    if (days.length === 0) {
      buckets = statsLastDays(today, 14).map(makeDayBucket);
      return { mode, buckets };
    }
    const first = statsParseDay(days[0]);
    const last = statsParseDay(today);
    const span = Math.max(1, Math.round((last - first) / 86400000) + 1);
    if (span <= 31) {
      const count = Math.min(31, span);
      buckets = statsLastDays(today, count).map(makeDayBucket);
      return { mode, buckets };
    }
    if (span <= 240) {
      mode = modeMap.week;
      const count = Math.ceil(span / 7);
      for (let i = count - 1; i >= 0; i -= 1) {
        const endDay = statsAddDays(today, -i * 7);
        const startDay = statsAddDays(endDay, -6);
        buckets.push({
          startDay,
          endDay,
          label: statsMonthDay(startDay, today),
          fullLabel: `${statsMonthDay(startDay, today)} – ${statsMonthDay(endDay, today)}`,
          total: 0,
          cost: 0,
          pricedTokens: 0,
          models: {},
        });
      }
      for (const [day, dayData] of daily.entries()) {
        const bucket = buckets.find((item) => day >= item.startDay && day <= item.endDay);
        if (bucket) addDayData(bucket, dayData);
      }
      return { mode, buckets };
    }

    mode = modeMap.month;
    const firstDate = statsParseDay(days[0]);
    const lastDate = statsParseDay(today);
    let year = firstDate.getFullYear();
    let month = firstDate.getMonth();
    while (year < lastDate.getFullYear() || (year === lastDate.getFullYear() && month <= lastDate.getMonth())) {
      const start = new Date(year, month, 1, 12);
      const end = new Date(year, month + 1, 0, 12);
      const startDay = statsLocalDay(start);
      const endDay = statsLocalDay(end);
      buckets.push({
        startDay,
        endDay,
        label:
          year === lastDate.getFullYear()
            ? `${month + 1}月`
            : `${String(year).slice(-2)}年${month + 1}月`,
        fullLabel: `${year}年${month + 1}月`,
        total: 0,
        cost: 0,
        pricedTokens: 0,
        models: {},
      });
      month += 1;
      if (month > 11) {
        month = 0;
        year += 1;
      }
    }
    for (const [day, dayData] of daily.entries()) {
      const bucket = buckets.find((item) => day >= item.startDay && day <= item.endDay);
      if (bucket) addDayData(bucket, dayData);
    }
    return { mode, buckets };
  }

  function statsShowChartTip(event) {
    if (!statsUi || !statsUi.chartSvg || !statsUi.chartTip || !statsUi.chartData) return;
    const info = statsUi.chartData;
    const { buckets, width, height, plotLeft, plotBottom, plotH, step, niceMax, left } = info;
    if (!buckets.length) return;
    const rect = statsUi.chartSvg.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const localX = ((event.clientX - rect.left) * width) / rect.width;
    const index = Math.max(0, Math.min(buckets.length - 1, Math.floor((localX - plotLeft) / step)));
    const bucket = buckets[index];
    const tip = statsUi.chartTip;
    tip.replaceChildren();
    tip.appendChild(statsEl('div', 'kw-stat-tooltip-title', bucket.fullLabel));
    const entries = Object.entries(bucket.models)
      .filter(([, value]) => value > 0)
      .sort((a, b) => b[1] - a[1]);
    if (entries.length === 0) {
      const row = statsEl('div', 'kw-stat-tooltip-row', '无用量记录');
      tip.appendChild(row);
    } else {
      const totalRow = statsEl('div', 'kw-stat-tooltip-row');
      totalRow.append('总计');
      const strong = statsEl('b', '', `${statsFormatCompact(bucket.total)} tokens`);
      totalRow.appendChild(strong);
      tip.appendChild(totalRow);
      if (bucket.pricedTokens > 0) {
        const costRow = statsEl('div', 'kw-stat-tooltip-row');
        costRow.append('等价 API 价格');
        costRow.appendChild(statsEl('b', '', statsFormatUsd(bucket.cost)));
        tip.appendChild(costRow);
      }
      for (const [model, tokens] of entries.slice(0, 4)) {
        const row = statsEl('div', 'kw-stat-tooltip-row');
        const dot = statsEl('span', 'kw-stat-tooltip-dot');
        dot.style.background = (statsUi.view && statsUi.view.modelColors.get(model)) || '#62cfff';
        row.append(dot, document.createTextNode(statsModelName(model)));
        row.appendChild(statsEl('b', '', statsFormatCompact(tokens)));
        tip.appendChild(row);
      }
      if (entries.length > 4) {
        tip.appendChild(statsEl('div', 'kw-stat-tooltip-row', `另 ${entries.length - 4} 个模型`));
      }
    }
    const x = (plotLeft + step * (index + 0.5)) / width * (statsUi.chartWrap ? statsUi.chartWrap.clientWidth : width);
    const y = ((plotBottom - (bucket.total / niceMax) * plotH) / height) * (statsUi.chartWrap ? statsUi.chartWrap.clientHeight : height);
    const tipWidth = tip.offsetWidth || 150;
    const wrapWidth = statsUi.chartWrap ? statsUi.chartWrap.clientWidth : width;
    const leftPx = Math.max(tipWidth / 2 + 6, Math.min(wrapWidth - tipWidth / 2 - 6, x));
    tip.style.left = `${Math.round(leftPx)}px`;
    tip.style.top = `${Math.round(Math.max(34, y - 8))}px`;
    tip.classList.add('is-on');
  }

  function statsHideChartTip() {
    if (statsUi && statsUi.chartTip) statsUi.chartTip.classList.remove('is-on');
  }

  function drawStatsChart() {
    if (destroyed || !statsUi || statsUi.tab !== 'models') return;
    const wrap = statsUi.chartWrap;
    const svg = statsUi.chartSvg;
    const tip = statsUi.chartTip;
    if (!wrap || !svg || !svg.isConnected) return;
    const width = Math.round(wrap.clientWidth || 0);
    const height = Math.round(wrap.clientHeight || 160);
    if (width < 80 || height < 60) return;
    const view = statsUi.view || computeStatsView(statsUi);
    const built = statsBuildBuckets(view, statsUi);
    const buckets = built.buckets;
    if (!buckets.length) return;

    while (svg.firstChild) svg.removeChild(svg.firstChild);
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);

    const make = (tag, attrs) => {
      const node = document.createElementNS(STATS_SVG_NS, tag);
      if (attrs) {
        for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
      }
      return node;
    };
    const textColor = 'color-mix(in srgb, var(--color-text, #ffffff) 55%, transparent)';
    const faintColor = 'color-mix(in srgb, var(--color-text, #ffffff) 38%, transparent)';
    const gridColor = 'color-mix(in srgb, var(--color-text, #ffffff) 10%, transparent)';

    const plotLeft = 44;
    const plotRight = width - 8;
    const plotTop = 10;
    const plotBottom = height - 23;
    const plotW = Math.max(10, plotRight - plotLeft);
    const plotH = Math.max(10, plotBottom - plotTop);
    const maxTotal = Math.max(0, ...buckets.map((bucket) => bucket.total));
    const niceMax = statsNiceMax(maxTotal);
    const step = plotW / buckets.length;

    const defs = make('defs');
    const gradient = make('linearGradient', {
      id: 'kw-stat-chart-area',
      x1: '0',
      y1: '0',
      x2: '0',
      y2: '1',
    });
    const stop1 = make('stop', { offset: '0%', 'stop-color': '#6ec4ff', 'stop-opacity': '0.28' });
    const stop2 = make('stop', { offset: '100%', 'stop-color': '#6ec4ff', 'stop-opacity': '0' });
    gradient.append(stop1, stop2);
    defs.appendChild(gradient);
    svg.appendChild(defs);

    for (let i = 0; i <= 4; i += 1) {
      const y = plotBottom - (plotH * i) / 4;
      const line = make('line', {
        x1: plotLeft,
        x2: plotRight,
        y1: y.toFixed(2),
        y2: y.toFixed(2),
        'stroke-dasharray': i === 0 ? 'none' : '2 4',
        'stroke-width': '1',
      });
      line.style.stroke = gridColor;
      svg.appendChild(line);
      const label = make('text', {
        x: plotLeft - 7,
        y: (y + 3.2).toFixed(2),
        'text-anchor': 'end',
      });
      label.style.fill = faintColor;
      label.style.fontSize = '10px';
      label.style.fontFamily = 'inherit';
      label.textContent = statsFormatCompact((niceMax * i) / 4);
      svg.appendChild(label);
    }

    const rank = new Map((view.modelRows || []).map((item) => [item.model, item.index]));
    for (let i = 0; i < buckets.length; i += 1) {
      const bucket = buckets[i];
      const xCenter = plotLeft + step * (i + 0.5);
      const barW = Math.min(26, Math.max(2, step * 0.58));
      const x = xCenter - barW / 2;
      let yCursor = plotBottom;
      const entries = Object.entries(bucket.models)
        .filter(([, tokens]) => tokens > 0)
        .sort((a, b) => (rank.get(a[0]) ?? 999) - (rank.get(b[0]) ?? 999));
      for (const [model, tokens] of entries) {
        const h = (tokens / niceMax) * plotH;
        if (h <= 0) continue;
        const y = yCursor - h;
        const rect = make('rect', {
          x: x.toFixed(2),
          y: y.toFixed(2),
          width: barW.toFixed(2),
          height: Math.max(h, 0.6).toFixed(2),
          rx: '1.2',
          ry: '1.2',
        });
        rect.style.fill = view.modelColors.get(model) || '#62cfff';
        rect.style.opacity = '0.94';
        svg.appendChild(rect);
        yCursor = y;
      }
    }

    const points = buckets.map((bucket, i) => ({
      x: plotLeft + step * (i + 0.5),
      y: plotBottom - (bucket.total / niceMax) * plotH,
      total: bucket.total,
      index: i,
    }));
    if (maxTotal > 0) {
      const linePath = statsSmoothPath(points);
      const area = make('path', {
        d: `${linePath} L${points[points.length - 1].x.toFixed(2)} ${plotBottom.toFixed(2)} L${points[0].x.toFixed(2)} ${plotBottom.toFixed(2)} Z`,
      });
      area.style.fill = 'url(#kw-stat-chart-area)';
      svg.appendChild(area);
      const line = make('path', { d: linePath });
      line.style.fill = 'none';
      line.style.stroke = '#7cc9ff';
      line.style.strokeWidth = '1.5';
      line.style.strokeLinecap = 'round';
      line.style.strokeLinejoin = 'round';
      svg.appendChild(line);
      let peak = points[0];
      for (const point of points) if (point.total > peak.total) peak = point;
      const dot = make('circle', {
        cx: peak.x.toFixed(2),
        cy: peak.y.toFixed(2),
        r: '3.2',
        stroke: '#74c3ff',
        'stroke-width': '1.8',
      });
      dot.style.fill = 'var(--color-surface-raised, #ffffff)';
      svg.appendChild(dot);
    }

    const labelCount = Math.min(buckets.length, Math.max(2, Math.floor(plotW / 70)));
    const labelIndexes = new Set();
    if (buckets.length <= labelCount) {
      for (let i = 0; i < buckets.length; i += 1) labelIndexes.add(i);
    } else if (labelCount > 1) {
      for (let i = 0; i < labelCount; i += 1) {
        labelIndexes.add(Math.round((i * (buckets.length - 1)) / (labelCount - 1)));
      }
    }
    for (const index of [...labelIndexes].sort((a, b) => a - b)) {
      const x = Math.max(plotLeft + 18, Math.min(plotRight - 18, plotLeft + step * (index + 0.5)));
      const label = make('text', {
        x: x.toFixed(2),
        y: (height - 5).toFixed(2),
        'text-anchor': 'middle',
      });
      label.style.fill = textColor;
      label.style.fontSize = '10px';
      label.style.fontFamily = 'inherit';
      label.textContent = buckets[index].label;
      svg.appendChild(label);
    }

    const hover = make('rect', {
      x: plotLeft,
      y: plotTop,
      width: plotW,
      height: plotH,
      fill: 'transparent',
    });
    hover.style.pointerEvents = 'all';
    hover.addEventListener('pointermove', statsShowChartTip);
    hover.addEventListener('pointerleave', statsHideChartTip);
    svg.appendChild(hover);

    statsUi.chartData = { buckets, width, height, plotLeft, plotBottom, plotH, step, niceMax, left: plotLeft };
    if (tip) tip.classList.remove('is-on');
  }

  function scheduleStatsChartDraw() {
    if (statsChartFrame || destroyed) return;
    statsChartFrame = window.requestAnimationFrame(() => {
      statsChartFrame = 0;
      if (!destroyed && statsUi && statsUi.tab === 'models') drawStatsChart();
    });
  }

  function buildStatsModelsContent() {
    const root = statsEl('div', 'kw-stat-models-main');
    root.dataset.kwFlip = 'models-main';
    if (!statsUi.data) {
      if (statsUi.dataError && !statsUi.dataLoading) {
        root.appendChild(
          statsStateBlock(
            'error',
            '统计加载失败',
            statsUi.dataError,
            '重试',
            () => loadStatsData(true)
          )
        );
      } else {
        root.appendChild(statsStateBlock('loading', '正在读取本机会话统计…'));
      }
      return root;
    }
    const view = computeStatsView(statsUi);
    statsUi.view = view;

    const wrap = statsEl('div', 'kw-stat-chart-wrap');
    const svg = document.createElementNS(STATS_SVG_NS, 'svg');
    svg.setAttribute('class', 'kw-stat-chart');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', '模型 Token 用量趋势');
    const tip = statsEl('div', 'kw-stat-tooltip');
    wrap.append(svg, tip);
    root.appendChild(wrap);
    statsUi.chartWrap = wrap;
    statsUi.chartSvg = svg;
    statsUi.chartTip = tip;

    const list = statsEl('div', 'kw-stat-models');
    const rows = view.modelRows;
    if (rows.length === 0) {
      list.appendChild(statsEl('div', 'kw-stat-empty', '暂无模型用量'));
    } else {
      const limit = statsUi.showAllModels ? rows.length : Math.min(6, rows.length);
      for (let i = 0; i < limit; i += 1) {
        const entry = rows[i];
        const row = statsEl('div', 'kw-stat-model-row');
        const swatch = statsEl('span', 'kw-stat-model-swatch');
        swatch.style.background = entry.color;
        const name = statsEl('span', 'kw-stat-model-name', statsModelName(entry.model));
        name.title = entry.model;
        const costText = entry.price
          ? ` · ≈ ${statsFormatUsd(entry.cost)}`
          : view.hasPricing
            ? ' · 未收录'
            : '';
        const metaText = `${statsFormatCompact(entry.input)} 入 · ${statsFormatCompact(entry.output)} 出 · ${Math.round(entry.cacheHit * 100)}% 缓存${costText}`;
        const meta = statsEl('span', 'kw-stat-model-meta', metaText);
        meta.title = entry.price ? `${metaText}（${statsPriceSummary(entry.price)}）` : metaText;
        const pct = statsEl('span', 'kw-stat-model-pct', statsFormatPercent(entry.pct * 100, 1));
        row.append(swatch, name, meta, pct);
        list.appendChild(row);
      }
      if (rows.length > 6) {
        const more = statsEl(
          'button',
          'kw-stat-more',
          statsUi.showAllModels ? '收起' : `再显示 ${rows.length - 6} 个`
        );
        more.type = 'button';
        more.addEventListener('click', () => {
          if (!statsUi) return;
          statsUi.showAllModels = !statsUi.showAllModels;
          renderStatsBody();
        });
        list.appendChild(more);
      }
    }
    root.appendChild(list);
    root.appendChild(statsEl('div', 'kw-stat-foot', statsFootText(view)));
    scheduleStatsChartDraw();
    return root;
  }

  function buildStatsModelsTab() {
    const frag = document.createDocumentFragment();
    frag.appendChild(buildStatsFilters(true));
    frag.appendChild(buildStatsModelsContent());
    return frag;
  }

  function statsReadCredential() {
    for (const storage of [window.localStorage, window.sessionStorage]) {
      try {
        const raw = storage.getItem(STATS_CREDENTIAL_KEY);
        if (!raw) continue;
        let value = raw;
        try {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') {
            if (typeof parsed.credential !== 'string' || !parsed.credential) continue;
            if (Number(parsed.expiresAt) > 0 && Number(parsed.expiresAt) <= Date.now()) continue;
            value = parsed.credential;
          }
        } catch {
          // Legacy values store the raw token.
        }
        if (typeof value === 'string' && value.trim()) return value.trim();
      } catch {
        // Storage may be unavailable; still try the same-origin endpoint.
      }
    }
    return '';
  }

  function statsApiHeaders() {
    const headers = { Accept: 'application/json' };
    const token = statsReadCredential();
    if (token) headers.Authorization = `Bearer ${token}`;
    try {
      let clientId = '';
      try {
        clientId = localStorage.getItem(STATS_CLIENT_ID_KEY) || '';
      } catch {
        clientId = '';
      }
      headers['X-Request-Id'] = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
      headers['X-Kimi-Client-Id'] = clientId || 'kimi-wallpaper';
      headers['X-Kimi-Client-Name'] = 'kimi-code-desktop';
      const version =
        window.kimiDesktop && typeof window.kimiDesktop.appVersion === 'string'
          ? window.kimiDesktop.appVersion
          : '';
      if (version) headers['X-Kimi-Client-Version'] = version;
      headers['X-Kimi-Client-Ui-Mode'] = 'desktop';
    } catch {
      // Optional client headers only.
    }
    return headers;
  }

  function statsQuotaError(message, reason = 'error', status = 0) {
    const error = new Error(message || 'Kimi 会员配额暂不可用');
    error.quotaReason = reason;
    if (status) error.status = status;
    return error;
  }

  function statsQuotaErrorDetail(error) {
    const reason = error && typeof error.quotaReason === 'string' ? error.quotaReason : '';
    const status = error && Number(error.status) ? Number(error.status) : 0;
    const message = error && error.message ? String(error.message).trim() : '';
    if (reason === 'network') return '无法连接 Kimi Code 本地服务，请确认应用正在运行后重试';
    if (reason === 'timeout') return '读取配额超时，请稍后重试';
    if (reason === 'unsupported') return '';
    if (
      message &&
      message !== 'Kimi 会员配额暂不可用' &&
      message.length <= 90 &&
      !/JSON|parse|undefined|null|无法解析|Failed to fetch/i.test(message)
    ) {
      return message;
    }
    if (status) return `本地服务返回错误（HTTP ${status}）`;
    return '请稍后重试';
  }

  function statsApiRequestCandidates(pathname) {
    if (pathname.startsWith('/api/')) return [pathname];
    // Kimi Code mounts its local API under /api/v1; older builds answered at root.
    return [`/api/v1${pathname}`, pathname];
  }

  async function statsApiRequest(pathname) {
    const candidates = statsApiRequestCandidates(pathname);
    let lastError = null;
    for (let index = 0; index < candidates.length; index += 1) {
      const candidate = candidates[index];
      const hasFallback = index < candidates.length - 1;
      let response;
      const controller = typeof AbortController === 'function' ? new AbortController() : null;
      const timer = controller ? window.setTimeout(() => controller.abort(), 9000) : 0;
      try {
        response = await fetch(candidate, {
          cache: 'no-store',
          credentials: 'same-origin',
          headers: statsApiHeaders(),
          signal: controller ? controller.signal : undefined,
        });
      } catch (err) {
        if (controller && controller.signal.aborted) {
          throw statsQuotaError('读取 Kimi 配额超时', 'timeout');
        }
        throw statsQuotaError('无法连接 Kimi Code 本地服务', 'network');
      } finally {
        if (timer) window.clearTimeout(timer);
      }
      const text = await response.text();
      let body = null;
      let parsed = false;
      try {
        if (text) {
          body = JSON.parse(text);
          parsed = true;
        }
      } catch {
        body = null;
      }
      if (!parsed || !body || typeof body !== 'object') {
        lastError = statsQuotaError('', 'unsupported');
        if (hasFallback) continue;
        break;
      }
      const envelope =
        Object.prototype.hasOwnProperty.call(body, 'data') &&
        (typeof body.code === 'number' || Object.prototype.hasOwnProperty.call(body, 'request_id'));
      if (!response.ok) {
        const message =
          body.message || body.msg ? body.message || body.msg : `HTTP ${response.status}`;
        const error = statsQuotaError(message, 'error', response.status);
        if (typeof body.code === 'number') error.apiCode = body.code;
        if ((response.status === 404 || response.status === 405) && hasFallback) {
          lastError = error;
          continue;
        }
        throw error;
      }
      if (typeof body.code === 'number' && body.code !== 0) {
        const error = statsQuotaError(
          body.msg || body.message || `接口错误 ${body.code}`,
          'error',
          response.status
        );
        error.apiCode = body.code;
        throw error;
      }
      return envelope ? body.data : body;
    }
    throw lastError || statsQuotaError('', 'unsupported');
  }

  async function fetchKimiQuota() {
    const root = await statsApiRequest('/oauth/usage');
    if (root === null || root === undefined || root === '') {
      throw statsQuotaError('', 'empty');
    }
    if (typeof root !== 'object') {
      throw statsQuotaError('', 'unsupported');
    }
    if (root.kind === 'error') {
      const status = Number(root.status) || 0;
      const message = typeof root.message === 'string' ? root.message.trim() : '';
      const apiCode = root.errorCode || root.error_code || '';
      const signal = `${message} ${apiCode}`.toLowerCase();
      let reason = 'error';
      if (
        status === 401 ||
        /unauthor|not logged|login required|no token|run \/login|token.*(?:expired|invalid)|未登录|登录已过期/.test(
          signal
        )
      ) {
        reason = 'auth';
      } else if (status === 402 || status === 403) {
        reason = 'no_membership';
      } else if (/membership|subscription|plan|quota|entitle|benefit|kimi for coding|会员|订阅|套餐|权益/.test(signal)) {
        reason = 'no_membership';
      } else if (status === 404 || status === 405 || status === 501) {
        // The local endpoint exists (it answered), so this is an upstream empty/unsupported quota.
        reason = 'empty';
      } else if (/not found|unsupported|not available|未提供|不支持/.test(signal)) {
        reason = 'empty';
      }
      throw statsQuotaError(message, reason, status);
    }
    const quota =
      root.kind === 'ok'
        ? root.quota && typeof root.quota === 'object'
          ? root.quota
          : null
        : root.quota && typeof root.quota === 'object'
          ? root.quota
          : root;
    const usages = quota && quota.usages && typeof quota.usages === 'object' ? quota.usages : null;
    if (!usages) throw statsQuotaError('', 'empty');
    const defs = [
      ['limit5h', '5 小时窗口', 'time'],
      ['limit7d', '周配额', 'time'],
      ['monthTotal', '本月总量', 'month'],
      ['monthCode', '本月代码额度', 'month'],
    ];
    const windows = [];
    for (const [key, label, group] of defs) {
      const entry = usages[key];
      if (!entry || typeof entry !== 'object') continue;
      const ratio = Number(entry.usedRatio);
      if (!Number.isFinite(ratio)) continue;
      const used = Math.max(0, Math.min(1, ratio));
      const remaining = Math.max(0, Math.min(1, 1 - used));
      windows.push({
        key,
        label,
        group,
        usedRatio: used,
        remainingRatio: remaining,
        remainingPercent: Math.round(remaining * 100),
        resetAt: typeof entry.resetAt === 'string' && entry.resetAt ? entry.resetAt : null,
      });
    }
    if (windows.length === 0) throw statsQuotaError('', 'empty');
    const extra = quota.extraUsage && typeof quota.extraUsage === 'object' ? quota.extraUsage : null;
    let extraUsage = null;
    if (extra) {
      const balance = Number(extra.balanceCents);
      const limit = Number(extra.monthlyChargeLimitCents);
      const used = Number(extra.monthlyUsedCents);
      extraUsage = {
        balanceCents: Number.isFinite(balance) ? balance : null,
        currency: typeof extra.currency === 'string' && extra.currency ? extra.currency : 'CNY',
        monthlyChargeLimitEnabled: extra.monthlyChargeLimitEnabled === true,
        monthlyChargeLimitCents: Number.isFinite(limit) ? limit : 0,
        monthlyUsedCents: Number.isFinite(used) ? used : 0,
      };
    }
    return { windows, extraUsage };
  }

  async function fetchKimiAccount() {
    try {
      const root = await statsApiRequest('/oauth/userinfo');
      if (!root || typeof root !== 'object') return null;
      const container =
        root.kind === 'ok' && root.data && typeof root.data === 'object'
          ? root.data
          : root.kind === 'ok' && root.userInfo && typeof root.userInfo === 'object'
            ? root.userInfo
            : root;
      const user =
        container.user && typeof container.user === 'object'
          ? container.user
          : container.userInfo && typeof container.userInfo === 'object'
            ? container.userInfo
            : container.account && typeof container.account === 'object'
              ? container.account
              : container;
      if (!user || typeof user !== 'object') return null;
      const nickname =
        user.nickname || user.name || user.display_name || user.displayName || user.username || '';
      const level =
        user.level ||
        user.membership ||
        user.membership_level ||
        user.user_level_name ||
        user.plan ||
        '';
      return {
        nickname: typeof nickname === 'string' ? nickname : '',
        level: typeof level === 'string' ? level : '',
      };
    } catch {
      return null;
    }
  }

  async function loadQuota(force = false) {
    if (!statsUi) return;
    if (statsUi.quotaStatus === 'loading') return;
    if (
      !force &&
      statsUi.quotaStatus === 'ok' &&
      statsUi.quota &&
      Date.now() - statsUi.quotaAt < 60_000
    ) {
      return;
    }
    statsUi.quotaStatus = 'loading';
    statsUi.quotaReason = '';
    statsUi.quotaError = '';
    if (statsQuotaShown()) requestStatsBodyRender();
    try {
      const quota = await fetchKimiQuota();
      if (!statsUi) return;
      statsUi.quota = quota;
      statsUi.quotaStatus = 'ok';
      statsUi.quotaReason = '';
      statsUi.quotaAt = Date.now();
      statsUi.quotaError = '';
      if (
        (!statsUi.account || Date.now() - statsUi.accountAt > 300_000) &&
        !statsUi.accountLoading
      ) {
        statsUi.accountLoading = true;
        fetchKimiAccount()
          .then((account) => {
            if (!statsUi) return;
            statsUi.accountLoading = false;
            if (account) {
              statsUi.account = account;
              statsUi.accountAt = Date.now();
              if (statsQuotaShown() && statsUi.quotaStatus === 'ok') requestStatsBodyRender();
            }
          })
          .catch(() => {
            if (statsUi) statsUi.accountLoading = false;
          });
      }
    } catch (err) {
      if (!statsUi) return;
      const status = err && Number(err.status) ? Number(err.status) : 0;
      const reason = err && typeof err.quotaReason === 'string' ? err.quotaReason : '';
      const message = err && err.message ? String(err.message).trim() : '';
      statsUi.quota = null;
      statsUi.quotaAt = Date.now();
      let nextStatus = 'error';
      let nextReason = 'error';
      if (
        status === 401 ||
        reason === 'auth' ||
        /unauthor|no token|login required|run \/login|未登录|登录已过期/i.test(message)
      ) {
        nextStatus = 'auth';
        nextReason = 'auth';
      } else if (reason === 'no_membership' || status === 402 || status === 403) {
        nextStatus = 'empty';
        nextReason = 'no_membership';
      } else if (reason === 'empty') {
        nextStatus = 'empty';
        nextReason = 'empty';
      } else if (reason === 'unsupported' || status === 404 || status === 405) {
        nextStatus = 'empty';
        nextReason = 'unsupported';
      } else if (/membership|subscription|forbidden|permission denied|会员|订阅/i.test(message)) {
        nextStatus = 'empty';
        nextReason = 'no_membership';
      }
      statsUi.quotaStatus = nextStatus;
      statsUi.quotaReason = nextReason;
      statsUi.quotaError = nextStatus === 'error' ? statsQuotaErrorDetail(err) : '';
    }
    if (statsUi && statsQuotaShown()) requestStatsBodyRender();
  }

  function statsQuotaShown() {
    return Boolean(
      statsUi && (statsUi.tab === 'quota' || (statsUi.tab === 'overview' && statsUi.expanded))
    );
  }

  function statsQueueQuotaLoad() {
    if (!statsUi) return;
    if (
      statsUi.quotaStatus !== 'idle' &&
      !(statsUi.quotaStatus === 'ok' && Date.now() - statsUi.quotaAt > 60_000)
    ) {
      return;
    }
    queueMicrotask(() => {
      if (!statsUi || !statsQuotaShown()) return;
      if (
        statsUi.quotaStatus === 'idle' ||
        (statsUi.quotaStatus === 'ok' && Date.now() - statsUi.quotaAt > 60_000)
      ) {
        loadQuota(false);
      }
    });
  }

  function statsQuotaTone(windows) {
    let min = Infinity;
    for (const window of windows) {
      if (Number.isFinite(window.remainingPercent)) {
        min = Math.min(min, window.remainingPercent);
      }
    }
    if (!Number.isFinite(min)) return 'ok';
    if (min > 20) return 'ok';
    if (min > 0) return 'warn';
    return 'danger';
  }

  function statsQuotaStatusLabel(windows) {
    const tone = statsQuotaTone(windows);
    return tone === 'ok' ? '充裕' : tone === 'warn' ? '偏紧' : '耗尽';
  }

  function statsQuotaFill(window) {
    const bar = statsEl('div', 'kw-stat-quota-bar');
    bar.setAttribute('role', 'progressbar');
    bar.setAttribute('aria-valuemin', '0');
    bar.setAttribute('aria-valuemax', '100');
    bar.setAttribute('aria-valuenow', String(window.remainingPercent));
    bar.setAttribute('aria-label', `${window.label}剩余 ${window.remainingPercent}%`);
    const fill = statsEl('span', 'kw-stat-quota-fill');
    fill.style.width = `${Math.max(0, Math.min(100, window.remainingPercent))}%`;
    if (window.remainingPercent <= 0) fill.classList.add('is-empty');
    else if (window.remainingPercent <= 15) fill.classList.add('is-low');
    bar.appendChild(fill);
    return bar;
  }

  function appendStatsQuotaValue(container, window) {
    const pct = statsEl('b', 'kw-stat-quota-pct', `${window.remainingPercent}%`);
    const cd = statsEl('span', 'kw-stat-quota-cd', '');
    const countdown = statsResetCountdown(window.resetAt);
    if (countdown) cd.textContent = ` · ${countdown}`;
    container.append(pct, cd);
    if (window.resetAt) {
      statsUi.countdowns.push({
        pctEl: pct,
        cdEl: cd,
        pct: window.remainingPercent,
        resetAt: window.resetAt,
      });
    }
  }

  function statsSideQuotaCard(name, windows) {
    const card = statsEl('div', 'kw-stat-side-card');
    const head = statsEl('div', 'kw-stat-side-card-head');
    const tone = statsQuotaTone(windows);
    const badge = statsEl('span', 'kw-stat-badge', statsQuotaStatusLabel(windows));
    if (tone !== 'ok') badge.dataset.tone = tone;
    head.append(statsEl('span', 'kw-stat-side-name', name), badge);
    card.appendChild(head);
    for (const window of windows) {
      const row = statsEl('div', 'kw-stat-side-row');
      const rowHead = statsEl('div', 'kw-stat-side-row-head');
      const label = statsEl('span', '', window.label);
      const value = statsEl('span', 'kw-stat-side-val');
      appendStatsQuotaValue(value, window);
      rowHead.append(label, value);
      row.append(rowHead, statsQuotaFill(window));
      card.appendChild(row);
    }
    return card;
  }

  function statsQuotaStateCopy() {
    if (statsUi.quotaStatus === 'auth' || statsUi.quotaReason === 'auth') {
      return {
        icon: 'user',
        title: '尚未登录 Kimi 账号',
        desc: '在 Kimi Code 中登录后即可查看 Kimi 会员配额；会话统计与模型用量仍可正常使用。',
        action: '登录后重试',
      };
    }
    if (statsUi.quotaStatus === 'error') {
      return {
        icon: 'info',
        title: '配额服务暂不可用',
        desc: '暂时无法读取 Kimi 会员配额，请稍后重试；会话统计与模型用量不受影响。',
        action: '重试',
        detail: statsUi.quotaError || '',
      };
    }
    if (statsUi.quotaReason === 'unsupported') {
      return {
        icon: 'info',
        title: '当前版本暂不支持会员配额',
        desc: '这个 Kimi Code 版本没有提供会员配额接口；会话统计与模型用量仍可正常使用。',
        action: '重新检查',
      };
    }
    if (statsUi.quotaReason === 'no_membership') {
      return {
        icon: 'info',
        title: '当前账号暂无 Kimi 会员配额',
        desc: '未开通 Kimi 会员时不显示配额池；会话统计与模型用量仍可正常使用。',
        action: '重新检查',
      };
    }
    return {
      icon: 'info',
      title: '暂无 Kimi 会员配额',
      desc: '当前账号没有可显示的会员配额；会话统计与模型用量仍可正常使用。',
      action: '重新检查',
    };
  }

  function statsQuotaSidebarStateCopy() {
    if (statsUi.quotaStatus === 'auth' || statsUi.quotaReason === 'auth') {
      return { title: '未登录 Kimi 账号', detail: '登录后自动显示会员配额', action: '重试' };
    }
    if (statsUi.quotaStatus === 'error') {
      return { title: '配额暂不可用', detail: '稍后重试；会话统计不受影响', action: '重试' };
    }
    if (statsUi.quotaReason === 'unsupported') {
      return { title: '当前版本不支持配额', detail: '仍可查看会话统计与模型用量', action: '重新检查' };
    }
    if (statsUi.quotaReason === 'no_membership') {
      return { title: '暂无 Kimi 会员配额', detail: '未开通会员时不显示配额池', action: '重新检查' };
    }
    return { title: '暂无会员配额', detail: '当前账号没有可用配额', action: '重新检查' };
  }

  function statsQuotaPoolStatusText() {
    if (statsUi.quotaStatus === 'idle' || statsUi.quotaStatus === 'loading') return '读取中';
    if (statsUi.quotaStatus === 'auth') return '未登录';
    if (statsUi.quotaStatus === 'error') return '暂不可用';
    if (statsUi.quotaStatus === 'empty') return '暂无配额';
    return '—';
  }

  function buildStatsQuotaFallback() {
    const copy = statsQuotaStateCopy();
    const box = statsEl('div', 'kw-stat-quota-state');
    box.setAttribute('role', 'status');
    const icon = statsEl('span', 'kw-stat-quota-state-icon');
    icon.appendChild(statsIcon(copy.icon, 18));
    box.append(
      icon,
      statsEl('div', 'kw-stat-quota-state-title', copy.title),
      statsEl('div', 'kw-stat-quota-state-desc', copy.desc)
    );
    if (copy.detail) box.appendChild(statsEl('div', 'kw-stat-quota-state-detail', copy.detail));
    const scopes = resolveScopes();
    box.appendChild(settingsButton(scopes, copy.action, () => loadQuota(true), 'secondary'));
    return box;
  }

  function buildStatsQuotaSidebar() {
    const aside = statsEl('aside', 'kw-stat-side');
    aside.dataset.kwFlip = 'overview-side';
    aside.setAttribute('aria-label', '实时配额');
    const head = statsEl('div', 'kw-stat-side-head');
    const title = statsEl('span', 'kw-stat-side-title');
    title.append(statsEl('span', 'kw-stat-side-dot'), statsEl('span', '', '实时配额'));
    const syncing = statsUi.quotaStatus === 'loading';
    const sync = statsEl('button', 'kw-stat-sync-btn', syncing ? '同步中' : '同步');
    sync.type = 'button';
    sync.disabled = syncing;
    sync.title = '刷新 Kimi 会员配额';
    sync.addEventListener('click', () => loadQuota(true));
    head.append(title, sync);
    aside.appendChild(head);

    let allWindows = [];
    if (statsUi.quotaStatus === 'idle' || statsUi.quotaStatus === 'loading') {
      const state = statsEl('div', 'kw-stat-side-state');
      state.append(statsEl('div', 'kw-stat-spinner'), statsEl('span', '', '正在读取配额…'));
      aside.appendChild(state);
    } else if (
      statsUi.quotaStatus === 'auth' ||
      statsUi.quotaStatus === 'empty' ||
      statsUi.quotaStatus === 'error' ||
      !statsUi.quota ||
      !Array.isArray(statsUi.quota.windows) ||
      statsUi.quota.windows.length === 0
    ) {
      const copy = statsQuotaSidebarStateCopy();
      const state = statsEl('div', 'kw-stat-side-state');
      state.appendChild(statsEl('span', 'kw-stat-side-unavailable-title', copy.title));
      state.appendChild(statsEl('span', 'kw-stat-side-state-detail', copy.detail));
      const retry = statsEl('button', 'kw-stat-side-link', copy.action);
      retry.type = 'button';
      retry.addEventListener('click', () => loadQuota(true));
      state.appendChild(retry);
      aside.appendChild(state);
    } else {
      allWindows = statsUi.quota.windows;
      const timeWindows = allWindows.filter((item) => item.group === 'time');
      const monthWindows = allWindows.filter((item) => item.group === 'month');
      if (timeWindows.length > 0 && monthWindows.length > 0) {
        aside.append(
          statsSideQuotaCard('Kimi 会员', timeWindows),
          statsSideQuotaCard('月度配额', monthWindows)
        );
      } else if (timeWindows.length > 0) {
        aside.appendChild(statsSideQuotaCard('Kimi 会员', timeWindows));
      } else {
        aside.appendChild(statsSideQuotaCard('Kimi 会员', monthWindows));
      }
    }

    const foot = statsEl('div', 'kw-stat-side-foot');
    const pool = statsEl('span', 'kw-stat-side-pool');
    const status =
      statsUi.quotaStatus === 'ok' && allWindows.length
        ? statsQuotaStatusLabel(allWindows)
        : statsQuotaPoolStatusText();
    pool.append(statsEl('span', 'kw-stat-side-dot'), document.createTextNode(`1 个池 · ${status}`));
    const detail = statsEl('button', 'kw-stat-side-link', '详情 ›');
    detail.type = 'button';
    detail.addEventListener('click', () => {
      if (!statsUi) return;
      statsUi.projectMenuOpen = false;
      statsUi.tab = 'quota';
      renderStatsBody();
    });
    foot.append(pool, detail);
    aside.appendChild(foot);
    return aside;
  }

  function statsQuotaCard(name, badge, windows) {
    const card = statsEl('div', 'kw-stat-quota-card');
    const head = statsEl('div', 'kw-stat-quota-card-head');
    head.append(statsEl('span', 'kw-stat-quota-name', name), statsEl('span', 'kw-stat-badge', badge));
    card.appendChild(head);
    for (const window of windows) {
      const row = statsEl('div', 'kw-stat-quota-row');
      const rowHead = statsEl('div', 'kw-stat-quota-row-head');
      const label = statsEl('span', '', window.label);
      const value = statsEl('span', 'kw-stat-quota-row-val');
      appendStatsQuotaValue(value, window);
      rowHead.append(label, value);
      row.append(rowHead, statsQuotaFill(window));
      card.appendChild(row);
    }
    return card;
  }

  function buildStatsQuotaTab() {
    const frag = document.createDocumentFragment();
    const head = statsEl('div', 'kw-stat-quota-head');
    const title = statsEl('span', 'kw-stat-quota-title', '模型配额池剩余 (Kimi 会员)');
    const account = statsUi.account;
    if (account && account.nickname) title.title = `Kimi 账号：${account.nickname}`;
    const scopes = resolveScopes();
    const refresh = settingsButton(
      scopes,
      statsUi.quotaStatus === 'loading' ? '刷新中…' : '立即刷新额度与配额',
      () => loadQuota(true),
      'secondary'
    );
    refresh.disabled = statsUi.quotaStatus === 'loading';
    head.append(title, refresh);
    frag.appendChild(head);

    if (statsUi.quotaStatus === 'idle' || statsUi.quotaStatus === 'loading') {
      frag.appendChild(statsStateBlock('loading', '正在读取 Kimi 会员配额…'));
      return frag;
    }
    if (
      statsUi.quotaStatus === 'auth' ||
      statsUi.quotaStatus === 'empty' ||
      statsUi.quotaStatus === 'error' ||
      !statsUi.quota ||
      !Array.isArray(statsUi.quota.windows) ||
      statsUi.quota.windows.length === 0
    ) {
      frag.appendChild(buildStatsQuotaFallback());
      return frag;
    }

    const rawLevel = account && account.level ? String(account.level).trim() : '';
    const badgeText = rawLevel && rawLevel !== 'Kimi 会员' ? rawLevel : '会员';
    const timeWindows = statsUi.quota.windows.filter((item) => item.group === 'time');
    const monthWindows = statsUi.quota.windows.filter((item) => item.group === 'month');
    const grid = statsEl('div', 'kw-stat-quota-grid');
    if (timeWindows.length > 0 && monthWindows.length > 0) {
      grid.append(
        statsQuotaCard('Kimi 会员', badgeText, timeWindows),
        statsQuotaCard('月度配额', '本月', monthWindows)
      );
    } else if (timeWindows.length > 0) {
      grid.appendChild(statsQuotaCard('Kimi 会员', badgeText, timeWindows));
    } else {
      grid.appendChild(statsQuotaCard('Kimi 会员', badgeText, monthWindows));
    }
    frag.appendChild(grid);

    const extra = statsUi.quota.extraUsage;
    if (extra) {
      const parts = [];
      if (extra.balanceCents !== null) {
        parts.push(`加量余额 ${statsFormatMoney(extra.balanceCents, extra.currency)}`);
      }
      if (extra.monthlyChargeLimitEnabled && extra.monthlyChargeLimitCents > 0) {
        parts.push(
          `本月用量 ${statsFormatMoney(extra.monthlyUsedCents, extra.currency)} / ${statsFormatMoney(
            extra.monthlyChargeLimitCents,
            extra.currency
          )}`
        );
      }
      if (parts.length > 0) {
        frag.appendChild(statsEl('div', 'kw-stat-meta-line', parts.join(' · ')));
      }
    }
    const updatedAt = new Date(statsUi.quotaAt || Date.now());
    const hh = String(updatedAt.getHours()).padStart(2, '0');
    const mm = String(updatedAt.getMinutes()).padStart(2, '0');
    frag.appendChild(
      statsEl(
        'div',
        'kw-stat-foot',
        `仅显示 Kimi 自带会员配额，不含第三方模型 · 更新于 ${hh}:${mm}`
      )
    );
    return frag;
  }

  function updateStatsCountdowns() {
    if (!statsUi || statsUi.quotaStatus !== 'ok' || !statsUi.countdowns.length) return;
    for (const item of statsUi.countdowns) {
      const text = statsResetCountdown(item.resetAt);
      if (item.cdEl) {
        if (!item.cdEl.isConnected) continue;
        item.cdEl.textContent = text ? ` · ${text}` : '';
      } else if (item.el && item.el.isConnected) {
        item.el.textContent = `${item.pct}%${text ? ` · ${text}` : ''}`;
      }
    }
  }

  function syncStatsTabs() {
    if (!statsUi || !statsUi.els) return;
    for (const item of statsUi.els.tabs.items) {
      const on = item.dataset.value === statsUi.tab;
      item.classList.toggle('is-on', on);
      item.setAttribute('aria-selected', String(on));
    }
  }

  function renderStatsBody() {
    if (!statsUi || !statsUi.els) return;
    cancelStatsRangeAnimation(true);
    cancelStatsHeatSweep(true);
    hideStatsHeatTip();
    closeStatsDayPop();
    applyHeatThemeVars(statsUi.els.card, state.heatmapTheme);
    statsUi.countdowns = [];
    statsUi.selectEl = null;
    statsUi.menuEl = null;
    statsUi.triggerEl = null;
    statsUi.chartWrap = null;
    statsUi.chartSvg = null;
    statsUi.chartTip = null;
    statsUi.chartData = null;

    const { actions, body } = statsUi.els;
    actions.replaceChildren();
    body.replaceChildren();
    syncStatsTabs();

    const expanded = Boolean(statsUi.expanded);
    if (statsUi.tab === 'quota') {
      actions.appendChild(statsExpandButton());
      body.appendChild(buildStatsQuotaTab());
      statsQueueQuotaLoad();
      return;
    }
    if (expanded) {
      actions.append(buildStatsFilters(false), statsExpandButton());
    }
    if (statsUi.tab === 'models') {
      body.appendChild(expanded ? buildStatsModelsContent() : buildStatsModelsTab());
      return;
    }
    body.appendChild(expanded ? buildStatsOverviewExpanded() : buildStatsOverviewTab());
  }

  function ensureStatsCard() {
    if (!statsUi) statsUi = createStatsUi();
    if (statsUi.els && statsUi.els.card) return statsUi.els.card;
    const card = statsEl('section', 'kw-stat-card');
    card.id = STATS_PANEL_ID;
    card.setAttribute('aria-label', '会话统计');
    const head = statsEl('div', 'kw-stat-head');
    const actions = statsEl('div', 'kw-stat-head-actions');
    const tabs = statsSegmented(
      'kw-stat-tabs',
      [
        { value: 'overview', label: '概览' },
        { value: 'models', label: '模型' },
        { value: 'quota', label: '模型配额' },
      ],
      statsUi.tab,
      (value) => {
        if (!statsUi || statsUi.tab === value) return;
        statsUi.projectMenuOpen = false;
        statsUi.tab = value;
        if (value === 'overview') statsUi.heatSweepSig = '';
        renderStatsBody();
      }
    );
    head.append(tabs.seg, actions);
    const body = statsEl('div', 'kw-stat-body');
    card.append(head, body);
    statsUi.els = { card, head, actions, body, tabs };
    renderStatsBody();
    if (typeof ResizeObserver === 'function') {
      if (statsResizeObserver) statsResizeObserver.disconnect();
      statsResizeObserver = new ResizeObserver(() => {
        syncStatsComposerWidth();
        if (!destroyed && statsUi && statsUi.tab === 'models') scheduleStatsChartDraw();
      });
      statsResizeObserver.observe(card);
    }
    return card;
  }

  function unmountStatsPanel() {
    cancelStatsRangeAnimation(true);
    cancelStatsHeatSweep(true);
    hideStatsHeatTip();
    closeStatsDayPop();
    cancelStatsToggleAnimation();
    statsWasUnmounted = true;
    statsLastComposer = null;
    if (statsUi) {
      closeStatsMenu();
      statsUi.projectMenuOpen = false;
    }
    if (statsShell) statsShell.remove();
    for (const wrap of document.querySelectorAll('.content-wrap.kw-stats-on')) {
      wrap.classList.remove('kw-stats-on');
    }
  }

  function syncStatsMount() {
    if (destroyed) return;
    if (!statsEnabled()) {
      unmountStatsPanel();
      return;
    }
    const composer = document.querySelector('.empty-composer');
    const wrap = composer ? composer.closest('.content-wrap') || composer.parentElement : null;
    if (!composer || !wrap) {
      unmountStatsPanel();
      return;
    }
    const card = ensureStatsCard();
    if (!statsShell) {
      statsShell = statsEl('div', 'kw-stats-shell');
      statsShell.appendChild(card);
    } else if (statsShell.firstElementChild !== card || statsShell.childElementCount !== 1) {
      statsShell.replaceChildren(card);
    }
    let reattached = false;
    const before =
      wrap.querySelector(':scope > .empty-hint') ||
      wrap.querySelector(':scope > .ws-pill-row') ||
      composer;
    const needsInsert =
      !statsShell.isConnected ||
      statsShell.parentElement !== wrap ||
      (before && before.parentElement === wrap && statsShell.nextElementSibling !== before);
    if (needsInsert) {
      wrap.insertBefore(statsShell, before && before.parentElement === wrap ? before : null);
      reattached = true;
    }
    const enteringHome = statsWasUnmounted || reattached || composer !== statsLastComposer;
    statsWasUnmounted = false;
    statsLastComposer = composer;
    wrap.classList.add('kw-stats-on');
    for (const other of document.querySelectorAll('.content-wrap.kw-stats-on')) {
      if (other !== wrap) other.classList.remove('kw-stats-on');
    }
    if (statsResizeObserver) {
      const composerTarget = composer.querySelector('.composer-card') || composer;
      if (statsUi.composerObserved !== composerTarget) {
        if (statsUi.composerObserved) {
          try {
            statsResizeObserver.unobserve(statsUi.composerObserved);
          } catch {
            // The old composer may already be detached.
          }
        }
        try {
          statsResizeObserver.observe(composerTarget);
        } catch {
          // ResizeObserver is optional; width will still match on mount/resize.
        }
        statsUi.composerObserved = composerTarget;
      }
    }
    applyStatsWidth();
    if (!statsUi.data && !statsUi.dataLoading) loadStatsData(false);
    else if (statsUi.data && Date.now() - statsUi.dataAt > 24_000) loadStatsData(true);
    if (enteringHome && statsUi.tab === 'overview' && statsUi.range === 'all') {
      const box = card.querySelector('.kw-stat-heat-box');
      if (box && box._heatData) {
        resetHeatBoxCells(box);
        scheduleStatsHeatReveal(box);
      } else {
        statsUi.heatSweepSig = '';
      }
    }
    if (reattached && statsUi.tab === 'models') scheduleStatsChartDraw();
    if (reattached && statsUi.tab === 'overview' && statsUi.expanded) statsQueueQuotaLoad();
  }

  function scheduleStatsMount() {
    if (destroyed || statsMountFrame) return;
    statsMountFrame = window.requestAnimationFrame(() => {
      statsMountFrame = 0;
      syncStatsMount();
    });
  }

  async function loadStatsData(force = false) {
    if (!statsUi) return null;
    if (statsUi.dataLoading) return statsLoadPromise;
    if (!force && statsUi.data && Date.now() - statsUi.dataAt < 8000) return statsUi.data;
    statsUi.dataLoading = true;
    if (!statsUi.data) statsUi.dataError = '';
    if (!statsUi.data && statsUi.els && statsUi.tab !== 'quota') requestStatsBodyRender();
    const request = (async () => {
      try {
        const response = await fetch(`${STATS_URL}?t=${Date.now()}`, { cache: 'no-store' });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        if (!data || typeof data !== 'object' || !Array.isArray(data.projects) || !data.buckets) {
          throw new Error('统计文件格式无效');
        }
        if (statsUi) {
          const prevData = statsUi.data;
          const unchanged = Boolean(
            prevData &&
              data.generatedAt &&
              prevData.generatedAt === data.generatedAt &&
              Array.isArray(prevData.sessions) &&
              Array.isArray(data.sessions) &&
              prevData.sessions.length === data.sessions.length
          );
          statsUi.data = data;
          statsUi.dataAt = Date.now();
          statsUi.dataLoading = false;
          statsUi.dataError = '';
          if (
            statsUi.project !== 'all' &&
            !data.projects.some((project) => project.id === statsUi.project)
          ) {
            statsUi.project = 'all';
          }
          if (!unchanged && statsUi.els && statsUi.tab !== 'quota') requestStatsBodyRender();
        }
        return data;
      } catch (err) {
        if (statsUi) {
          statsUi.dataLoading = false;
          statsUi.dataError = err && err.message ? err.message : String(err);
          if (statsUi.els && statsUi.tab !== 'quota') requestStatsBodyRender();
        }
        return null;
      } finally {
        if (statsLoadPromise === request) statsLoadPromise = null;
      }
    })();
    statsLoadPromise = request;
    return request;
  }

  function refreshStatsIfStale() {
    if (!statsUi || !statsEnabled() || !statsShell || !statsShell.isConnected) return;
    if (statsUi.data && Date.now() - statsUi.dataAt > 24_000) loadStatsData(true);
  }

  function onStatsDocumentPointerDown(event) {
    if (!statsUi) return;
    const target = event.target;
    const closest = (selector) =>
      target && typeof target.closest === 'function' ? target.closest(selector) : null;
    if (statsUi.projectMenuOpen && !closest('.kw-stat-select')) {
      closeStatsMenu();
    }
    if (statsDayPopEl && !closest('.kw-stat-day-pop') && !closest('.kw-stat-heat-cell, .kw-stat-bar-col')) {
      closeStatsDayPop();
    }
  }

  function onStatsDocumentKeyDown(event) {
    if (event.key !== 'Escape') return;
    if (statsUi && statsUi.projectMenuOpen) closeStatsMenu();
    if (statsDayPopEl) closeStatsDayPop();
  }

  async function init() {
    config = normalize(await loadConfig());
    settings = readSettings();
    state = normalize({ ...config, ...settings });
    customName = state.customName || '';
    injectStyle();
    createLayer();
    createDebug();
    bindShortcuts();
    if (state.source === 'custom') {
      try {
        const blob = await idbGet();
        if (blob) {
          customUrl = URL.createObjectURL(blob);
          customAvailable = true;
          if (!customName) customName = '本地图片';
        }
      } catch {
        // No custom image: fall back to the configured file or preset.
      }
    }
    apply();
    updateSettingsUi();
    surfaceObserver = new MutationObserver(() => {
      scheduleEnforce();
      scheduleListFades();
      scheduleStatsMount();
    });
    surfaceObserver.observe(document.body, { childList: true, subtree: true });
    settingsObserver = new MutationObserver((records) => {
      if (settingsRelevant(records)) scheduleSettings();
    });
    settingsObserver.observe(document.body, { childList: true, subtree: true });
    window.addEventListener('resize', scheduleEnforce);
    window.addEventListener('resize', scheduleListFades);
    document.addEventListener('scroll', onListScroll, true);
    document.addEventListener('transitionend', onBandTransitionEnd);
    window.addEventListener('resize', onStatsViewportChange);
    window.addEventListener('resize', scheduleStatsMount);
    document.addEventListener('scroll', onStatsDocumentScroll, true);
    scheduleEnforce();
    scheduleListFades();
    serviceSettings();
    refreshTimer = window.setInterval(() => {
      if (!document.hidden) {
        refreshConfig();
        serviceSettings();
        scheduleStatsMount();
        refreshStatsIfStale();
      }
    }, REFRESH_MS);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        refreshConfig();
        serviceSettings();
        scheduleStatsMount();
        refreshStatsIfStale();
      }
    });
    document.addEventListener('pointerdown', onStatsDocumentPointerDown, true);
    document.addEventListener('keydown', onStatsDocumentKeyDown, true);
    statsQuotaClock = window.setInterval(updateStatsCountdowns, 30_000);
    window.__kimiWallpaper = {
      apply,
      refresh: refreshConfig,
      refreshStats: () => loadStatsData(true),
      setHeatmapTheme: (id) => selectStatsHeatTheme(id, { animate: true }),
      destroy,
      get state() {
        return state;
      },
      get config() {
        return config;
      },
      get heatmapThemes() {
        return HEATMAP_THEMES;
      },
      get statsData() {
        return statsUi ? statsUi.data : null;
      },
    };
  }

  function destroy() {
    destroyed = true;
    clearInterval(refreshTimer);
    cancelSettingsPanel();
    window.removeEventListener('resize', scheduleEnforce);
    window.removeEventListener('resize', scheduleListFades);
    document.removeEventListener('scroll', onListScroll, true);
    document.removeEventListener('transitionend', onBandTransitionEnd);
    window.removeEventListener('resize', onStatsViewportChange);
    window.removeEventListener('resize', scheduleStatsMount);
    document.removeEventListener('scroll', onStatsDocumentScroll, true);
    cancelStatsHeatSweep(true);
    closeStatsDayPop();
    clearStatsHeatHover();
    if (statsHeatTipEl) {
      statsHeatTipEl.remove();
      statsHeatTipEl = null;
    }
    if (statsHeatCardEl) {
      statsHeatCardEl.remove();
      statsHeatCardEl = null;
    }
    clearTimeout(enforceTimer);
    enforceTimer = 0;
    if (listFadeFrame) window.cancelAnimationFrame(listFadeFrame);
    listFadeFrame = 0;
    if (statsMountFrame) window.cancelAnimationFrame(statsMountFrame);
    statsMountFrame = 0;
    if (statsChartFrame) window.cancelAnimationFrame(statsChartFrame);
    statsChartFrame = 0;
    if (statsQuotaClock) window.clearInterval(statsQuotaClock);
    statsQuotaClock = 0;
    cancelStatsRangeAnimation(true);
    cancelStatsToggleAnimation();
    document.removeEventListener('pointerdown', onStatsDocumentPointerDown, true);
    document.removeEventListener('keydown', onStatsDocumentKeyDown, true);
    if (statsResizeObserver) statsResizeObserver.disconnect();
    statsResizeObserver = null;
    if (statsShell) statsShell.remove();
    statsShell = null;
    statsUi = null;
    for (const wrap of document.querySelectorAll('.content-wrap.kw-stats-on')) wrap.classList.remove('kw-stats-on');
    for (const list of document.querySelectorAll(FADE_LIST_SELECTOR)) delete list.dataset.kwFade;
    teardownBandPopovers();
    if (surfaceObserver) surfaceObserver.disconnect();
    surfaceObserver = null;
    if (settingsObserver) settingsObserver.disconnect();
    settingsObserver = null;
    if (customUrl) URL.revokeObjectURL(customUrl);
    customUrl = null;
    document.documentElement.classList.remove('kimi-wallpaper-on');
    document.documentElement.classList.remove('kw-tips-on');
    if (settingsTab) settingsTab.remove();
    if (settingsPanel) settingsPanel.remove();
    resetSettingsUi();
    if (layer) layer.remove();
    if (debugEl) debugEl.remove();
    if (styleEl) styleEl.remove();
    if (settingsStyleEl) settingsStyleEl.remove();
    layer = null;
    photo = null;
    media = null;
    veil = null;
    debugEl = null;
    styleEl = null;
    settingsStyleEl = null;
    if (window.__kimiWallpaper) window.__kimiWallpaper = null;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
