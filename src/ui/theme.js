const THEME_KEY = 'raster-lab-theme-pref';
const LIGHT_PALETTE_KEY = 'raster-lab-light-palette';
const DARK_PALETTE_KEY = 'raster-lab-dark-palette';
const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

function getSystemTheme() {
  return mediaQuery.matches ? 'dark' : 'light';
}

function getSaved(key, validValues, fallback) {
  try {
    const val = localStorage.getItem(key);
    return validValues.includes(val) ? val : fallback;
  } catch {
    return fallback;
  }
}

function saveValue(key, val) {
  try {
    if (val === 'auto') localStorage.removeItem(key);
    else localStorage.setItem(key, val);
  } catch {
    // ignore storage errors
  }
}

function initTheme() {
  let pref = getSaved(THEME_KEY, ['light', 'dark'], 'auto');
  // Default both Day and Night to unified Tennis-Lime; archived palettes ('forest', 'amber') remain callable via __rasterTheme
  let lightPalette = 'lime';
  let darkPalette = 'lime';

  const resolveTheme = () => (pref === 'auto' ? getSystemTheme() : pref);

  const applyAll = () => {
    const resolved = resolveTheme();
    const isDark = resolved === 'dark';
    document.documentElement.dataset.theme = resolved;
    document.documentElement.dataset.themePref = pref;
    document.documentElement.dataset.lightPalette = lightPalette;
    document.documentElement.dataset.darkPalette = darkPalette;

    const btn = document.getElementById('themeToggleBtn');
    if (btn) {
      const label = btn.querySelector('.theme-label');
      const sun = btn.querySelector('.icon-sun');
      const moon = btn.querySelector('.icon-moon');
      if (sun) sun.classList.toggle('hidden', isDark);
      if (moon) moon.classList.toggle('hidden', !isDark);
      const i18n = window.__rasterI18n;
      if (label) label.textContent = isDark ? (i18n ? i18n.t('dark') : '暗房') : (i18n ? i18n.t('day') : '白昼');
      btn.title = pref === 'auto'
        ? `当前跟随系统（${isDark ? '暗房' : '白昼'}）· 点击切换，右键恢复跟随系统`
        : `当前手动锁定（${isDark ? '暗房' : '白昼'}）· 点击切换，右键恢复跟随系统`;
    }

    window.__rasterI18n?.refreshDynamic();
  };

  applyAll();

  mediaQuery.addEventListener('change', () => {
    if (pref === 'auto') applyAll();
  });

  const themeBtn = document.getElementById('themeToggleBtn');
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const next = resolveTheme() === 'dark' ? 'light' : 'dark';
      pref = next === getSystemTheme() ? 'auto' : next;
      saveValue(THEME_KEY, pref);
      applyAll();
    });

    themeBtn.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      pref = 'auto';
      saveValue(THEME_KEY, 'auto');
      applyAll();
    });
  }

  // Expose runtime palette switcher for archived 'forest' and 'amber' palettes
  window.__rasterTheme = {
    setLightPalette(name) {
      lightPalette = name === 'forest' ? 'forest' : 'lime';
      saveValue(LIGHT_PALETTE_KEY, lightPalette);
      applyAll();
    },
    setDarkPalette(name) {
      darkPalette = name === 'amber' ? 'amber' : 'lime';
      saveValue(DARK_PALETTE_KEY, darkPalette);
      applyAll();
    },
    setTheme(mode) {
      pref = mode === 'light' || mode === 'dark' ? mode : 'auto';
      saveValue(THEME_KEY, pref);
      applyAll();
    },
  };
}

initTheme();
