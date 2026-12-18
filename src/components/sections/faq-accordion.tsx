"use client";

import { Fragment, useEffect, useState } from "react";
import { Accordion } from "radix-ui";
import { motion, useReducedMotion } from "framer-motion";
import { Plus } from "lucide-react";
import type { FaqItem, Paragraph } from "@/lib/faq";

const EASE = [0.16, 1, 0.3, 1] as const;
// The whole answer is readable within this long, however many words it has.
const MAX_STAGGER_S = 0.3;

type Token = { key: string; text: string; href?: string };

/** An answer as one token per word (a link stays one token), so it can arrive like a live caption. */
function tokens(paragraph: Paragraph, p: number): Token[] {
  const out: Token[] = [];
  paragraph.forEach((part, j) => {
    if (typeof part !== "string") {
      out.push({ key: `${p}-${j}`, text: part.text, href: part.href });
      return;
    }
    part.split(/(\s+)/).forEach((piece, k) => {
      if (piece) out.push({ key: `${p}-${j}-${k}`, text: piece });
    });
  });
  return out;
}

function Words({ paragraphs, arrive }: { paragraphs: Paragraph[]; arrive: boolean }) {
  const reduce = useReducedMotion();
  const animate = arrive && !reduce;
  const all = paragraphs.map(tokens);
  const count = all.reduce((n, list) => n + list.filter((t) => t.text.trim()).length, 0);
  const step = Math.min(0.016, MAX_STAGGER_S / Math.max(count, 1));
  let index = 0;

  return (
    <div className="space-y-2 pb-6 pr-12 text-[15px] leading-relaxed text-muted-foreground sm:text-base max-w-[60ch]">
      {all.map((list, p) => (
        <p key={p}>
          {list.map((token) => {
            if (!token.text.trim()) return <Fragment key={token.key}>{token.text}</Fragment>;
            const delay = 0.05 + index++ * step;
            const body = token.href ? (
              <a
                href={token.href}
                {...(/^https?:/i.test(token.href) ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className="font-medium text-foreground underline decoration-primary/50 underline-offset-4 transition-colors hover:decoration-primary"
              >
                {token.text}
              </a>
            ) : (
              token.text
            );
            if (!animate) return <span key={token.key}>{body}</span>;
            return (
              <motion.span
                key={token.key}
                className="inline-block"
                initial={{ opacity: 0, y: 4, filter: "blur(6px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{ duration: 0.4, delay, ease: EASE }}
              >
                {body}
              </motion.span>
            );
          })}
        </p>
      ))}
    </div>
  );
}

/**
 * One question open at a time. Opening one is the moment the section is about: the panel slides
 * open and the answer arrives word by word, sharpening out of a blur the way live captions do in a
 * meeting. Everything else stays still.
 *
 * Radix gives the buttons, the expanded state, Up/Down/Home/End between questions, and the height
 * animation's measured size. The first answer is open from the start and never animates, so the
 * page as served (and with no JavaScript) still shows a real answer.
 */
export function FaqAccordion({ items }: { items: FaqItem[] }) {
  const [open, setOpen] = useState<string>(items[0]?.id ?? "");
  const [touched, setTouched] = useState(false);

  // Open the question a link points at (/#faq-free), on arrival and when the hash changes.
  useEffect(() => {
    const fromHash = () => {
      const id = window.location.hash.replace(/^#faq-/, "");
      if (id !== window.location.hash && items.some((item) => item.id === id)) setOpen(id);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [items]);

  return (
    <Accordion.Root
      type="single"
      collapsible
      value={open}
      onValueChange={(value) => {
        setTouched(true);
        setOpen(value);
      }}
      className="-mx-3 sm:-mx-5"
    >
      {items.map((item) => (
        <Accordion.Item
          key={item.id}
          value={item.id}
          id={`faq-${item.id}`}
          // The open question lifts into a card. Hairlines sit between questions, inset from the
          // card's corners, and step aside for the open one and the one above it.
          className="group relative scroll-mt-28 rounded-2xl px-3 transition-[background-color,box-shadow] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] after:absolute after:inset-x-3 after:bottom-0 after:h-px after:bg-border after:transition-opacity hover:bg-foreground/[0.025] has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50 data-[state=open]:bg-card data-[state=open]:shadow-[0_12px_32px_-16px_rgba(12,20,19,0.22)] data-[state=open]:after:opacity-0 sm:px-5 sm:after:inset-x-5 dark:data-[state=open]:shadow-[0_12px_32px_-16px_rgba(0,0,0,0.7)] [&:has(+[data-state=open])]:after:opacity-0 motion-reduce:transition-none"
        >
          <Accordion.Header>
            <Accordion.Trigger className="flex w-full cursor-pointer items-center justify-between gap-6 py-5 text-left text-base font-semibold text-foreground outline-none transition-colors duration-200 hover:text-primary sm:py-6 sm:text-lg">
              <span className="text-balance">{item.question}</span>
              <span
                aria-hidden="true"
                className="grid size-9 shrink-0 place-items-center rounded-full border border-border text-muted-foreground transition-[transform,background-color,border-color,color,box-shadow] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:border-primary/60 group-data-[state=open]:rotate-45 group-data-[state=open]:border-primary group-data-[state=open]:bg-primary group-data-[state=open]:text-primary-foreground group-data-[state=open]:shadow-[0_4px_14px_-4px_color-mix(in_oklab,var(--primary)_55%,transparent)] motion-reduce:transition-none"
              >
                <Plus className="size-4" strokeWidth={2.25} />
              </span>
            </Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Content className="overflow-hidden ease-[cubic-bezier(0.16,1,0.3,1)] data-[state=closed]:animate-accordion-up data-[state=closed]:duration-200 data-[state=open]:animate-accordion-down data-[state=open]:duration-300 motion-reduce:animate-none">
            <Words paragraphs={item.answer} arrive={touched} />
          </Accordion.Content>
        </Accordion.Item>
      ))}
    </Accordion.Root>
  );
}
