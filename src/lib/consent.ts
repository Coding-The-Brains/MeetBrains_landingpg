/**
 * The visitor's answer to "may we use Google and Meta measurement on this site?"
 *
 * Kept in a first-party cookie scoped to .meetbrains.ai, so one answer covers both meetbrains.ai
 * and www.meetbrains.ai (both serve this site); localStorage would ask again on each of them.
 * No answer means no tracking: nothing from Google or Meta is loaded until the visitor accepts.
 */
export type ConsentChoice = "granted" | "denied";

const COOKIE = "mb_consent";
const KEEP_FOR_S = 60 * 60 * 24 * 180; // asked again after six months

/** The production hosts of this site. Previews, localhost and other domains never load tags. */
export const TRACKING_HOSTS = ["meetbrains.ai", "www.meetbrains.ai"];

export function trackingAllowedHere(): boolean {
  return TRACKING_HOSTS.includes(window.location.hostname);
}

function domainAttribute(): string {
  const host = window.location.hostname;
  return host === "meetbrains.ai" || host.endsWith(".meetbrains.ai") ? "; Domain=.meetbrains.ai" : "";
}

export function readConsent(): ConsentChoice | null {
  const match = document.cookie.match(/(?:^|;\s*)mb_consent=(granted|denied)(?:;|$)/);
  return match ? (match[1] as ConsentChoice) : null;
}

export function writeConsent(choice: ConsentChoice): void {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${COOKIE}=${choice}; Max-Age=${KEEP_FOR_S}; Path=/; SameSite=Lax${secure}${domainAttribute()}`;
  listeners.forEach((listener) => listener());
}

/**
 * For React's useSyncExternalStore. "off" on the server and on hosts that never load tags;
 * "unset" until the visitor answers.
 */
export type ConsentState = ConsentChoice | "unset" | "off";
const listeners = new Set<() => void>();

export function subscribeConsent(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function consentSnapshot(): ConsentState {
  if (!trackingAllowedHere()) return "off";
  return readConsent() ?? "unset";
}

export function serverConsentSnapshot(): ConsentState {
  return "off";
}

/** Remove the cookies Google and Meta set on this site, after consent is withdrawn. */
export function clearTrackingCookies(): void {
  const names = document.cookie
    .split(";")
    .map((part) => part.split("=")[0].trim())
    .filter((name) => /^(_ga|_gid|_gat|_gcl_|_gac|_fbp|_fbc)/.test(name));
  const host = window.location.hostname;
  const domains = ["", `; Domain=${host}`, "; Domain=.meetbrains.ai", `; Domain=.${host}`];
  for (const name of names) {
    for (const domain of domains) {
      document.cookie = `${name}=; Max-Age=0; Path=/${domain}`;
    }
  }
}

/** Opens the consent banner from anywhere on the page (footer and legal pages link to it). */
export const OPEN_SETTINGS_EVENT = "meetbrains:cookie-settings";

export function openCookieSettings(): void {
  window.dispatchEvent(new Event(OPEN_SETTINGS_EVENT));
}
