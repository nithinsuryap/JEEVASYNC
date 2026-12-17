
import { ArrowUpRight, Clock3, MessageCircle, Phone } from "lucide-react";
import Card from "../components/ui/Card";
import PageHeader from "../components/ui/PageHeader";

const SUPPORT_NAME = "Nithin Surya P";
const WHATSAPP_NUMBER = "916301608356";

const WELCOME_MESSAGE = [
  "Hello! 👋 Welcome to JEEVASYNC Support.",
  "",
  "Thank you for reaching out to us. I'm here to help you with any questions, issues, or assistance related to JEEVASYNC.",
  "",
  "Please briefly describe your concern, and I'll get back to you as soon as possible.",
  "",
  "Thank you! 😊",
].join("\n");

const WHATSAPP_URL = (() => {
  const url = new URL(`https://wa.me/${WHATSAPP_NUMBER}`);
  url.searchParams.set("text", WELCOME_MESSAGE);
  return url.toString();
})();

const FAQS = [
  {
    question: "I can't log in or access my account. What should I do?",
    answer:
      "Check that you are using the email address you registered with and that Caps Lock is off. If you have forgotten your password, use the Forgot password link on the sign-in page. Contact support if you still cannot access your account.",
  },
  {
    question: "How do tasks and reminders work?",
    answer:
      "Tasks help you track work and due dates. Reminders are scheduled prompts, and due reminders can also appear in your notifications and calendar. Check the date, time, and status if an item does not appear when expected.",
  },
  {
    question: "Which documents can I add, and who can see them?",
    answer:
      "The document vault supports PDF, JPG, JPEG, and PNG files up to 10 MB each. Documents are intended to be private to your account. Only upload files you are comfortable storing in this application.",
  },
  {
    question: "How do expenses and monthly budgets work?",
    answer:
      "Record an expense with its amount, date, category, and payment method. A monthly budget lets you compare recorded spending with the amount you set. JEEVASYNC does not connect to your bank or make payments.",
  },
  {
    question: "Can I track a subscription or its payment here?",
    answer:
      "You can keep track of subscription details and renewal dates. JEEVASYNC does not manage or process subscription payments, and it does not connect to subscription providers.",
  },
  {
    question: "What should I include when reporting a technical issue?",
    answer:
      "Tell support which page you were using, what you expected to happen, what happened instead, and roughly when it occurred. Do not send passwords, one-time codes, payment details, or private documents in your support message.",
  },
];

export default function SupportPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="Help & Support"
        description="Find answers to common questions or get in touch with the JEEVASYNC support contact."
      />

      <Card className="!p-0 overflow-hidden">
        <div className="grid gap-6 bg-gradient-to-br from-emerald-50 via-surface to-surface p-6 sm:p-8 lg:grid-cols-[1fr_auto] lg:items-center">
          <div className="flex items-start gap-4">
            <span className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#25D366] text-white shadow-sm">
              <MessageCircle className="h-8 w-8" aria-hidden="true" />
              <Phone
                className="absolute h-3.5 w-3.5"
                aria-hidden="true"
              />
              <span className="sr-only">WhatsApp</span>
            </span>

            <div>
              <p className="text-sm font-semibold text-emerald-800">
                WHATSAPP SUPPORT
              </p>

              <h2 className="mt-1 text-xl font-bold text-ink">
                Need a hand? Let&apos;s talk.
              </h2>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
                Contact{" "}
                <span className="font-semibold text-ink">
                  {SUPPORT_NAME}
                </span>{" "}
                for help with your JEEVASYNC account or any of the features
                in the app. A welcome message will be ready for you to
                personalize and send.
              </p>
            </div>
          </div>

          <a
            href={WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Chat with ${SUPPORT_NAME} on WhatsApp (opens in a new tab)`}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#128C7E] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#075E54] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <MessageCircle className="h-5 w-5" aria-hidden="true" />
            Chat on WhatsApp
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>

        <div className="flex items-start gap-3 border-t border-line px-6 py-4 sm:px-8">
          <Clock3
            className="mt-0.5 h-4 w-4 shrink-0 text-muted"
            aria-hidden="true"
          />

          <p className="text-sm leading-6 text-muted">
            We aim to get back to you as soon as possible. Response times may
            vary, and messages are not monitored continuously.
          </p>
        </div>
      </Card>

      <section aria-labelledby="faq-heading">
        <div className="mb-4">
          <h2
            id="faq-heading"
            className="text-lg font-semibold text-ink"
          >
            Frequently asked questions
          </h2>

          <p className="mt-1 text-sm text-muted">
            Quick answers about using JEEVASYNC.
          </p>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {FAQS.map(({ question, answer }) => (
            <details
              key={question}
              className="group rounded-2xl bg-surface p-5 shadow-card ring-1 ring-line focus-within:ring-2 focus-within:ring-brand"
            >
              <summary className="cursor-pointer list-none pr-6 text-sm font-semibold leading-6 text-ink marker:hidden focus-visible:outline-none focus-visible:underline focus-visible:decoration-brand focus-visible:decoration-2 focus-visible:underline-offset-4 [&::-webkit-details-marker]:hidden">
                {question}
              </summary>

              <p className="mt-3 text-sm leading-6 text-muted">
                {answer}
              </p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
