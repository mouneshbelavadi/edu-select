import Link from 'next/link';
import { jsonLd } from '@/lib/seo';
import { T } from '@/components/providers/LanguageProvider';
import { ReportWrongData } from '@/components/features/ReportWrongData';
import { PrivacyControls } from '@/components/features/PrivacyControls';

export const metadata = {
  title: 'Data sources, trust & privacy | EduSelect',
  description:
    'Understand data provenance, incomplete coverage, how to report corrections, local data controls, and privacy deletion requests.',
  alternates: { canonical: '/about-data' },
};

const faqs = [
  {
    question: 'Does verified mean a rule is current forever?',
    answer:
      'No. Verification applies to the stated fact, source and check date. Rules can change; read the current official notice before acting.',
  },
  {
    question: 'Are predictions admission guarantees?',
    answer:
      'No. Predictions are estimates based on stored data and model assumptions. They do not establish eligibility or guarantee admission.',
  },
];

export default function AboutDataPage() {
  return (
    <article className="mx-auto max-w-5xl px-4 py-10 space-y-8 leading-relaxed text-slate-800">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd({
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: faqs.map((f) => ({
              '@type': 'Question',
              name: f.question,
              acceptedAnswer: { '@type': 'Answer', text: f.answer },
            })),
          }),
        }}
      />

      <header className="space-y-3 border-b border-slate-200 pb-6">
        <h1 className="text-3xl font-bold text-slate-900">
          <T>{"Our data, trust & privacy"}</T>
        </h1>
        <p className="text-slate-600">
          <T>{"EduSelect is independent and has no affiliation with any government body or college. It helps you find sources and plan; it does not make admissions decisions."}</T>
        </p>
        <nav aria-label="Page sections" className="flex flex-wrap gap-2 pt-1">
          <a
            href="#sources"
            className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-blue-300 hover:text-[#1D4ED8] transition-colors"
          >
            <T>{"Sources & Provenance"}</T>
          </a>
          <a
            href="#privacy"
            className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-blue-300 hover:text-[#1D4ED8] transition-colors"
          >
            <T>{"Privacy & Data Choices"}</T>
          </a>
          <a
            href="#requests"
            className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-blue-300 hover:text-[#1D4ED8] transition-colors"
          >
            <T>{"Deletion & Corrections"}</T>
          </a>
        </nav>
      </header>

      <section id="sources" className="space-y-3">
        <h2 className="text-xl font-semibold text-slate-900">
          <T>{"Sources and provenance"}</T>
        </h2>
        <p>
          <T>{"New factual records include source URL, data year, last verification date, confidence and verification status. We use public official notices and government directories. A directory link is a starting point, not evidence of every admissions rule. Each state guide shows the specific facts checked and the remaining gaps."}</T>
        </p>
        <p>
          <T>{"Earlier institution, cutoff and career records are retained for compatibility and must not be assumed verified. Missing new facts remain unavailable and unverified. A structural validation test checks data shape; it does not establish that a fee, salary or rule is accurate."}</T>
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-slate-900">
          <T>{"Coverage and corrections"}</T>
        </h2>
        <p>
          <T>{"All 28 Indian states have guides, with verified official sources and ongoing verification tracking for remaining sections. Calendar exports exclude pending dates. Scholarship amounts remain unknown where no official value was verified."}</T>
        </p>
        <p>
          <T>{"Use “Report wrong data” on a college, cutoff or state page to suggest a correction with an official source. Administrators review submissions before changing data. Reports are not published automatically."}</T>
        </p>
        <div>
          <Link
            href="/states"
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2 text-sm font-semibold text-[#1D4ED8] hover:bg-blue-100 transition-colors"
          >
            <T>{"Explore state coverage"}</T>
          </Link>
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold text-slate-900">
          <T>{"Frequently asked questions"}</T>
        </h2>
        {faqs.map((f) => (
          <div key={f.question} className="border-t border-slate-200 py-4">
            <h3 className="font-semibold text-slate-900">
              <T>{f.question}</T>
            </h3>
            <p className="mt-1 text-slate-700">
              <T>{f.answer}</T>
            </p>
          </div>
        ))}
      </section>

      {/* Merged Privacy & Data Choices Section */}
      <section id="privacy" className="space-y-6 border-t border-slate-200 pt-8">
        <div className="space-y-2">
          <h2 className="text-2xl font-bold text-slate-900">
            <T>{"Privacy and your choices"}</T>
          </h2>
          <p className="text-slate-600">
            <T>{"Updated 9 December 2026. Browse state guides and institution directories without creating an account. Do not submit Aadhaar numbers, identity documents, passwords or marksheets in reports or chat."}</T>
          </p>
        </div>

        <div className="space-y-2">
          <h3 className="text-lg font-semibold text-slate-900">
            <T>{"What is stored and why"}</T>
          </h3>
          <p>
            <T>{"Accounts use a name, email and hashed password for sign-in. Saved colleges and comparisons are associated with your account. Reports store your correction or privacy request, an optional contact email, consent time and review status so an administrator can respond."}</T>
          </p>
          <p>
            <T>{"Language choices, student-profile preferences, comparisons and saved careers may be stored in this browser. An offline shortlist is stored only when you choose to save a device copy; anyone using the browser can see it."}</T>
          </p>
        </div>

        <div className="space-y-2">
          <h3 className="text-lg font-semibold text-slate-900">
            <T>{"Chat and operational logs"}</T>
          </h3>
          <p>
            <T>{"If enabled, chat sends your current question and retrieved public records to Google Gemini for evidence selection. This chat route does not persist message history. Hosting and service providers may process request metadata under their own policies. Rate limiting uses window-specific IP hashes; stale buckets are pruned after 24 hours. Daily budget totals contain no question text."}</T>
          </p>
          <p>
            <T>{"Zero-result searches may be recorded as query text and domain to improve coverage. Likely contact details are filtered out, but the filter cannot guarantee removal of every personal detail. Do not put personal information in search queries. Server-log retention depends on hosting configuration."}</T>
          </p>
        </div>

        <div className="space-y-2">
          <h3 className="text-lg font-semibold text-slate-900">
            <T>{"Retention and consent"}</T>
          </h3>
          <p>
            <T>{"Accounts, saved items and reports currently have no automatic expiry. They remain until removed through available controls or administrator action, subject to legitimate retention needs. Report consent covers review of that submission and optional follow-up. You may withdraw that consent and request deletion below. Local preferences remain until you clear them or browser storage."}</T>
          </p>
          <p>
            <T>{"The site aims to minimize collection and support correction, consent withdrawal and deletion in line with India’s data-protection framework. This notice is not a certification of legal compliance. Children should use public browsing tools with a parent or guardian; avoid submitting personal data. A verified parental-consent workflow is not implemented."}</T>
          </p>
        </div>

        <div className="space-y-3">
          <h3 className="text-lg font-semibold text-slate-900">
            <T>{"Clear this device"}</T>
          </h3>
          <PrivacyControls />
        </div>

        <div id="requests" className="space-y-3 pt-2">
          <h3 className="text-lg font-semibold text-slate-900">
            <T>{"Request correction or deletion"}</T>
          </h3>
          <p>
            <T>{"Use the form below and identify the account email or earlier report ID only as needed. Do not attach identity documents. Requests enter the private administrator review queue; submitting a request does not itself delete an account. The administrator may need to verify control of the affected account before taking action. Keep the returned report ID."}</T>
          </p>
          <ReportWrongData entityType="privacy" entityId="privacy-request" />
        </div>
      </section>

      <nav className="flex flex-wrap gap-3 border-t border-slate-200 pt-6">
        <Link
          href="/disclaimer"
          className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors"
        >
          <T>{"Prediction disclaimer"}</T>
        </Link>
      </nav>
    </article>
  );
}
