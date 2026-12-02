import Link from 'next/link';
import { jsonLd } from '@/lib/seo';
import { T } from '@/components/providers/LanguageProvider';
export const metadata = { title: 'Data sources and verification | EduSelect', description: 'Understand provenance, incomplete coverage and how to report corrections.', alternates: { canonical: '/about-data' } };
const faqs = [
  { question: 'Does verified mean a rule is current forever?', answer: 'No. Verification applies to the stated fact, source and check date. Rules can change; read the current official notice before acting.' },
  { question: 'Does an empty document checklist mean no documents are needed?', answer: 'No. It means no verified requirements currently match your selections. Confirm the full list in the official admission notice.' },
  { question: 'Are predictions admission guarantees?', answer: 'No. Predictions are estimates based on stored data and model assumptions. They do not establish eligibility or guarantee admission.' },
];
export default function AboutDataPage() {
 return <article className="mx-auto max-w-5xl px-4 py-10 space-y-7 leading-relaxed">
  <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(f => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })) }) }} />
  <h1 className="text-3xl font-bold"><T>{"Our data and its limits"}</T></h1><p><T>{"EduSelect is independent and has no affiliation with any government body or college. It helps you find sources and plan; it does not make admissions decisions."}</T></p>
  <section id="sources"><h2 className="text-xl font-semibold"><T>{"Sources and provenance"}</T></h2><p><T>{"New factual records include source URL, data year, last verification date, confidence and verification status. We use public official notices and government directories. A directory link is a starting point, not evidence of every admissions rule. Each state guide shows the specific facts checked and the remaining gaps."}</T></p><p><T>{"Legacy institution, cutoff and career records are retained for compatibility and must not be assumed verified. Missing new facts remain null and pending. A structural validation test checks data shape; it does not establish that a fee, salary or rule is accurate."}</T></p></section>
  <section><h2 className="text-xl font-semibold"><T>{"Coverage and corrections"}</T></h2><p><T>{"All 28 states and 8 union territories have guides, but most sections still need verification. The printable checklist is explicitly incomplete until relevant official requirements are checked. Calendar exports exclude pending dates. Scholarship amounts remain unknown where no official value was verified."}</T></p><p><T>{"Use “Report wrong data” on a college, cutoff or state page to suggest a correction with an official source. Administrators review submissions before changing data. Reports are not published automatically."}</T></p><Link href="/states" className="text-blue-800 underline"><T>{"Explore state coverage"}</T></Link></section>
  <section><h2 className="text-xl font-semibold"><T>{"Frequently asked questions"}</T></h2>{faqs.map(f => <div key={f.question} className="border-t py-4"><h3 className="font-semibold"><T>{f.question}</T></h3><p><T>{f.answer}</T></p></div>)}</section>
  <nav className="flex flex-wrap gap-6"><Link href="/privacy" className="text-blue-800 underline"><T>{"Privacy and deletion requests"}</T></Link><Link href="/disclaimer" className="text-blue-800 underline"><T>{"Prediction disclaimer"}</T></Link></nav>
 </article>;
}
