/**
 * The questions a visitor asks before letting an AI into their meetings, answered in a line or two.
 *
 * Short on purpose: people skim an FAQ, they don't read it. Every answer is still checked against
 * what the app does today, and three rules keep it true:
 * - Plan facts (what Free includes, which plans have Teams) come from the app's own plan list, the
 *   one the pricing section shows, so they move when the plans move. No prices.
 * - Contact and policy lines come from lib/contact.ts. One that is not set is left out, and a
 *   question that needs it, such as how to get help, is left out with it.
 * - Nothing is promised that the app cannot do: no way to delete a single meeting, no report
 *   delivery time, and no claim that it always speaks.
 *
 * Only types are imported, so `npm test` can load this file directly.
 */
import type { Channel } from "./contact";
import type { Plan } from "./plans";

/** A run of text, or a link. */
export type Part = string | { text: string; href: string };
/** A paragraph of an answer. */
export type Paragraph = Part[];

export type FaqItem = {
  /** Stable, for the anchor #faq-<id>. */
  id: string;
  question: string;
  answer: Paragraph[];
};

/** What the answers need from lib/contact.ts. */
export type FaqContact = {
  channels: Channel[];
  replyTime: string | null;
  refundPolicy: string | null;
  dataRetention: string | null;
};

const PRIVACY = "/privacy";

// Matches Plan.UNLIMITED on the server, as lib/plans.ts does.
const unlimited = (n: number) => Number(n) >= 900_000;

/** "Pro", "Pro and Business", "Pro, Business and Enterprise". */
export function listNames(names: string[]): string {
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

const PLATFORMS: { key: string; name: string }[] = [
  { key: "platforms_zoom", name: "Zoom" },
  { key: "platforms_meet", name: "Google Meet" },
  { key: "platforms_teams", name: "Microsoft Teams" },
];

const has = (plan: Plan, feature: string) => Boolean(plan.features?.[feature]);

/** The names of the plans that include a feature, in the order the pricing section lists them. */
function plansWith(plans: Plan[], feature: string): string[] {
  return plans.filter((plan) => has(plan, feature)).map((plan) => plan.name);
}

/**
 * "Zoom and Google Meet on every plan, and Microsoft Teams on Pro, Business and Enterprise", or
 * null when the plan list offers no platform at all.
 */
function platformsSentence(plans: Plan[]): string | null {
  const everywhere: string[] = [];
  const some: string[] = [];
  for (const { key, name } of PLATFORMS) {
    const names = plansWith(plans, key);
    if (names.length === 0) continue;
    if (names.length === plans.length) everywhere.push(name);
    else some.push(`${name} on ${listNames(names)}`);
  }
  const parts = [];
  if (everywhere.length) parts.push(`${listNames(everywhere)} on every plan`);
  parts.push(...some);
  if (parts.length === 0) return null;
  return `${parts.length > 1 ? `${parts.slice(0, -1).join(", ")}, and ${parts[parts.length - 1]}` : parts[0]}.`;
}

function freeSentence(free: Plan): string {
  const meetings = unlimited(free.meetings_included)
    ? "unlimited meetings"
    : free.meetings_included === 1
      ? "one meeting a month"
      : `${free.meetings_included} meetings a month`;
  const length = unlimited(free.max_meeting_duration_minutes)
    ? "with no length limit"
    : `of up to ${free.max_meeting_duration_minutes} minutes`;
  const platforms = PLATFORMS.filter(({ key }) => has(free, key)).map(({ name }) => name);
  const where = platforms.length
    ? `, on ${platforms.length > 1 ? `${platforms.slice(0, -1).join(", ")} or ${platforms[platforms.length - 1]}` : platforms[0]}`
    : "";
  return `Free gives you ${meetings} ${length}${where}.`;
}

/** How to reach us, from whichever channels are set. */
function helpAnswer(contact: FaqContact): Paragraph[] {
  const paragraph: Paragraph = [];
  const add = (...parts: Part[]) => {
    if (paragraph.length) paragraph.push(" ");
    paragraph.push(...parts);
  };
  for (const channel of contact.channels) {
    if (channel.kind === "email") {
      add("Email us at ", { text: channel.text, href: channel.href }, ".");
      if (contact.replyTime) add(`We reply ${contact.replyTime.replace(/\.$/, "")}.`);
    } else if (channel.kind === "phone") {
      add("Call us on ", { text: channel.text, href: channel.href }, ".");
    } else if (channel.kind === "whatsapp") {
      add("Message us on WhatsApp at ", { text: channel.text, href: channel.href }, ".");
    } else if (channel.kind === "call") {
      add({ text: "Book a call", href: channel.href }, " at a time that suits you.");
    }
  }
  return [paragraph];
}

/** A set policy sentence, appended to an answer as its own short paragraph. */
const extra = (sentence: string | null): Paragraph[] => (sentence ? [[sentence]] : []);

/** The FAQ for this plan list and contact config, with anything that has no value left out. */
export function buildFaq(plans: Plan[], contact: FaqContact): FaqItem[] {
  const items: FaqItem[] = [];
  const free = plans.find((plan) => plan.tier === "free");
  const platforms = platformsSentence(plans);

  items.push({
    id: "ai",
    question: "Will people know it's an AI?",
    answer: [[
      "Yes. It joins under the name you choose and tells everyone in the meeting chat that it's an " +
        "AI assistant.",
    ]],
  });

  items.push({
    id: "attend",
    question: "Do I need to be in the meeting?",
    answer: [[
      "No. Give it the link and it joins on its own. If nobody lets it in within 30 minutes, you get " +
        "the meeting back.",
    ]],
  });

  items.push({
    id: "control",
    question: "Can I control what it says?",
    answer: [[
      "Yes. Choose how much it speaks and what it should cover. You can mute it or remove it from the " +
        "Live page at any time.",
    ]],
  });

  if (platforms) {
    items.push({
      id: "platforms",
      question: "Which meeting apps does it work with?",
      answer: [[platforms]],
    });
  }

  items.push({
    id: "documents",
    question: "Can it use my documents?",
    answer: [[
      "Yes. Upload PDFs, Word or text files, or add a web page, and it answers from them during the " +
        "call.",
    ]],
  });

  items.push({
    id: "report",
    question: "What do I get afterwards?",
    answer: [[
      "A report with the summary, decisions, action items and full transcript. Download it as a PDF " +
        "or share it with a link.",
    ]],
  });

  items.push({
    id: "data",
    question: "Is my data private?",
    answer: [
      [
        "It's stored on AWS in the US and not used to train AI models. Deleting your account in " +
          "Settings removes it. More in our ",
        { text: "Privacy Policy", href: PRIVACY },
        ".",
      ],
      ...extra(contact.dataRetention),
    ],
  });

  if (free) {
    items.push({
      id: "free",
      question: "What's free?",
      answer: [[`${freeSentence(free)} No card needed.`]],
    });
  }

  items.push({
    id: "cancel",
    question: "Can I cancel anytime?",
    answer: [
      [
        "Yes, from Billing in the app. Your plan runs to the end of the period you paid for, and " +
          "unused meetings stay on your balance.",
      ],
      ...extra(contact.refundPolicy),
    ],
  });

  if (contact.channels.length) {
    items.push({ id: "help", question: "How do I get help?", answer: helpAnswer(contact) });
  }

  return items;
}

/** An answer as plain text, for the structured data. */
export function plainText(answer: Paragraph[]): string {
  return answer.map((paragraph) => paragraph.map((part) => (typeof part === "string" ? part : part.text)).join("")).join("\n\n");
}

/** schema.org FAQPage for the same questions the page shows. */
export function faqJsonLd(items: FaqItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: plainText(item.answer) },
    })),
  };
}
