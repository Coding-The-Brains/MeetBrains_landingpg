/**
 * The visitor's answer to "may we use Google, Meta and Microsoft measurement on this site?"
 *
 * Kept in a first-party cookie scoped to .meetbrains.ai, so one answer covers meetbrains.ai,
 * www.meetbrains.ai and the app's sign-up page. Who is measured without an answer, and who is asked
 * first, is decided in one place: lib/tag-loader.js, which runs in <head> as window.mbTags.
 */
export type ConsentChoice = "granted" | "denied";

/** See tag-loader.js: "on" is measured without having been asked, "ask" is asked first. */
export type ConsentState = ConsentChoice | "on" | "ask" | "signal" | "off";

declare global {
  interface Window {
    mbTags?: {
      loaded: boolean;
      decision: () => ConsentState;
      load: () => void;
      update: (value: ConsentChoice) => void;
    };
  }
}

const COOKIE = "mb_consent";
const KEEP_FOR_S = 60 * 60 * 24 * 180; // forgotten after six months

function domainAttribute(): string {
  const host = window.location.hostname;
  return host === "meetbrains.ai" || host.endsWith(".meetbrains.ai") ? "; Domain=.meetbrains.ai" : "";
}

export function writeConsent(choice: ConsentChoice): void {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${COOKIE}=${choice}; Max-Age=${KEEP_FOR_S}; Path=/; SameSite=Lax${secure}${domainAttribute()}`;
  listeners.forEach((listener) => listener());
}

// For React's useSyncExternalStore. "off" on the server.
const listeners = new Set<() => void>();

export function subscribeConsent(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function consentSnapshot(): ConsentState {
  return window.mbTags?.decision() ?? "off";
}

export function serverConsentSnapshot(): ConsentState {
  return "off";
}

/** Remove the cookies Google, Meta and Clarity set on this site, once the answer is no. */
export function clearTrackingCookies(): void {
  const names = document.cookie
    .split(";")
    .map((part) => part.split("=")[0].trim())
    .filter((name) => /^(_ga|_gid|_gat|_gcl_|_gac|_fbp|_fbc|_clck|_clsk)/.test(name));
  const host = window.location.hostname;
  const domains = ["", `; Domain=${host}`, "; Domain=.meetbrains.ai", `; Domain=.${host}`];
  for (const name of names) {
    for (const domain of domains) {
      document.cookie = `${name}=; Max-Age=0; Path=/${domain}`;
    }
  }
}

/** Opens the settings panel from anywhere on the page (footer and legal pages link to it). */
export const OPEN_SETTINGS_EVENT = "meetbrains:cookie-settings";

export function openCookieSettings(): void {
  window.dispatchEvent(new Event(OPEN_SETTINGS_EVENT));
}
