/**
 * The questions a visitor asks before letting an AI into their meetings, answered from what the app
 * does today.
 *
 * Every answer is checked against the app's code, and the fact behind each line is in the
 * fact sheet that came with this change. Three rules keep it true:
 * - Plan facts (what Free includes, which plans have Teams or Live override) come from the app's
 *   own plan list, the one the pricing section shows, so they move when the plans move. No prices.
 * - Contact and policy lines come from lib/contact.ts. One that is not set is left out, and a
 *   question that needs it, such as how to get help, is left out with it.
 * - Nothing is promised that the app cannot do: no way to delete a single meeting, no report
 *   delivery time, no report language, and no spoken AI greeting the owner cannot turn off.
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

const PRICING = "#pricing";
const PRIVACY = "/privacy";
const TERMS = "/terms";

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

/** The FAQ for this plan list and contact config, with anything that has no value left out. */
export function buildFaq(plans: Plan[], contact: FaqContact): FaqItem[] {
  const items: FaqItem[] = [];
  const free = plans.find((plan) => plan.tier === "free");
  const liveOverride = plansWith(plans, "live_override");
  const platforms = platformsSentence(plans);
  const teams = plansWith(plans, "platforms_teams").length > 0;

  items.push({
    id: "ai",
    question: "Will people in the meeting know it's an AI?",
    answer: [
      [
        "Yes. When it joins a Zoom, Google Meet or Microsoft Teams call, the agent posts a message to " +
          "everyone in the meeting chat saying that it is an AI assistant, that it is transcribing the " +
          "meeting to produce notes, and that it may speak. On Google Meet that message is pinned.",
      ],
      [
        "It appears in the participant list under the name you give it, with the MeetBrains mark " +
          "instead of a face. If someone asks whether it is an AI, it says so, unless you have set it " +
          "never to speak. You can also give it a greeting to say aloud as it joins; you write that " +
          "greeting yourself.",
      ],
      [
        "Telling people it is coming, and having their consent to recording where the law requires " +
          "it, is up to you.",
      ],
    ],
  });

  items.push({
    id: "attend",
    question: "Do I have to attend the meeting?",
    answer: [
      [
        "No. Give the agent the meeting link and it goes on its own, at the start time or straight " +
          "away with Join Now. You can follow the conversation live in the app if you like.",
      ],
      [
        "If the meeting has a waiting room or lobby, someone in the meeting has to let the agent in, " +
          "and the meeting has to let in guests from outside the host's organisation.",
      ],
    ],
  });

  items.push({
    id: "not-admitted",
    question: "What if the host doesn't let it in?",
    answer: [
      [
        "It waits in the waiting room or lobby for up to 30 minutes. If nobody lets it in, it gives " +
          "up, the app tells you why, and the meeting goes back to your balance automatically. The same " +
          "happens when the link is wrong, the passcode is missing, or the meeting only admits " +
          "signed-in or invited people.",
      ],
      ["You can also cancel before it is let in, and get the meeting back."],
    ],
  });

  items.push({
    id: "step-in",
    question: "Can I step in, or stop it, during the call?",
    answer: [
      [
        "Yes. While it is in the call, the Live page in the app shows the conversation as it happens, " +
          "and you can mute the agent or make it leave at any time. Anyone in the meeting can also tell " +
          "it by name to leave, and it says goodbye and goes.",
      ],
      ...(liveOverride.length
        ? [
            [
              "Steering it live, by sending it a private instruction such as “Stay cautious” " +
                "or “Wrap up”, or by typing a sentence for it to say, is the Live override " +
                `feature of the ${listNames(liveOverride)} plan${liveOverride.length > 1 ? "s" : ""}.`,
            ],
          ]
        : []),
    ],
  });

  items.push({
    id: "mistakes",
    question: "What if it says something wrong?",
    answer: [
      [
        "You decide how much it talks. There are five participation levels, from 1, which never " +
          "speaks and only takes notes, to 5, which leads the discussion; your plan sets the highest (see ",
        { text: "Pricing", href: PRICING },
        "). For each meeting you can give it context, instructions and limits, and it is told to say " +
          "when it is not sure rather than guess.",
      ],
      [
        "It is still software and can get things wrong, so check anything important in the report, " +
          "and mute it or remove it if you need to.",
      ],
    ],
  });

  if (platforms) {
    items.push({
      id: "platforms",
      question: "Which meeting platforms does it work with?",
      answer: [
        [
          `${platforms} Paste the meeting's invite link; other links are not accepted.` +
            (teams
              ? " Some companies set Microsoft Teams to keep meeting bots out; if that is why the agent " +
                "could not join, the app says so."
              : ""),
        ],
      ],
    });
  }

  items.push({
    id: "data",
    question: "Is my data safe, and is it used to train AI?",
    answer: [
      [
        "Your meetings, transcripts, reports and documents are stored on Amazon Web Services in the " +
          "United States. Connections are encrypted, and passwords are stored only as hashes.",
      ],
      [
        "To run the agent we use Recall.ai, which joins the call, and OpenAI, which turns speech into " +
          "text, writes the agent's replies and your report, and reads your documents. Payments go " +
          "through Stripe; we never see your card.",
      ],
      [
        "Your content is not used to train AI models. Our ",
        { text: "Terms", href: TERMS },
        " rule it out. OpenAI says it does not train on data sent through its API unless a customer " +
          "opts in, though it may keep that data for up to 30 days to check for abuse. Recall.ai says " +
          "it does not train on customer data. The ",
        { text: "Privacy Policy", href: PRIVACY },
        " has the details.",
      ],
    ],
  });

  items.push({
    id: "delete",
    question: "Can I delete my data?",
    answer: [
      [
        "Yes. Delete your account in Settings (cancel any paid plan first). That removes your agents, " +
          "meetings, transcripts, reports and documents; our ",
        { text: "Privacy Policy", href: PRIVACY },
        " says everything is gone within 30 days, apart from billing records we have to keep.",
      ],
      ...(contact.dataRetention ? [[contact.dataRetention]] : []),
    ],
  });

  items.push({
    id: "report",
    question: "What do I get after the meeting?",
    answer: [
      [
        "A report in the app: a short summary, the key topics and decisions, action items with who " +
          "owns each one and any deadline mentioned, points flagged for you, who attended, and the full " +
          "transcript. You get a notification in the app and an email when it is ready.",
      ],
      [
        "You can download it as a PDF, or turn on a share link that anyone with the link can open " +
          "(it shows the report, not the transcript) and turn it off again. If the agent never got in, " +
          "there is no report, and the meeting goes back to your balance.",
      ],
    ],
  });

  items.push({
    id: "documents",
    question: "Can it answer questions from my own documents?",
    answer: [
      [
        "Yes. Create a knowledge base and attach it to your agent. You can upload PDF, Word (.docx), " +
          "text or Markdown files of up to 25 MB each, paste text, or add a web page address and we " +
          "read the page. The agent uses them to answer questions in the meeting.",
      ],
      ["How many knowledge bases and documents you can have depends on your plan."],
    ],
  });

  items.push({
    id: "languages",
    question: "Which languages does it speak?",
    answer: [
      [
        "English by default. You can set an agent to listen and speak in Spanish, French, German, " +
          "Portuguese, Italian, Dutch, Hindi, Urdu, Arabic, Chinese or Japanese instead, or to " +
          "auto-detect, which suits rooms that mix languages.",
      ],
    ],
  });

  if (free) {
    items.push({
      id: "free",
      question: "What's free, and do I need a card?",
      answer: [
        [
          `Every account starts on the Free plan, and you do not need a card. ${freeSentence(free)} See `,
          { text: "Pricing", href: PRICING },
          " for everything each plan includes.",
        ],
      ],
    });
  }

  items.push({
    id: "cancel",
    question: "Can I cancel anytime?",
    answer: [
      [
        "Yes. In the app, open Billing and choose Cancel plan, which takes you to Stripe's billing " +
          "page. Your plan runs to the end of the period you have paid for, and then your account " +
          "moves to the Free plan's limits; meetings left on your balance stay usable.",
      ],
      [
        "Meetings included in a paid plan renew each month and do not roll over, while meetings you " +
          "buy separately do. A smaller plan starts when the current period ends; a bigger one starts " +
          "at once, and Stripe charges the difference.",
      ],
      [
        "If a meeting is charged but the agent never gets in, it is returned automatically. Other " +
          "refunds are covered in our ",
        { text: "Terms", href: TERMS },
        ".",
      ],
      ...(contact.refundPolicy ? [[contact.refundPolicy]] : []),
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
