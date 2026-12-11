/**
 * The vendor's own install snippet, verbatim apart from being wrapped in a function so it runs
 * only when called (after the visitor accepts; see components/shared/tracking.tsx).
 *
 * There is no Meta Pixel snippet here: the pixel runs inside the Google Tag Manager container.
 */

/** Google Tag Manager container snippet (the <head> part). */
export function installGoogleTagManager(containerId) {
  (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
  new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
  j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
  'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
  })(window,document,'script','dataLayer',containerId);
}
