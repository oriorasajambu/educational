// Runs in any browser, however old, so it uses only old words. It shows the friendly page when the
// game can't start: before Chrome 111, Safari 16.4 and Firefox 128.
(function () {
  var isNew =
    window.CSS &&
    CSS.supports &&
    CSS.supports('color', 'color-mix(in srgb, red, red)') &&
    CSS.supports('selector(:has(a))') &&
    'findLast' in Array.prototype;
  if (isNew) return;
  var page = document.getElementById('too-old');
  page.hidden = false;
  page.style.cssText = 'padding:24px;background:#fff;color:#17313e;font:20px sans-serif';
})();
