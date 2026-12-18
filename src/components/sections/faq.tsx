import { Fragment } from "react";
import { ChevronDown } from "lucide-react";
import { getPlans } from "@/lib/get-plans";
import { CONTACT, channels, value } from "@/lib/contact";
import { type Paragraph, buildFaq, faqJsonLd } from "@/lib/faq";

/**
 * Questions and answers, as native disclosure widgets.
 *
 * <details> needs no JavaScript: the answers are in the page as sent, every question opens with
 * Enter or Space, and screen readers announce it as expandable. There is deliberately no entrance
 * animation, for the reason given in pricing-section.tsx: it would start at opacity 0 and leave the
 * text invisible until JavaScript arrives.
 *
 * The structured data is built from the same list the page shows, so a question that is left out
 * (see lib/faq.ts) is left out of both.
 */
export async function Faq() {
  const plans = await getPlans();
  const items = buildFaq(plans, {
    channels: channels(),
    replyTime: value(CONTACT.replyTime),
    refundPolicy: value(CONTACT.refundPolicy),
    dataRetention: value(CONTACT.dataRetention),
  });
  // JSON.stringify does not escape "<", so a "</script>" in an answer could end the tag early.
  const jsonLd = JSON.stringify(faqJsonLd(items)).replace(/</g, "\\u003c");

  return (
    <section id="faq" aria-labelledby="faq-heading" className="py-20 sm:py-28 relative section-glow-top">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-10 sm:mb-12">
          <span className="text-xs font-bold font-mono uppercase tracking-[0.2em] text-primary">FAQ</span>
          <h2 id="faq-heading" className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-[-0.02em]">
            Before you send it to a meeting
          </h2>
          <p className="mt-4 text-base text-muted-foreground max-w-lg mx-auto leading-relaxed">
            What people ask first about letting an AI agent into their calls.
          </p>
        </div>

        <div className="space-y-3">
          {items.map((item) => (
            <details
              key={item.id}
              id={`faq-${item.id}`}
              className="group scroll-mt-24 rounded-2xl border border-border bg-card shadow-[0_1px_4px_rgba(0,0,0,0.04)] transition-colors open:border-primary/40"
            >
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 rounded-2xl px-5 py-4 text-left text-base font-semibold text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
                <span>{item.question}</span>
                <ChevronDown
                  aria-hidden="true"
                  className="h-5 w-5 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180"
                />
              </summary>
              <Answer paragraphs={item.answer} />
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function Answer({ paragraphs }: { paragraphs: Paragraph[] }) {
  return (
    <div className="space-y-3 px-5 pb-5 text-sm sm:text-base leading-relaxed text-muted-foreground">
      {paragraphs.map((paragraph, i) => (
        <p key={i}>
          {paragraph.map((part, j) =>
            typeof part === "string" ? (
              <Fragment key={j}>{part}</Fragment>
            ) : (
              <a
                key={j}
                href={part.href}
                {...(/^https?:/i.test(part.href) ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className="font-medium text-foreground underline underline-offset-4 [overflow-wrap:anywhere] hover:no-underline"
              >
                {part.text}
              </a>
            )
          )}
        </p>
      ))}
    </div>
  );
}
