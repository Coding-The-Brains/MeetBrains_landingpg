"use client";

/**
 * The cookie banner and the "Cookie settings" panel.
 *
 * The tags themselves are loaded by lib/tag-loader.js, inline in <head>, which also holds the rules
 * for who is measured. This component only asks the question where it has to be asked first (the
 * EEA, the UK and Switzerland) and lets anyone change the answer.
 *
 * Nothing here sends events. The Meta Pixel, Google Analytics, Google Ads and Clarity all run inside
 * the Google Tag Manager container, which records page views and clicks by itself; a second signal
 * from the page would count them twice. There is no <noscript> iframe: without JavaScript there is
 * no way to say no.
 */
import { useEffect, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import {
  OPEN_SETTINGS_EVENT,
  type ConsentState,
  clearTrackingCookies,
  consentSnapshot,
  openCookieSettings,
  serverConsentSnapshot,
  subscribeConsent,
  writeConsent,
} from "@/lib/consent";

/** What the panel says about where things stand, before and after an answer. */
const STANDING: Record<Exclude<ConsentState, "off">, string> = {
  ask: "Nothing from them loads unless you accept.",
  on: "They are on unless you reject them here.",
  signal: "They are off, because your browser sends a Global Privacy Control signal.",
  granted: "You accepted them.",
  denied: "You rejected them, so they are off.",
};

export function Tracking() {
  // The cookie and the time zone are only readable in the browser; the server renders no banner.
  const consent = useSyncExternalStore(subscribeConsent, consentSnapshot, serverConsentSnapshot);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Tags that were running when someone said no can write a last cookie on their way out.
  useEffect(() => {
    if (consent === "denied" || consent === "signal") clearTrackingCookies();
  }, [consent]);

  useEffect(() => {
    const open = () => setSettingsOpen(true);
    window.addEventListener(OPEN_SETTINGS_EVENT, open);
    return () => window.removeEventListener(OPEN_SETTINGS_EVENT, open);
  }, []);

  const accept = () => {
    setSettingsOpen(false);
    writeConsent("granted");
    window.mbTags?.update("granted");
    window.mbTags?.load();
  };

  const reject = () => {
    setSettingsOpen(false);
    writeConsent("denied");
    window.mbTags?.update("denied");
    clearTrackingCookies();
    // Scripts already running cannot be unloaded; a fresh page starts without them.
    if (window.mbTags?.loaded) window.location.reload();
  };

  if (consent === "off" || (consent !== "ask" && !settingsOpen)) return null;

  return (
    <div
      role="region"
      aria-label="Cookie consent"
      className="fixed inset-x-4 bottom-4 z-[60] mx-auto max-w-xl rounded-xl border border-border bg-card p-5 text-card-foreground shadow-lg sm:inset-x-6"
      style={{ marginBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <p className="text-sm font-semibold">Measurement and advertising cookies</p>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        We use Google (Tag Manager, Analytics, Ads), the Meta Pixel and Microsoft Clarity on this
        site and our sign-up page to count visits, see how the pages are used, and measure our
        advertising. {STANDING[consent]} Your meetings are never involved.{" "}
        <a href="/privacy#cookies" className="text-foreground underline underline-offset-4 hover:no-underline">
          Privacy policy
        </a>
      </p>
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
    <button type="button" onClick={openCookieSettings} className={className}>
      Cookie settings
    </button>
  );
}
