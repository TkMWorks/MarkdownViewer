// Runs before first paint (external file: the CSP allows no inline script), after the stylesheets.
// 1. If the platform's shared theme did not load (a copy hosted elsewhere), mark the page so the
//    app's own default dark palette applies and the Light/Dark switch is hidden.
// 2. Otherwise re-apply the visitor's saved Light/Dark choice. With no saved choice nothing is set
//    and the shared theme follows the OS setting.
(function () {
  var root = document.documentElement;
  var themed = false;
  try {
    themed = getComputedStyle(root).getPropertyValue('--ink').trim() !== '';
  } catch (e) {
    /* treat as not themed */
  }
  if (!themed) {
    root.setAttribute('data-fallback', '');
    return;
  }
  try {
    var saved = localStorage.getItem('mdv-mode');
    if (saved === 'light' || saved === 'dark') root.setAttribute('data-mode', saved);
  } catch (e) {
    /* storage blocked: follow the OS */
  }
})();
