"use client";

/**
 * Google Tag Manager, loaded only after the visitor accepts.
 *
 * The Meta Pixel is not installed here. Marketing runs it inside the GTM container
 * (GTM-P32VTVGN), together with Google's tags, so this file loads one thing: the container.
 * Installing the pixel here as well would send every page view to Meta twice.
 *
 * When tracking starts: on meetbrains.ai and www.meetbrains.ai only, and only once the visitor has
 * pressed Accept on the banner (now, or on an earlier visit within six months). Before that, and
 * after Reject, nothing from Google or Meta is requested. Withdrawing consent through "Cookie
 * settings" deletes their cookies and reloads the page without them. The app at app.meetbrains.ai
 * reads the same answer (the mb_consent cookie is set on .meetbrains.ai) and follows it.
 *
 * Page views: nothing is pushed for client-side navigations. The container records them from
 * browser history changes; a second signal would double-count.
 *
 * Data: no user data is passed to the container, and Google's ad_user_data consent stays denied,
 * so the container's user-provided data collection (which can scan pages for emails and phone
 * numbers) does not send any.
 */
import { useEffect, useState, useSyncExternalStore } from "react";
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
import { installGoogleTagManager } from "@/lib/vendor-snippets";

const GTM_ID = "GTM-P32VTVGN";

type TrackingWindow = Window & {
  dataLayer?: unknown[];
};

// Module state, not component state: effects can run twice in development, and the container
// must be installed exactly once per page load.
let tagsLoaded = false;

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

  // Only reached after Accept. User-provided data (emails, phone numbers) is never sent to Google.
  gtag("consent", "default", {
    analytics_storage: "granted",
    ad_storage: "granted",
    ad_personalization: "granted",
    ad_user_data: "denied",
  });

  installGoogleTagManager(GTM_ID);
  // GTM's <noscript> iframe is left out on purpose: without JavaScript there is no banner to
  // accept, so it would track people who never agreed.
}

function withdraw() {
  if (tagsLoaded) {
    gtag("consent", "update", {
      analytics_storage: "denied",
      ad_storage: "denied",
      ad_personalization: "denied",
      ad_user_data: "denied",
    });
  }
  // Includes the _fbp/_fbc cookies the pixel sets when the container runs it.
  clearTrackingCookies();
}

export function Tracking() {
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
        count visits to this site and the MeetBrains app and measure our advertising. Nothing from
        them loads unless you accept. Meeting content is never involved. You can change this any
        time under Cookie settings.{" "}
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
