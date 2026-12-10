import { type Plan, sortPlans } from "@/lib/plans";

// The app's own plan list, the one its Billing page shows. MEETBRAINS_API_URL is set on the
// production container; the build (on GitHub's runner) uses the default.
const API = (process.env.MEETBRAINS_API_URL ?? "https://app.meetbrains.ai").replace(/\/$/, "");

/**
 * https://app.meetbrains.ai/api/billing/plans/ as it read on 11 Dec 2026. Used only when a build
 * cannot reach the API, so the section never ships empty. Once deployed, the page refreshes from
 * the API every few minutes and keeps its last good copy when the API does not answer.
 */
const SNAPSHOT: Plan[] = [
  {
    tier: "free", name: "Free", price_monthly: "0.00", price_annual_monthly: "0.00",
    meetings_included: 1, max_meeting_duration_minutes: 30, max_concurrent_meetings: 1,
    max_agent_profiles: 1, max_knowledge_bases: 1, max_participation_level: 2, contact_sales: false,
    features: { sso: false, api_access: false, ai_assistant: false, calendar_sync: false, live_override: false, platforms_meet: true, platforms_zoom: true, platforms_teams: false, voice_selection: false },
  },
  {
    tier: "starter", name: "Starter", price_monthly: "35.00", price_annual_monthly: "30.00",
    meetings_included: 8, max_meeting_duration_minutes: 45, max_concurrent_meetings: 1,
    max_agent_profiles: 2, max_knowledge_bases: 2, max_participation_level: 3, contact_sales: false,
    features: { sso: false, api_access: false, ai_assistant: false, calendar_sync: true, live_override: false, platforms_meet: true, platforms_zoom: true, platforms_teams: false, voice_selection: true },
  },
  {
    tier: "pro", name: "Pro", price_monthly: "115.00", price_annual_monthly: "100.00",
    meetings_included: 20, max_meeting_duration_minutes: 60, max_concurrent_meetings: 2,
    max_agent_profiles: 5, max_knowledge_bases: 5, max_participation_level: 5, contact_sales: false,
    features: { sso: false, api_access: false, ai_assistant: false, calendar_sync: true, live_override: true, platforms_meet: true, platforms_zoom: true, platforms_teams: true, voice_selection: true },
  },
  {
    tier: "business", name: "Business", price_monthly: "230.00", price_annual_monthly: "200.00",
    meetings_included: 40, max_meeting_duration_minutes: 60, max_concurrent_meetings: 3,
    max_agent_profiles: 20, max_knowledge_bases: 20, max_participation_level: 5, contact_sales: false,
    features: { sso: true, api_access: true, ai_assistant: true, calendar_sync: true, live_override: true, platforms_meet: true, platforms_zoom: true, platforms_teams: true, voice_selection: true },
  },
  {
    tier: "enterprise", name: "Enterprise", price_monthly: "0.00", price_annual_monthly: "0.00",
    meetings_included: 999999, max_meeting_duration_minutes: 999999, max_concurrent_meetings: 999999,
    max_agent_profiles: 999999, max_knowledge_bases: 999999, max_participation_level: 5, contact_sales: true,
    features: { sso: true, api_access: true, ai_assistant: true, calendar_sync: true, live_override: true, platforms_meet: true, platforms_zoom: true, platforms_teams: true, voice_selection: true },
  },
];

function isPlan(value: unknown): value is Plan {
  const p = value as Plan;
  return (
    !!p && typeof p.tier === "string" && typeof p.name === "string" &&
    typeof p.price_monthly === "string" && typeof p.price_annual_monthly === "string" &&
    typeof p.meetings_included === "number" && typeof p.max_meeting_duration_minutes === "number" &&
    typeof p.max_concurrent_meetings === "number" && typeof p.max_agent_profiles === "number" &&
    typeof p.max_knowledge_bases === "number" && typeof p.max_participation_level === "number" &&
    typeof p.contact_sales === "boolean" && !!p.features && typeof p.features === "object"
  );
}

export async function getPlans(): Promise<Plan[]> {
  try {
    const res = await fetch(`${API}/api/billing/plans/`, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`the plans API answered ${res.status}`);
    const body = await res.json();
    const list: unknown[] = Array.isArray(body) ? body : Array.isArray(body?.results) ? body.results : [];
    const plans = list.filter(isPlan).filter((p) => p.is_active !== false);
    if (plans.length === 0) throw new Error("the plans API returned no plans");
    return sortPlans(plans);
  } catch (error) {
    // While the site is running, throwing keeps the last page that rendered with real plans:
    // Next.js serves it and tries again on a later request. Only a build falls back to the copy.
    if (process.env.NEXT_PHASE !== "phase-production-build") throw error;
    console.warn(`Pricing: built from the saved plan list, because ${String(error)}`);
    return sortPlans(SNAPSHOT);
  }
}
