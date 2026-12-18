// The FAQ and the contact config: what is said, and what is left out when a value is missing.
//   npm test
import test from "node:test";
import assert from "node:assert/strict";
import { CONTACT, channels, companyLine, supportEmail, value } from "../src/lib/contact.ts";
import { buildFaq, faqJsonLd, plainText } from "../src/lib/faq.ts";

const features = (overrides) => ({
  sso: false, api_access: false, ai_assistant: false, calendar_sync: false, live_override: false,
  platforms_meet: true, platforms_zoom: true, platforms_teams: false, voice_selection: false, ...overrides,
});
const plan = (tier, name, extra = {}, feats = {}) => ({
  tier, name, price_monthly: "0.00", price_annual_monthly: "0.00", meetings_included: 1,
  max_meeting_duration_minutes: 30, max_concurrent_meetings: 1, max_agent_profiles: 1,
  max_knowledge_bases: 1, max_participation_level: 2, contact_sales: false, features: features(feats), ...extra,
});
// The app's plan list as it reads today (get-plans.ts keeps the same snapshot).
const PLANS = [
  plan("free", "Free"),
  plan("starter", "Starter", { price_monthly: "35.00", meetings_included: 8 }, { calendar_sync: true }),
  plan("pro", "Pro", { price_monthly: "115.00" }, { platforms_teams: true, live_override: true }),
  plan("business", "Business", { price_monthly: "230.00" }, { platforms_teams: true, live_override: true }),
  plan("enterprise", "Enterprise", { contact_sales: true, meetings_included: 999999 }, { platforms_teams: true, live_override: true }),
];
const UNSET = { supportEmail: null, replyTime: null, phone: null, whatsapp: null, bookCallUrl: null,
  legalName: null, country: null, address: null, refundPolicy: null, dataRetention: null };
const inputs = (contact) => ({
  channels: channels(contact),
  replyTime: value(contact.replyTime),
  refundPolicy: value(contact.refundPolicy),
  dataRetention: value(contact.dataRetention),
});
const text = (items) => items.map((i) => `${i.question}\n${plainText(i.answer)}`).join("\n\n");
const answer = (items, id) => plainText(items.find((i) => i.id === id)?.answer ?? []);

test("with nothing set there is no help question, and no address, placeholder or price anywhere", () => {
  const items = buildFaq(PLANS, inputs(UNSET));
  assert.equal(items.length, 13);
  assert.equal(items.some((i) => i.id === "help"), false);
  const all = text(items);
  for (const banned of ["hello@", "@meetbrains", "NEEDS", "TODO", "[", "undefined", "null", "$", "coming soon"]) {
    assert.equal(all.includes(banned), false, `FAQ mentions ${banned}`);
  }
});

test("plan facts are read from the plan list, not typed in", () => {
  const items = buildFaq(PLANS, inputs(UNSET));
  assert.match(answer(items, "platforms"), /^Zoom and Google Meet on every plan, and Microsoft Teams on Pro, Business and Enterprise\./);
  assert.match(answer(items, "free"), /Free gives you one meeting a month of up to 30 minutes, on Zoom or Google Meet\./);
  assert.match(answer(items, "step-in"), /Live override feature of the Pro, Business and Enterprise plans\./);

  const changed = PLANS.map((p) => (p.tier === "free"
    ? { ...p, meetings_included: 2, max_meeting_duration_minutes: 45, features: features({ platforms_teams: true }) }
    : { ...p, features: { ...p.features, platforms_teams: true, live_override: p.tier === "business" } }));
  const after = buildFaq(changed, inputs(UNSET));
  assert.match(answer(after, "platforms"), /^Zoom, Google Meet and Microsoft Teams on every plan\./);
  assert.match(answer(after, "free"), /2 meetings a month of up to 45 minutes, on Zoom, Google Meet or Microsoft Teams\./);
  assert.match(answer(after, "step-in"), /feature of the Business plan\./);

  // No plan with Live override: the sentence goes, the rest of the answer stays.
  const none = buildFaq(PLANS.map((p) => ({ ...p, features: { ...p.features, live_override: false } })), inputs(UNSET));
  assert.doesNotMatch(answer(none, "step-in"), /Live override/);
  assert.match(answer(none, "step-in"), /make it leave at any time/);
  // No Free plan: no claim about what Free includes.
  assert.equal(buildFaq(PLANS.filter((p) => p.tier !== "free"), inputs(UNSET)).some((i) => i.id === "free"), false);
});

test("never promises what the app cannot do", () => {
  const all = text(buildFaq(PLANS, inputs(UNSET)));
  assert.doesNotMatch(all, /delete (a|one|single|individual) meeting/i);
  assert.doesNotMatch(all, /within \d+ (seconds|minutes|hours)/i, "no report delivery time");
  assert.doesNotMatch(all, /sub-second|Claude|GPT-5o|avatar|Outlook|Slack/i);
  assert.doesNotMatch(answer(buildFaq(PLANS, inputs(UNSET)), "ai"), /always (says|announces)/i);
});

test("set values appear where they belong, and only there", () => {
  const contact = { ...UNSET, supportEmail: " support@meetbrains.ai ", replyTime: "within one business day.",
    phone: "+1 (302) 555-0100", whatsapp: "+92 300 1234567", bookCallUrl: "https://cal.com/meetbrains/intro",
    refundPolicy: "Refunds are given within 14 days.", dataRetention: "We keep meetings for 12 months." };
  const items = buildFaq(PLANS, inputs(contact));
  assert.equal(items.length, 14);
  const help = items.find((i) => i.id === "help");
  assert.deepEqual(help.answer[0].filter((p) => typeof p !== "string").map((p) => p.href), [
    "mailto:support@meetbrains.ai", "tel:+13025550100", "https://wa.me/923001234567", "https://cal.com/meetbrains/intro",
  ]);
  assert.match(plainText(help.answer), /We reply within one business day\. Call us/);
  assert.match(answer(items, "cancel"), /Refunds are given within 14 days\.$/);
  assert.match(answer(items, "delete"), /We keep meetings for 12 months\.$/);
});

test("a reply time without an email is not shown; a bad address counts as unset", () => {
  assert.equal(buildFaq(PLANS, inputs({ ...UNSET, replyTime: "within a day" })).some((i) => i.id === "help"), false);
  for (const bad of ["", "   ", "hello", "hello@", "@meetbrains.ai", "a b@meetbrains.ai", "x@y", "<x@y.ai>"]) {
    assert.equal(supportEmail({ ...UNSET, supportEmail: bad }), null, bad);
    assert.equal(channels({ ...UNSET, supportEmail: bad }).length, 0, bad);
  }
  assert.equal(channels({ ...UNSET, bookCallUrl: "javascript:alert(1)" }).length, 0);
  assert.equal(channels({ ...UNSET, bookCallUrl: "http://cal.com/x" }).length, 0, "booking links must be https");
  assert.equal(channels({ ...UNSET, phone: "call us" }).length, 0);
});

test("the company line needs a legal name", () => {
  assert.equal(companyLine({ ...UNSET, address: "1 Main St" }), null);
  assert.equal(companyLine({ ...UNSET, legalName: "Coding The Brains LLC" }), "Coding The Brains LLC");
  assert.equal(companyLine({ ...UNSET, legalName: "Coding The Brains LLC", address: " 1 Main St ", country: "United States" }),
    "Coding The Brains LLC · 1 Main St · United States");
});

test("the structured data carries exactly the questions on the page", () => {
  const items = buildFaq(PLANS, inputs(CONTACT));
  const ld = faqJsonLd(items);
  assert.equal(ld["@type"], "FAQPage");
  assert.deepEqual(ld.mainEntity.map((q) => q.name), items.map((i) => i.question));
  for (const q of ld.mainEntity) assert.ok(q.acceptedAnswer.text.length > 40, q.name);
});
