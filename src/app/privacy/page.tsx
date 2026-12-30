import type { Metadata } from "next";
import { LegalPage, Row, Section } from "@/components/shared/legal-page";
import { CookieSettingsButton } from "@/components/shared/tracking";
import { LEGAL_EMAIL } from "@/lib/contact";

const USER_DATA_POLICY = "https://developers.google.com/terms/api-services-user-data-policy";
const GOOGLE_PERMISSIONS = "https://myaccount.google.com/connections";
const link = "text-foreground underline underline-offset-4 hover:no-underline";

function Email() {
  return (
    <a href={`mailto:${LEGAL_EMAIL}`} className={link}>
      {LEGAL_EMAIL}
    </a>
  );
}

export const metadata: Metadata = {
  title: "Privacy Policy - MeetBrains",
  description:
    "What MeetBrains collects when your agent attends a meeting, who processes it, how long it is kept, and how to get it deleted.",
};

export default function PrivacyPolicy() {
  return (
    <LegalPage
      title="Privacy Policy"
      updated="31 December 2026"
      intro="MeetBrains sends an AI agent into your meetings, so this policy is mostly about one thing: what happens to the recording and transcript of a conversation you and other people took part in. It is written to be read, not to be survived."
    >
      <Section title="Who we are">
        <p>
          MeetBrains is operated by Coding The Brains LLC (&ldquo;we&rdquo;). We are the data
          controller for the information described here. You can reach us at <Email />.
        </p>
      </Section>

      <Section title="What we collect">
        <dl>
          <Row term="Account">
            Your name, email address, password (stored only as a hash, never in readable form) and
            optional company name. If you sign up or sign in with Google, Google tells us your name
            and email address instead; see Google account and Calendar data below.
          </Row>
          <Row term="Meetings">
            The meeting link, title, and the times you scheduled. When your agent attends, we
            receive the meeting audio and store a transcript of what was said, along with the report
            generated from it.
          </Row>
          <Row term="Your material">
            Documents you upload to a knowledge base, and any background or instructions you give an
            agent.
          </Row>
          <Row term="Calendar">
            If you connect Google Calendar, the events in your calendar for the next 14 days, so you
            can send your agent to one of them. Read-only: we never create, edit or delete anything
            in your calendar. Exactly what we read and keep is set out under Google account and
            Calendar data below.
          </Row>
          <Row term="Billing">
            Your plan and credit history. Card details go directly to Stripe and are never sent to
            or stored on our servers.
          </Row>
          <Row term="Technical">
            Standard server logs, including IP address and timestamps, kept for security and
            debugging.
          </Row>
        </dl>
      </Section>

      <Section title="Google account and Calendar data" id="google-data">
        <p>
          MeetBrains asks Google for two kinds of access. Each is your choice, and Google shows you
          exactly what is being asked for before you agree.
        </p>
        <dl>
          <Row term="Sign in with Google">
            Your name and email address (Google&rsquo;s openid, email and profile permissions), to
            create your MeetBrains account or sign you in. We keep only your name and email address,
            and we never see your Google password.
          </Row>
          <Row term="Google Calendar">
            Only if you connect it in Settings, and read-only (Google&rsquo;s calendar.readonly
            permission). While it is connected, about every 15 minutes we read the events in your
            primary calendar from now until 14 days ahead: each event&rsquo;s title, description,
            location, start and end time, video-meeting details, and its guests&rsquo; names, email
            addresses and replies. We keep the title, description, times, the meeting link found in
            those details, and the guest list.
          </Row>
          <Row term="How we use it">
            To show your upcoming meetings in MeetBrains so you can send your agent to one of them.
            When you pick a meeting, its link, title, times and description fill in the meeting form;
            you can change them before you send the agent, and what you send becomes that
            meeting&rsquo;s details and part of the agent&rsquo;s briefing. If your plan includes the
            in-app assistant, it can also see the title, start time and link of up to eight of your
            meetings in the coming week, so it can answer questions about them. Both are processed by
            OpenAI (see Who else processes it).
          </Row>
          <Row term="What we never do">
            We do not sell Google user data, use it for advertising, or use it to train AI models,
            ours or anyone else&rsquo;s. People at MeetBrains do not read it unless you explicitly
            agree that we may look at the specific data involved (for example, an event you ask us
            to help with), or it is necessary for security purposes such as investigating abuse, or
            to comply with the law.
          </Row>
          <Row term="How long we keep it">
            The calendar events we store are kept while your calendar is connected. Disconnecting
            Google Calendar in Settings deletes them and our access to your calendar, and asks
            Google to withdraw MeetBrains&rsquo; access; deleting your account does the same.
            Details you chose to copy into a meeting you scheduled (its link, title, times and
            description) are part of that meeting from then on, so they stay with it after you
            disconnect and are kept and deleted like the rest of your meeting data (see How long we
            keep it). You can also remove MeetBrains&rsquo; access yourself at any time in your{" "}
            <a href={GOOGLE_PERMISSIONS} className={link} target="_blank" rel="noopener noreferrer">
              Google Account
            </a>
            .
          </Row>
        </dl>
        <p>
          MeetBrains&rsquo; use and transfer to any other app of information received from Google APIs
          will adhere to the{" "}
          <a href={USER_DATA_POLICY} className={link} target="_blank" rel="noopener noreferrer">
            Google API Services User Data Policy
          </a>
          , including the Limited Use requirements.
        </p>
      </Section>

      <Section title="Other people in the meeting">
        <p>
          A meeting transcript contains other people&rsquo;s words, and they are not our customers.
          This is the part of this policy that deserves your attention.
        </p>
        <p>
          Our agent joins as a visible, named participant. It does not attend silently or disguise
          itself. Even so, <strong>you are responsible for having the right to bring a recording
          participant into a meeting</strong>. Many US states, and most of Europe, require the
          consent of everyone present before a conversation is recorded, and the rules differ by
          jurisdiction. Please tell participants the agent is attending. If someone objects, remove
          the agent.
        </p>
        <p>
          If you are in a meeting where a MeetBrains agent is present and you want the record of
          your contribution deleted, write to <Email /> and we will remove it, whether or not you are
          a customer.
        </p>
      </Section>

      <Section title="Who else processes it">
        <p>
          We use the following sub-processors. Each receives only what it needs to do its job.
        </p>
        <dl>
          <Row term="OpenAI">
            Receives meeting audio and transcript text so the agent can listen, speak and write your
            report, and processes documents you upload so the agent can refer to them. It also
            receives the meeting details and briefing you send your agent (including a description
            filled in from your calendar) and, when you use the in-app assistant, the title, start
            time and link of your upcoming calendar meetings. Used through OpenAI&rsquo;s API, which
            does not train on data submitted through it.
          </Row>
          <Row term="Recall.ai">
            Joins the call on our behalf and sends us the meeting audio, captions and
            participants&rsquo; names. Recall.ai may keep meeting media for a limited time under its
            own retention settings.
          </Row>
          <Row term="Amazon Web Services">
            Hosting, databases and email delivery. Data is stored in the United States.
          </Row>
          <Row term="Stripe">
            Payments. Stripe handles your card directly; we only see the plan and the outcome.
          </Row>
          <Row term="Google">
            Sign in with Google and, if you connect it, Google Calendar, as described under Google
            account and Calendar data. Measurement cookies are separate: see Cookies on this website.
          </Row>
        </dl>
        <p>
          We do not sell your data. Your meetings, calendar events, transcripts, reports and
          uploaded documents are never shared for advertising. The only account details that can be
          are your email address and name at sign-up, in hashed form, as described under Cookies on
          this website.
        </p>
      </Section>

      <Section title="Cookies on this website" id="cookies">
        <p>
          This applies to meetbrains.ai and to the sign-up page of the MeetBrains app. On those
          pages we use three services that set cookies and record your visit:
        </p>
        <dl>
          <Row term="Google">
            Google Tag Manager, Google Analytics and Google Ads: which pages you view, what you
            click, how you arrived, and whether our ads led to a visit or sign-up.
          </Row>
          <Row term="Meta">
            The Meta Pixel: page views, clicks and sign-ups, so we can measure and target our ads
            on Facebook and Instagram.
          </Row>
          <Row term="Microsoft">
            Microsoft Clarity: clicks, scrolling and a replay of your visit, so we can see where our
            pages are confusing. What you type into a form is hidden in the replay.
          </Row>
        </dl>
        <p>
          They receive your browser&rsquo;s details, the page addresses you visit and their own
          cookie identifiers. When you sign up, Google and Meta can also receive your email address
          and name in hashed form, a code they can match to an account they already have but not read
          as text. None of the three is loaded on the pages you use once you are signed in, so they
          never see your meetings, transcripts, reports or documents.
        </p>
        <p>
          In the European Economic Area, the United Kingdom and Switzerland we ask first: nothing is
          loaded until you press Accept, and nothing if you press Reject. We go by your
          device&rsquo;s time zone. Everywhere else these services are on from the start, and you can
          turn them off at any time. If your browser sends a Global Privacy Control signal, we treat
          that as a no.
        </p>
        <p>
          To change your choice, open{" "}
          <CookieSettingsButton className="text-foreground underline underline-offset-4 hover:no-underline" />
          , here or at the bottom of every page on meetbrains.ai. The sign-up page follows the same
          choice. Rejecting deletes their cookies from this site. We keep your choice in a cookie
          called mb_consent for six months.
        </p>
      </Section>

      <Section title="How long we keep it">
        <p>
          Uploaded documents are kept until you delete them or close your account. Transcripts and
          reports are kept until you close your account; to have a single meeting&rsquo;s transcript
          and report deleted sooner, write to <Email />. Closing your account removes your content
          within 30 days, except where we are required to keep billing records for tax and
          accounting purposes.
        </p>
        <p>
          Stored calendar events and Google access are kept only while your calendar is connected;
          details you copied from your calendar into a scheduled meeting are kept with that meeting
          (see Google account and Calendar data). Server logs are kept only as long as we need them
          for security and debugging.
        </p>
      </Section>

      <Section title="Your rights">
        <p>
          You can ask us for a copy of your data, ask us to correct it, or ask us to delete it, by
          writing to <Email />. We will respond within 30 days. If you are in the EU, UK or
          California you have these rights under law; we extend them to everyone regardless of where
          you live.
        </p>
        <p>
          You can disconnect Google Calendar at any time in Settings: we delete the stored events
          and ask Google to withdraw our access straight away.
        </p>
      </Section>

      <Section title="Security">
        <p>
          Traffic is encrypted in transit. Passwords are hashed. Access to production systems is
          limited to the people who operate the service. No system is perfectly secure, and we will
          not claim otherwise. If we ever discover a breach affecting your data, we will tell you.
        </p>
      </Section>

      <Section title="Children">
        <p>MeetBrains is not intended for anyone under 16, and we do not knowingly collect their data.</p>
      </Section>

      <Section title="Changes">
        <p>
          If we change this policy materially, we will email you before the change takes effect
          rather than quietly updating the date at the top.
        </p>
      </Section>
    </LegalPage>
  );
}
