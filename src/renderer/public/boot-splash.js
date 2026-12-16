/* global window, document, performance */
(function () {
  window.__spBootStart = performance.now();
  var boot = window.boot || { theme: 'system', lang: 'en', splash: true, version: '1.0.0' };
  var prefersDark =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  var resolvedTheme =
    boot.theme === 'dark' || (boot.theme === 'system' && prefersDark) ? 'dark' : 'light';
  var root = document.documentElement;
  root.dataset.theme = resolvedTheme;
  root.lang = boot.lang || 'en';

  var storedMotion = null;
  var splashSetting = '1';
  try {
    storedMotion = window.localStorage.getItem('sp-motion-level');
    splashSetting = window.localStorage.getItem('sp-startup-animation') || '1';
  } catch {
    /* ignore */
  }
  var osReduced =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var motion =
    storedMotion === 'full' || storedMotion === 'reduced' || storedMotion === 'off'
      ? storedMotion
      : osReduced
        ? 'reduced'
        : 'full';
  root.dataset.motion = motion;

  var dict = {
    en: {
      tagline: 'Plan. Focus. Achieve.',
      starting: 'Starting...',
      offline: 'Works fully offline',
    },
    vi: {
      tagline: 'Lập kế hoạch. Tập trung. Bứt phá.',
      starting: 'Đang khởi động...',
      offline: 'Hoạt động ngoại tuyến hoàn toàn',
    },
    'zh-CN': {
      tagline: '规划。专注。达成。',
      starting: '正在启动...',
      offline: '完全离线运行',
    },
  };
  var copy = dict[boot.lang] || dict.en;

  var splashEl = document.getElementById('sp-splash');
  if (splashEl && (!boot.splash || splashSetting === '0' || motion !== 'full')) {
    splashEl.classList.add('is-static');
  }
  var tagEl = document.getElementById('sp-splash-tagline');
  var statusEl = document.getElementById('sp-splash-status');
  var footEl = document.getElementById('sp-splash-foot');
  if (tagEl) tagEl.textContent = copy.tagline;
  if (statusEl) statusEl.textContent = copy.starting;
  if (footEl) footEl.textContent = 'v' + (boot.version || '1.0.0') + ' · ' + copy.offline;
})();
