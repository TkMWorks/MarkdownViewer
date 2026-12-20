// Runs before first paint (external file: the CSP allows no inline script), after the stylesheets.
// If the platform's shared theme did not load (a copy hosted elsewhere), mark the page so the app's
// own default dark palette applies. Where the theme is present nothing is set: the shared theme
// decides, following the visitor's OS light/dark setting. There is no manual Light/Dark switch.
(function () {
  var root = document.documentElement;
  try {
    localStorage.removeItem('mdv-mode'); // choice stored by an earlier version
  } catch (e) {
    /* storage blocked */
  }
  var themed = false;
  try {
    themed = getComputedStyle(root).getPropertyValue('--ink').trim() !== '';
  } catch (e) {
    /* treat as not themed */
  }
  if (!themed) root.setAttribute('data-fallback', '');
})();
