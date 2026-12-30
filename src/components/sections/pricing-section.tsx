"use client";

import { useRef, useState } from "react";
import { useInView } from "framer-motion";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SIGNUP_URL } from "@/components/shared/signup-cta";
import { LEGAL_EMAIL } from "@/lib/contact";
import { cn } from "@/lib/utils";
import {
  type Cycle,
  type Plan,
  billedLine,
  cheapestMonthly,
  isPaid,
  maxSaving,
  planRows,
  priceFor,
} from "@/lib/plans";

const ENTERPRISE_MAIL = `mailto:${LEGAL_EMAIL}?subject=MeetBrains%20Enterprise`;

/**
 * The price, spinning down from higher numbers as it scrolls into view.
 *
 * A reel rests on its first digit, the real one, so the price is right before, after and without
 * the animation. The digits are CSS content: in the page's text the price is written once.
 */
function RollingPrice({ price }: { price: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });

  return (
    <span ref={ref} className="text-3xl font-extrabold tracking-[-0.02em] tabular-nums">
      <span className="sr-only">{price}</span>
      <span
        aria-hidden="true"
        className="inline-flex items-start h-[1.1em] leading-[1.1] overflow-hidden [mask-image:linear-gradient(transparent,#000_15%,#000_85%,transparent)]"
      >
        {[...price].map((char, i) => {
          const digit = /\d/.test(char);
          return (
            <span
              key={i}
              data-reel={digit ? Array.from({ length: 20 }, (_, n) => (Number(char) + n) % 10).join("\n") : char}
              style={{ animationDuration: `${0.8 + i * 0.15}s` }}
              className={cn(
                "before:content-[attr(data-reel)] before:whitespace-pre",
                inView && digit && "animate-price-roll"
              )}
            />
          );
        })}
      </span>
    </span>
  );
}

function CycleToggle({ cycle, onChange, saving }: { cycle: Cycle; onChange: (c: Cycle) => void; saving: number }) {
  return (
    <div
      role="group"
      aria-label="Billing cycle"
      className="inline-flex items-center gap-1 rounded-xl border border-border bg-card p-1"
    >
      {(["monthly", "annual"] as const).map((option) => (
        <button
          key={option}
          type="button"
          onClick={() => onChange(option)}
          aria-pressed={cycle === option}
          className={cn(
            "min-h-11 rounded-lg px-4 text-sm font-semibold transition-colors cursor-pointer",
            cycle === option
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          {option === "monthly" ? "Monthly" : "Annual"}
          {option === "annual" && saving > 0 && (
            <span className={cn("ml-1.5 text-xs font-medium", cycle === option ? "opacity-90" : "")}>
              save {saving}%
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

function PlanCard({ plan, cycle, featured }: { plan: Plan; cycle: Cycle; featured: boolean }) {
  const paid = isPaid(plan);
  const href = plan.contact_sales ? ENTERPRISE_MAIL : paid ? `${SIGNUP_URL}?next=/billing` : SIGNUP_URL;

  return (
    <div
      className={cn(
        "flex flex-col rounded-2xl border bg-card p-6 shadow-[0_1px_4px_rgba(0,0,0,0.04)]",
        featured ? "border-primary" : "border-border"
      )}
    >
      <h3 className="text-base font-bold text-foreground">{plan.name}</h3>

      <div className="mt-3 min-h-[3.25rem]">
        {plan.contact_sales ? (
          <>
            <p className="text-3xl font-extrabold tracking-[-0.02em]">Custom</p>
            <p className="mt-1 text-xs text-muted-foreground">priced for your team</p>
          </>
        ) : (
          <>
            <p>
              <RollingPrice key={cycle} price={priceFor(plan, cycle)} />
              <span className="text-sm text-muted-foreground">/mo</span>
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {paid ? billedLine(plan, cycle) : "No credit card required"}
            </p>
          </>
        )}
      </div>

      <ul className="mt-5 pt-5 mb-6 border-t border-border space-y-2.5">
        {planRows(plan).map((row) => (
          <li
            key={row.label}
            className={cn(
              "flex items-start gap-2 text-sm leading-snug",
              row.included ? "text-foreground" : "text-muted-foreground/70"
            )}
          >
            {row.included ? (
              <Check className="mt-0.5 w-4 h-4 shrink-0 text-primary" aria-hidden="true" />
            ) : (
              <X className="mt-0.5 w-4 h-4 shrink-0 text-muted-foreground/60" aria-hidden="true" />
            )}
            <span>
              {row.label}
              {!row.included && <span className="sr-only"> (not included)</span>}
            </span>
          </li>
        ))}
      </ul>

      <Button
        asChild
        variant={featured ? "default" : "outline"}
        className="mt-auto w-full h-11 rounded-xl cursor-pointer font-semibold"
      >
        <a href={href} aria-label={plan.contact_sales ? `Contact us about ${plan.name}` : `Get started with ${plan.name}`}>
          {plan.contact_sales ? "Contact us" : "Get started"}
        </a>
      </Button>
    </div>
  );
}

export function PricingSection({ plans }: { plans: Plan[] }) {
  const [cycle, setCycle] = useState<Cycle>("monthly");
  const saving = maxSaving(plans);
  const from = cheapestMonthly(plans);
  const free = plans.find((p) => p.tier === "free");

  return (
    <section id="pricing" className="render-when-near py-20 sm:py-28 bg-muted relative section-glow-top">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* No entrance animation here: it starts at opacity 0, so without JavaScript (or before it
            loads) the prices would be invisible. The prices still roll as they come into view. */}
        <div className="text-center mb-10 sm:mb-12">
          <span className="text-xs font-bold font-mono uppercase tracking-[0.2em] text-primary">
            Pricing
          </span>
          <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-[-0.02em]">
            {from ? `Try it free. Paid plans from ${from} a month.` : "Try it free."}
          </h2>
          <p className="mt-4 text-base text-muted-foreground max-w-lg mx-auto leading-relaxed">
            {free
              ? `Free gives you ${free.meetings_included === 1 ? "one meeting" : `${free.meetings_included} meetings`} every month. `
              : ""}
            Pay yearly and every paid plan costs less.
          </p>
          <div className="mt-6">
            <CycleToggle cycle={cycle} onChange={setCycle} saving={saving} />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          {plans.map((plan) => (
            <PlanCard key={plan.tier} plan={plan} cycle={cycle} featured={plan.tier === "pro"} />
          ))}
        </div>

        <div className="mt-8 text-center text-sm text-muted-foreground leading-relaxed space-y-1">
          <p>
            Every plan starts with a free account. Pick a paid plan and you go
            straight to Billing to pay once you have signed up. Every meeting
            ends with a full report. Cancel any time. Prices are in US dollars.
          </p>
          <p>Extra meetings are $12 each, in packs of 5.</p>
        </div>
      </div>
    </section>
  );
}
