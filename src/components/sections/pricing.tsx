import { getPlans } from "@/lib/get-plans";
import { PricingSection } from "@/components/sections/pricing-section";

/**
 * Pricing, read from the app's own plan list (see get-plans.ts), so the plans, prices and
 * features here are always the ones the app's Billing page shows and charges.
 */
export async function Pricing() {
  const plans = await getPlans();
  return <PricingSection plans={plans} />;
}
