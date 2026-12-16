/**
 * The script that decides whether Google Tag Manager runs, and loads it. It goes inline in <head>
 * (app/layout.tsx), so a visit is counted from its first moment: most people who come from an ad
 * on a phone leave within seconds, before React has started.
 *
 * Everything marketing uses (Google Analytics and Ads, the Meta Pixel, Microsoft Clarity) runs
 * inside the container, so this one decision covers all of it.
 *
 * Who is measured, in this order:
 *   1. An answer given on this site wins: "granted" loads, "denied" does not (mb_consent cookie).
 *   2. A browser that sends Global Privacy Control has said no.
 *   3. In the EEA, the UK and Switzerland the law wants a yes first: nothing loads until Accept.
 *   4. Everywhere else it loads, and "Cookie settings" in the footer turns it off.
 *
 * Where someone is comes from their device's time zone: no lookup, nothing sent anywhere. Google's
 * own tags get a second check by address (the region list below), for a European whose device is
 * set to another zone.
 *
 * The app's sign-up page follows the same rules with its own copy of this script, in
 * frontend/index.html of the app repository. Change both together.
 *
 * Plain browser JavaScript in a string, because it is written into the page as is.
 * scripts/test-tag-loader.mjs runs this exact text.
 */
export const TAG_LOADER = `(function () {
  var HOSTS = ['meetbrains.ai', 'www.meetbrains.ai'];
  var ASK_FIRST = /^(Europe\\/|Arctic\\/Longyearbyen$|Asia\\/(Nicosia|Famagusta)$|Africa\\/Ceuta$|Atlantic\\/(Azores|Canary|Faeroe|Faroe|Madeira|Reykjavik)$|America\\/(Cayenne|Guadeloupe|Marigot|Martinique)$|Indian\\/(Mayotte|Reunion)$)/;
  var ASK_FIRST_COUNTRIES = 'AT BE BG CH CY CZ DE DK EE ES FI FR GB GF GP GR HR HU IE IS IT LI LT LU LV MF MQ MT NL NO PL PT RE RO SE SI SK YT'.split(' ');
  var w = window, d = document, zone = '';
  try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}

  function gtag() { w.dataLayer.push(arguments); }
  function all(value, extra) {
    var settings = { ad_storage: value, analytics_storage: value, ad_user_data: value, ad_personalization: value };
    if (extra) settings.region = extra;
    return settings;
  }

  var tags = w.mbTags = {
    loaded: false,
    // off: not our site. granted, denied: answered here. signal: Global Privacy Control.
    // ask: Europe, not answered yet. on: anywhere else, not answered.
    decision: function () {
      if (HOSTS.indexOf(location.hostname) === -1) return 'off';
      var answer = /(?:^|;\\s*)mb_consent=(granted|denied)(?:;|$)/.exec(d.cookie);
      if (answer) return answer[1];
      if (navigator.globalPrivacyControl === true) return 'signal';
      return ASK_FIRST.test(zone) ? 'ask' : 'on';
    },
    load: function () {
      var decision = tags.decision();
      if (tags.loaded || (decision !== 'granted' && decision !== 'on')) return;
      tags.loaded = true;
      w.dataLayer = w.dataLayer || [];
      if (decision === 'on') gtag('consent', 'default', all('denied', ASK_FIRST_COUNTRIES));
      gtag('consent', 'default', all('granted'));
      w.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
      var first = d.getElementsByTagName('script')[0], script = d.createElement('script');
      script.async = true;
      script.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-P32VTVGN';
      first.parentNode.insertBefore(script, first);
    },
    // A choice made while the tags are already running.
    update: function (value) { if (tags.loaded) gtag('consent', 'update', all(value)); }
  };
  tags.load();
})();`;
