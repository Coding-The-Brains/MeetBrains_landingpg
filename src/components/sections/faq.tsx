import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SIGNUP_URL } from "@/components/shared/signup-cta";
import { getPlans } from "@/lib/get-plans";
import { CONTACT, channels, value } from "@/lib/contact";
import { buildFaq, faqJsonLd } from "@/lib/faq";
import { FaqAccordion } from "./faq-accordion";

/**
 * Short answers to what people ask before sending an AI to their meetings.
 *
 * The questions sit beside a heading that stays put while you read on a wide screen, and the
 * answers open one at a time (faq-accordion.tsx). The structured data is built from the same list
 * the page shows, so a question that is left out (see lib/faq.ts) is left out of both.
 */
export async function Faq() {
  const plans = await getPlans();
  const contactChannels = channels();
  const items = buildFaq(plans, {
    channels: contactChannels,
    replyTime: value(CONTACT.replyTime),
    refundPolicy: value(CONTACT.refundPolicy),
    dataRetention: value(CONTACT.dataRetention),
  });
  // JSON.stringify does not escape "<", so a "</script>" in an answer could end the tag early.
  const jsonLd = JSON.stringify(faqJsonLd(items)).replace(/</g, "\\u003c");

  const nudge = (
    <div className="flex flex-col items-start gap-3">
      <p className="text-sm text-muted-foreground">Easiest way to know: send it to a real meeting.</p>
      <Button asChild className="h-11 rounded-xl px-6 text-sm font-semibold gap-2">
        <a href={SIGNUP_URL}>
          Try it free
          <ArrowRight className="size-4" aria-hidden="true" />
        </a>
      </Button>
      {contactChannels.length > 0 && (
        <a
          href="#contact"
          className="text-sm font-medium text-foreground underline decoration-primary/50 underline-offset-4 hover:decoration-primary"
        >
          Or ask us directly
        </a>
      )}
    </div>
  );

  return (
    <section id="faq" aria-labelledby="faq-heading" className="render-when-near relative py-20 sm:py-28 section-glow-top">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <h2
            id="faq-heading"
            className="max-w-md text-balance text-3xl font-extrabold tracking-[-0.02em] sm:text-4xl"
          >
            Before it joins your next meeting
          </h2>
          <p className="mt-4 max-w-sm text-base leading-relaxed text-muted-foreground">
            The things people ask first, answered in a line or two.
          </p>
          <div className="mt-8 hidden lg:block">{nudge}</div>
        </div>

        <FaqAccordion items={items} />

        <div className="lg:hidden">{nudge}</div>
      </div>
    </section>
  );
}
