import { CalendarDays, Mail, MessageCircle, Phone, type LucideIcon } from "lucide-react";
import { CONTACT, type Channel, channels, companyLine, value } from "@/lib/contact";

const ICONS: Record<Channel["kind"], LucideIcon> = {
  email: Mail,
  phone: Phone,
  whatsapp: MessageCircle,
  call: CalendarDays,
};

/**
 * Contact & support: every way to reach us that lib/contact.ts has a value for.
 *
 * With none set, this renders nothing at all, and the footer drops its Support link with it. An
 * empty section, or one with an address that bounces, would tell a visitor less than no section.
 */
export function ContactSupport() {
  const list = channels();
  if (list.length === 0) return null;

  const reply = list.some((channel) => channel.kind === "email") ? value(CONTACT.replyTime) : null;
  const company = companyLine();

  return (
    // scroll-mt: the section has no top padding, so without it a jump to #contact would put the
    // heading under the fixed navbar.
    <section id="contact" aria-labelledby="contact-heading" className="pb-20 sm:pb-28 relative scroll-mt-24">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-[0_1px_4px_rgba(0,0,0,0.04)]">
          <h2 id="contact-heading" className="text-2xl font-extrabold tracking-[-0.02em]">
            Contact &amp; support
          </h2>
          <p className="mt-2 text-sm sm:text-base leading-relaxed text-muted-foreground">
            Questions before you sign up, or help with your account.
            {reply ? ` We reply ${reply.replace(/\.$/, "")}.` : ""}
          </p>

          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {list.map((channel) => {
              const Icon = ICONS[channel.kind];
              return (
                <li key={channel.kind}>
                  <a
                    href={channel.href}
                    {...(channel.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    className="flex min-h-14 items-start gap-3 rounded-xl border border-border bg-background p-4 outline-none transition-colors hover:border-primary/40 focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    <Icon aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-foreground">{channel.label}</span>
                      <span className="block text-sm text-muted-foreground [overflow-wrap:anywhere]">{channel.text}</span>
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>

          {company && <p className="mt-6 text-xs text-muted-foreground">{company}</p>}
        </div>
      </div>
    </section>
  );
}
