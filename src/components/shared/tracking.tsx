"use client";

/**
 * Google Tag Manager and Meta Pixel, loaded only after the visitor accepts.
 *
 * When tracking starts: on meetbrains.ai and www.meetbrains.ai only, and only once the visitor has
 * pressed Accept on the banner (now, or on an earlier visit within six months). Before that, and
 * after Reject, nothing from Google or Meta is requested. Withdrawing consent through "Cookie
 * settings" deletes their cookies and reloads the page without them.
 *
 * Page views:
 * - Meta: the base code sends one PageView for the page it loads on; each later client-side
 *   navigation (Next.js changes the path without a page load) sends one more. Fragment links
 *   such as #pricing are not page views and send nothing.
 * - Google: nothing is pushed for navigations. The container's Google tag already records them
 *   from browser history changes (enhanced measurement); a second signal would double-count.
 *
 * Data: Meta's automatic configuration (button-click and page-metadata events, which also carries
 * automatic advanced matching) is turned off, and no user data is passed to either service. Google's
 * ad_user_data consent stays denied, so the container's user-provided data collection (which can
 * scan pages for emails and phone numbers) does not send any.
 */
import { useEffect, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  OPEN_SETTINGS_EVENT,
  clearTrackingCookies,
  consentSnapshot,
  openCookieSettings,
  serverConsentSnapshot,
  subscribeConsent,
  writeConsent,
} from "@/lib/consent";
import { installGoogleTagManager, installMetaPixelBase } from "@/lib/vendor-snippets";

const GTM_ID = "GTM-P32VTVGN";
const META_PIXEL_ID = "1834129774751421";

type TrackingWindow = Window & {
  dataLayer?: unknown[];
  fbq?: (...args: unknown[]) => void;
};

// Module state, not component state: effects can run twice in development, and the tags must be
// installed, and each page view sent, exactly once per page load.
let tagsLoaded = false;
let lastTrackedPath: string | null = null;

// eslint-disable-next-line @typescript-eslint/no-unused-vars
function gtag(..._args: unknown[]) {
  const w = window as TrackingWindow;
  w.dataLayer = w.dataLayer || [];
  // gtag commands must be pushed as the arguments object, as Google's own snippet does.
  // eslint-disable-next-line prefer-rest-params
  w.dataLayer.push(arguments);
}

function loadTags() {
  if (tagsLoaded) return;
  tagsLoaded = true;
  lastTrackedPath = window.location.pathname;

  // Only reached after Accept. User-provided data (emails, phone numbers) is never sent to Google.
  gtag("consent", "default", {
    analytics_storage: "granted",
    ad_storage: "granted",
    ad_personalization: "granted",
    ad_user_data: "denied",
  });

  installGoogleTagManager(GTM_ID);
  installMetaPixelBase();
  const fbq = (window as TrackingWindow).fbq!;
  // The pixel otherwise sends its own PageView on every browser-history change, including
  // in-page links like #pricing (measured: 2 extra PageViews for two menu clicks). Page views
  // are sent from here instead: one per load, one per real navigation.
  // The pixel also drops every PageView after the first in one page load, which would lose the
  // ones sent for client-side navigations. Repeats are prevented below instead (lastTrackedPath).
  Object.assign(fbq, { disablePushState: true, allowDuplicatePageViews: true });
  fbq("set", "autoConfig", false, META_PIXEL_ID); // before init, or it has no effect
  fbq("init", META_PIXEL_ID);
  fbq("track", "PageView");
  // Meta's <noscript> image and GTM's <noscript> iframe are left out on purpose: without
  // JavaScript there is no banner to accept, so they would track people who never agreed.
}

function withdraw() {
  if (tagsLoaded) {
    gtag("consent", "update", {
      analytics_storage: "denied",
      ad_storage: "denied",
      ad_personalization: "denied",
      ad_user_data: "denied",
    });
    (window as TrackingWindow).fbq?.("consent", "revoke");
  }
  clearTrackingCookies();
}

export function Tracking() {
  const pathname = usePathname();
  // The cookie is only readable in the browser; the server renders no banner.
  const consent = useSyncExternalStore(subscribeConsent, consentSnapshot, serverConsentSnapshot);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    if (consent === "granted") loadTags();
  }, [consent]);

  useEffect(() => {
    const open = () => setSettingsOpen(true);
    window.addEventListener(OPEN_SETTINGS_EVENT, open);
    return () => window.removeEventListener(OPEN_SETTINGS_EVENT, open);
  }, []);

  // One Meta PageView per client-side navigation to a new path. Next.js updates the address bar
  // just after this effect runs, and the pixel reads the page URL from it: sent at once, the
  // PageView carried the previous page's URL and the pixel dropped it as a repeat. So it waits
  // for the address bar to show the new path.
  useEffect(() => {
    if (!tagsLoaded || pathname === lastTrackedPath) return;
    lastTrackedPath = pathname;
    let tries = 0;
    const send = () => {
      if (window.location.pathname !== pathname && tries++ < 20) {
        timer = window.setTimeout(send, 50);
        return;
      }
      (window as TrackingWindow).fbq?.("track", "PageView");
    };
    let timer = window.setTimeout(send, 0);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  const accept = () => {
    setSettingsOpen(false);
    writeConsent("granted");
    loadTags();
  };

  const reject = () => {
    const wasLoaded = tagsLoaded;
    setSettingsOpen(false);
    writeConsent("denied");
    withdraw();
    // Scripts already running cannot be unloaded; a fresh page starts without them.
    if (wasLoaded) window.location.reload();
  };

  if (consent === "off" || (consent !== "unset" && !settingsOpen)) return null;
  const choice = consent === "unset" ? null : consent;

  return (
    <div
      role="region"
      aria-label="Cookie consent"
      className="fixed inset-x-4 bottom-4 z-[60] mx-auto max-w-xl rounded-xl border border-border bg-card p-5 text-card-foreground shadow-lg sm:inset-x-6"
      style={{ marginBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <p className="text-sm font-semibold">Measurement and advertising cookies</p>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        With your permission, we use Google (Tag Manager, Analytics, Ads) and the Meta Pixel to
        count visits to this site and measure our advertising. Nothing from them loads unless you
        accept. Meeting content is never involved. You can change this any time under Cookie
        settings.{" "}
        <a href="/privacy#cookies" className="text-foreground underline underline-offset-4 hover:no-underline">
          Privacy policy
        </a>
      </p>
      {choice && (
        <p className="mt-2 text-xs text-muted-foreground">
          Current choice: {choice === "granted" ? "accepted" : "rejected"}.
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-3">
        <Button id="cookie-reject" variant="outline" onClick={reject} className="min-w-28 flex-1 sm:flex-none">
          Reject
        </Button>
        <Button id="cookie-accept" onClick={accept} className="min-w-28 flex-1 sm:flex-none">
          Accept
        </Button>
      </div>
    </div>
  );
}

/** A "Cookie settings" control for footers. */
export function CookieSettingsButton({ className }: { className?: string }) {
  return (
    <button
      type="button"
      onClick={openCookieSettings}
      className={className}
    >
      Cookie settings
    </button>
  );
}
