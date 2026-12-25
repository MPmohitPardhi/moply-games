/* Boot: optional config override, storage, settings, loading screen. */
(function () {
  const FD = window.FD, UI = FD.UI, $ = UI.$;
  if (window.FD_CONFIG) Object.assign(FD.config, window.FD_CONFIG);
  FD.Storage.init();
  UI.applySettings();

  function boot() {
    UI.go('loading');
    FD.detectFlagBase().then((ok) => { if (!ok) UI.toast('Flag folder not found – check FD_CONFIG.flagBase'); warmUp(); });
  }
  function warmUp() {
    const fill = $('#load-fill'), text = $('#load-text'), btn = $('#load-start');
    // Warm the cache with a handful of well-known flags; failures are harmless (offline still works for text modes).
    const warm = ['fr', 'jp', 'br', 'in', 'us', 'de', 'it', 'ca', 'au', 'za'];
    let done = 0;
    const step = () => { done++; if (fill) fill.style.width = Math.round((done / (warm.length + 1)) * 100) + '%'; if (done >= warm.length + 1) ready(); };
    const msgs = ['Gathering clues…', 'Polishing the globe…', 'Sharpening magnifying glass…'];
    warm.forEach((c, i) => { const im = new Image(); im.onload = im.onerror = step; im.src = FD.flagUrl(c); if (i % 4 === 0 && text) text.textContent = msgs[(i / 4) | 0]; });
    setTimeout(step, 900); // minimum branded splash
    setTimeout(() => { if (done < warm.length + 1) { done = warm.length; step(); } }, 4000); // never hang on slow networks
    let shown = false;
    function ready() {
      if (shown) return; shown = true;
      if (text) text.textContent = navigator.onLine ? 'Ready!' : 'Offline mode – text quizzes work, flags may be missing';
      if (btn) { btn.classList.remove('hidden'); btn.focus({ preventScroll: true }); }
    }
  }
  window.addEventListener('online', () => UI.toast('Back online'));
  window.addEventListener('offline', () => UI.toast('You are offline – some flag images may not load'));
  document.addEventListener('keydown', (e) => { if (UI.current === 'loading' && (e.key === 'Enter' || e.key === ' ')) { const b = $('#load-start'); if (b && !b.classList.contains('hidden')) { e.preventDefault(); b.click(); } } });
  // Prevent pull-to-refresh / page scroll while playing
  document.addEventListener('touchmove', (e) => { if (document.body.classList.contains('playing') && !e.target.closest('.stage,.aclist,.modal')) e.preventDefault(); }, { passive: false });
  // Pause globe when tab hidden handled in globe.js; stop heavy work on blur
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
