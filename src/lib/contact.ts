/**
 * Every way to reach MeetBrains, and the company and policy lines the site prints, in one place.
 *
 * A value left as null is shown nowhere: no placeholder, no "coming soon", and never an address that
 * bounces. Fill one in and every place that uses it (the FAQ, the Contact & support section, the
 * footer) shows it from the next deploy. Nothing else needs editing.
 *
 * Before setting supportEmail, send it a message from an outside account and see it arrive. On
 * 18 Dec 2026 meetbrains.ai had no MX record, so hello@meetbrains.ai bounced. The app has its own
 * copy of the address in frontend/src/lib/support.ts; set the same one there.
 */
/**
 * Where questions about the Privacy Policy and Terms, data requests and Enterprise enquiries go.
 * It is also the support and developer contact on MeetBrains' Google sign-in and Calendar consent
 * screen, which Google checks against the Privacy Policy. Replace it once a meetbrains.ai mailbox
 * receives mail (meetbrains.ai has no MX record, so hello@meetbrains.ai bounced).
 */
export const LEGAL_EMAIL = "awais@ctbagents.com";

export type Contact = {
  /** The address customers write to, for example "support@meetbrains.ai". */
  supportEmail: string | null;
  /** Ends the sentence "We reply …", for example "within one business day". */
  replyTime: string | null;
  /** A phone number in international format, for example "+1 302 555 0100". */
  phone: string | null;
  /** A WhatsApp number in international format, for example "+92 300 1234567". */
  whatsapp: string | null;
  /** A page where people book a call, for example "https://cal.com/meetbrains/intro". */
  bookCallUrl: string | null;

  /** The company behind MeetBrains. */
  legalName: string | null;
  /** The country the company is registered in, for example "United States". */
  country: string | null;
  /** The postal address, on one line. */
  address: string | null;

  /** One or two plain sentences on refunds. Shown in the FAQ, under "Can I cancel anytime?". */
  refundPolicy: string | null;
  /** One or two plain sentences on how long data is kept and how to ask for it to be deleted. */
  dataRetention: string | null;
};

export const CONTACT: Contact = {
  supportEmail: null,
  replyTime: null,
  phone: null,
  whatsapp: null,
  bookCallUrl: null,

  // The name the Terms (terms/page.tsx) and the Privacy Policy already publish.
  legalName: "Coding The Brains LLC",
  country: null,
  address: null,

  refundPolicy: null,
  dataRetention: null,
};

/** A set value, trimmed; anything blank counts as unset. */
export function value(text: string | null | undefined): string | null {
  const trimmed = (text ?? "").trim();
  return trimmed ? trimmed : null;
}

/** The support address, or null if it is unset or does not look like an address. */
export function supportEmail(contact: Contact = CONTACT): string | null {
  const email = value(contact.supportEmail);
  return email && /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[a-z]{2,}$/i.test(email) ? email : null;
}

/** A mailto: link with an optional subject. */
export function mailtoHref(email: string, subject?: string): string {
  return `mailto:${email}${subject ? `?subject=${encodeURIComponent(subject)}` : ""}`;
}

/** The digits of a phone number, with its leading +. */
function dialable(phone: string): string {
  const digits = phone.replace(/[^\d]/g, "");
  return digits.length >= 6 ? `+${digits}` : "";
}

export type Channel = {
  kind: "email" | "phone" | "whatsapp" | "call";
  /** What the channel is, for example "Email". */
  label: string;
  /** What the visitor sees, for example the address itself. */
  text: string;
  href: string;
  /** True when the link leaves the site in a new tab. */
  external: boolean;
};

/** Every way to reach us that is set, in the order they are offered. */
export function channels(contact: Contact = CONTACT): Channel[] {
  const list: Channel[] = [];

  const email = supportEmail(contact);
  if (email) list.push({ kind: "email", label: "Email", text: email, href: mailtoHref(email), external: false });

  const phone = value(contact.phone);
  if (phone && dialable(phone)) {
    list.push({ kind: "phone", label: "Phone", text: phone, href: `tel:${dialable(phone)}`, external: false });
  }

  const whatsapp = value(contact.whatsapp);
  if (whatsapp && dialable(whatsapp)) {
    list.push({
      kind: "whatsapp",
      label: "WhatsApp",
      text: whatsapp,
      href: `https://wa.me/${dialable(whatsapp).slice(1)}`,
      external: true,
    });
  }

  const booking = value(contact.bookCallUrl);
  if (booking && /^https:\/\/\S+$/i.test(booking)) {
    list.push({ kind: "call", label: "Book a call", text: "Pick a time that suits you", href: booking, external: true });
  }

  return list;
}

/**
 * "Coding The Brains LLC · 1 Main St · United States", from whichever parts are set. Null without a
 * legal name: an address on its own says nothing about who is behind the site.
 */
export function companyLine(contact: Contact = CONTACT): string | null {
  const name = value(contact.legalName);
  if (!name) return null;
  return [name, value(contact.address), value(contact.country)].filter(Boolean).join(" · ");
}
