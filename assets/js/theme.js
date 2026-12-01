(() => {
  const root = document.documentElement;
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
  const themeKey = 'tianyaowei-theme';
  let selectedTheme = null;
  let themeButton;

  try {
    const saved = localStorage.getItem(themeKey);
    if (saved === 'light' || saved === 'dark') selectedTheme = saved;
  } catch {
    // System preference still applies when storage is unavailable.
  }

  function updateTheme() {
    const theme = selectedTheme || (systemTheme.matches ? 'dark' : 'light');
    root.dataset.theme = theme;
    themeButton?.setAttribute('aria-pressed', String(theme === 'dark'));
  }

  updateTheme();
  systemTheme.addEventListener('change', updateTheme);

  document.addEventListener('DOMContentLoaded', () => {
    themeButton = document.querySelector('.theme-toggle');
    if (!themeButton) return;

    themeButton.addEventListener('click', () => {
      selectedTheme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem(themeKey, selectedTheme);
      } catch {
        // Keep the selected theme for this page without persistent storage.
      }
      updateTheme();
    });

    updateTheme();
    themeButton.hidden = false;
  }, { once: true });
})();
