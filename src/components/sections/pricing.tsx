"use client";

import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SIGNUP_URL } from "@/components/shared/signup-cta";
import { cn } from "@/lib/utils";

// Keep in step with what the app sells: https://app.meetbrains.ai/api/billing/plans/
const plans = [
  {
    name: "Free",
    price: "$0",
    yearly: "No credit card required",
    meetings: "1 meeting a month",
    length: "Up to 30 minutes",
    features: [
      "Zoom and Meet",
      "Speaks when spoken to",
      "1 agent, 1 knowledge base",
    ],
  },
  {
    name: "Starter",
    price: "$35",
    yearly: "or $360 a year ($30 a month)",
    meetings: "8 meetings a month",
    length: "Up to 45 minutes each",
    features: [
      "Zoom and Meet",
      "Joins in on open questions",
      "2 agents, 2 knowledge bases",
      "Choice of 8 voices",
    ],
  },
  {
    name: "Pro",
    tag: "Includes Teams",
    price: "$115",
    yearly: "or $1,200 a year ($100 a month)",
    meetings: "20 meetings a month",
    length: "Up to 60 minutes each",
    features: [
      "Zoom, Meet and Teams",
      "Can speak up on its own",
      "5 agents, 5 knowledge bases",
      "Choice of 8 voices",
      "2 meetings at the same time",
    ],
  },
  {
    name: "Business",
    price: "$230",
    yearly: "or $2,400 a year ($200 a month)",
    meetings: "40 meetings a month",
    length: "Up to 60 minutes each",
    features: [
      "Zoom, Meet and Teams",
      "Can speak up on its own",
      "20 agents, 20 knowledge bases",
      "Choice of 8 voices",
      "3 meetings at the same time",
      "Brainy, the in-app assistant",
    ],
  },
];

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
    <span ref={ref} className="text-4xl font-extrabold tracking-[-0.02em] tabular-nums">
      <span className="sr-only">{price}</span>
      <span
        aria-hidden="true"
        className="inline-flex items-start h-[1.1em] leading-[1.1] overflow-hidden [mask-image:linear-gradient(transparent,#000_15%,#000_85%,transparent)]"
      >
        {[...price].map((char, i) => (
          <span
            key={i}
            data-reel={
              char === "$" ? char : Array.from({ length: 20 }, (_, n) => (Number(char) + n) % 10).join("\n")
            }
            style={{ animationDuration: `${0.8 + i * 0.15}s` }}
            className={cn(
              "before:content-[attr(data-reel)] before:whitespace-pre",
              inView && char !== "$" && "animate-price-roll"
            )}
          />
        ))}
      </span>
    </span>
  );
}

export function Pricing() {
  return (
    <section id="pricing" className="py-20 sm:py-28 bg-muted relative section-glow-top">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12 sm:mb-16"
        >
          <span className="text-xs font-bold font-mono uppercase tracking-[0.2em] text-primary">
            Pricing
          </span>
          <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-[-0.02em]">
            Try it free. Plans from $35 a month.
          </h2>
          <p className="mt-4 text-base text-muted-foreground max-w-lg mx-auto leading-relaxed">
            Free gives you one meeting every month. Move up for more meetings,
            longer ones, or Microsoft Teams.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.05 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5"
        >
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={cn(
                "flex flex-col rounded-2xl border bg-card p-6 shadow-[0_1px_4px_rgba(0,0,0,0.04)]",
                plan.tag ? "border-primary" : "border-border"
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-foreground">{plan.name}</h3>
                {plan.tag && (
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-secondary text-secondary-foreground whitespace-nowrap">
                    {plan.tag}
                  </span>
                )}
              </div>

              <p className="mt-3">
                <RollingPrice price={plan.price} />{" "}
                <span className="text-sm text-muted-foreground">a month</span>
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{plan.yearly}</p>

              <p className="mt-5 pt-5 border-t border-border text-sm font-semibold text-foreground">
                {plan.meetings}
              </p>
              <p className="text-sm text-muted-foreground">{plan.length}</p>

              <ul className="mt-4 mb-6 space-y-2.5">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-sm text-muted-foreground leading-snug">
                    <Check className="mt-0.5 w-4 h-4 shrink-0 text-primary" aria-hidden="true" />
                    {feature}
                  </li>
                ))}
              </ul>

              <Button
                asChild
                variant={plan.tag ? "default" : "outline"}
                className="mt-auto w-full h-11 rounded-xl cursor-pointer font-semibold"
              >
                <a href={plan.name === "Free" ? SIGNUP_URL : `${SIGNUP_URL}?next=/billing`} aria-label={`Get started with ${plan.name}`}>
                  Get started
                </a>
              </Button>
            </div>
          ))}
        </motion.div>

        <div className="mt-8 text-center text-sm text-muted-foreground leading-relaxed space-y-1">
          <p>
            Every plan starts with a free account. Pick a paid plan and you go
            straight to Billing to pay once you have signed up. Every meeting
            ends with a full report. Cancel any time. Prices are in US dollars.
          </p>
          <p>
            Extra meetings are $12 each, in packs of 5. Need more than 40 a month?{" "}
            <a
              href="mailto:hello@meetbrains.ai?subject=MeetBrains%20Enterprise"
              className="font-medium text-foreground underline underline-offset-4"
            >
              Contact us
            </a>
            .
          </p>
        </div>
      </div>
    </section>
  );
}
