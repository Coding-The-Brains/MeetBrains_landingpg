/**
 * Draws the sections below the first screen right after the first screen has been painted.
 *
 * Until then those sections are skipped (content-visibility: auto, the render-when-near class in
 * globals.css): before the first paint a phone no longer lays out the whole page, only what is on
 * screen. Left on, though, content-visibility gets in the way afterwards. A skipped section only
 * holds a stand-in height, so a jump to #pricing or /#faq-free lands in the wrong place, and the
 * FAQ's sticky heading stops sticking. So the skipping ends as soon as the first screen is up: in
 * the gap before the page's JavaScript has arrived, the browser lays out the rest.
 *
 * It ends at once for a visit that arrives with a #link, and before any in-page link is followed.
 * Browsers that do not report paint timing end it at the load event.
 *
 * Plain browser JavaScript in a string, because it is written into <head> as is (app/layout.tsx).
 * scripts/test-first-screen.mjs runs this exact text.
 */
export const FIRST_SCREEN = `(function () {
  var root = document.documentElement, done = false;
  function drawRest() {
    if (done) return;
    done = true;
    root.classList.add('first-screen-shown');
  }
  if (location.hash) return drawRest();
  addEventListener('hashchange', drawRest);
  document.addEventListener('click', function (event) {
    var target = event.target;
    if (target && target.closest && target.closest('a[href*="#"]')) drawRest();
  }, true);
  try {
    new PerformanceObserver(function (list, observer) {
      var entries = list.getEntries();
      for (var i = 0; i < entries.length; i++) {
        if (entries[i].name === 'first-contentful-paint') {
          observer.disconnect();
          setTimeout(drawRest, 0);
          return;
        }
      }
    }).observe({ type: 'paint', buffered: true });
  } catch (e) {}
  addEventListener('load', drawRest);
})();`;
