/**
 * The plans as the app sells them, described the way the app's Billing page describes them.
 *
 * The landing page used to keep its own hand-written copy of the plans. It drifted from the app:
 * different rows, features the app lists that the page left out, and no Enterprise plan. Now the
 * page reads the same plan list the app reads (get-plans.ts) and turns it into the same rows with
 * the same words, so a visitor sees on the landing page exactly what they later see in the app.
 *
 * Mirrors frontend/src/pages/Billing.tsx and frontend/src/lib/utils.ts in the app repository.
 */

export type Plan = {
  tier: string;
  name: string;
  price_monthly: string;
  price_annual_monthly: string;
  meetings_included: number;
  max_meeting_duration_minutes: number;
  max_concurrent_meetings: number;
  max_agent_profiles: number;
  max_knowledge_bases: number;
  max_participation_level: number;
  contact_sales: boolean;
  is_active?: boolean;
  features: Record<string, boolean>;
};

export type Cycle = "monthly" | "annual";

export const TIER_ORDER = ["free", "starter", "pro", "business", "enterprise"];

/** What each plan feature key means, in the words on the app's plan card. */
const FEATURE_LABELS: Record<string, string> = {
  sso: "SSO",
  api_access: "API access",
  platforms_meet: "Google Meet",
  platforms_zoom: "Zoom",
  platforms_teams: "Microsoft Teams",
  voice_selection: "Voice selection",
  calendar_sync: "Calendar sync",
  live_override: "Live override",
  ai_assistant: "Brainy AI assistant",
};

// Matches Plan.UNLIMITED on the server: a limit this high is shown as unlimited.
const UNLIMITED = 999_999;
const isUnlimited = (n: number) => Number(n) >= UNLIMITED - 100_000;
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const limit = (n: number, one: string, many: string, unlimited: string) =>
  isUnlimited(n) ? unlimited : plural(n, one, many);

export function sortPlans(plans: Plan[]): Plan[] {
  const rank = (p: Plan) => {
    const i = TIER_ORDER.indexOf(p.tier);
    return i === -1 ? TIER_ORDER.length : i;
  };
  return [...plans].sort((a, b) => rank(a) - rank(b));
}

/** The rows of a plan card, in the app's order and words. */
export function planRows(plan: Plan): { label: string; included: boolean }[] {
  return [
    { label: limit(plan.meetings_included, "meeting/mo", "meetings/mo", "Unlimited meetings"), included: true },
    { label: limit(plan.max_meeting_duration_minutes, "min max duration", "min max duration", "No meeting length limit"), included: true },
    { label: limit(plan.max_concurrent_meetings, "concurrent", "concurrent", "Unlimited concurrent meetings"), included: true },
    { label: limit(plan.max_agent_profiles, "agent profile", "agent profiles", "Unlimited agent profiles"), included: true },
    { label: limit(plan.max_knowledge_bases, "knowledge base", "knowledge bases", "Unlimited knowledge bases"), included: true },
    { label: `Level ${plan.max_participation_level} participation`, included: true },
    ...Object.entries(plan.features ?? {}).map(([key, on]) => ({
      label: FEATURE_LABELS[key] ?? key.replace(/_/g, " "),
      included: Boolean(on),
    })),
  ];
}

export const isPaid = (plan: Plan) => !plan.contact_sales && Number(plan.price_monthly) > 0;

/** "$35.00": the monthly rate for the cycle, as the app prints it. */
export const priceFor = (plan: Plan, cycle: Cycle) =>
  `$${cycle === "annual" ? plan.price_annual_monthly : plan.price_monthly}`;

/** The line under the price: what actually leaves the account. */
export const billedLine = (plan: Plan, cycle: Cycle) =>
  cycle === "annual"
    ? `$${(Number(plan.price_annual_monthly) * 12).toLocaleString("en-US")} billed yearly`
    : "billed monthly";

/** The headline discount, so the toggle can say what paying yearly is worth. */
export function maxSaving(plans: Plan[]): number {
  return plans.reduce((best, plan) => {
    const monthly = Number(plan.price_monthly);
    const annual = Number(plan.price_annual_monthly);
    if (!monthly || annual >= monthly) return best;
    return Math.max(best, Math.round(((monthly - annual) / monthly) * 100));
  }, 0);
}

/** "$35": the cheapest paid plan's monthly price, for the section's headline. */
export function cheapestMonthly(plans: Plan[]): string | null {
  const prices = plans.filter(isPaid).map((p) => Number(p.price_monthly));
  if (prices.length === 0) return null;
  const min = Math.min(...prices);
  return `$${Number.isInteger(min) ? min : min.toFixed(2)}`;
}
