import Link from 'next/link';
import { jsonLd } from '@/lib/seo';
export const metadata = { title: 'Data sources and verification | EduSelect', description: 'Understand provenance, incomplete coverage and how to report corrections.', alternates: { canonical: '/about-data' } };
const faqs = [
  { question: 'Does verified mean a rule is current forever?', answer: 'No. Verification applies to the stated fact, source and check date. Rules can change; read the current official notice before acting.' },
  { question: 'Does an empty document checklist mean no documents are needed?', answer: 'No. It means no verified requirements currently match your selections. Confirm the full list in the official admission notice.' },
  { question: 'Are predictions admission guarantees?', answer: 'No. Predictions are estimates based on stored data and model assumptions. They do not establish eligibility or guarantee admission.' },
];
export default function AboutDataPage() {
 return <article className="mx-auto max-w-5xl px-4 py-10 space-y-7 leading-relaxed">
  <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(f => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })) }) }} />
  <h1 className="text-3xl font-bold">Our data and its limits</h1><p>EduSelect is independent and has no affiliation with any government body or college. It helps you find sources and plan; it does not make admissions decisions.</p>
  <section id="sources"><h2 className="text-xl font-semibold">Sources and provenance</h2><p>New factual records include source URL, data year, last verification date, confidence and verification status. We use public official notices and government directories. A directory link is a starting point, not evidence of every admissions rule. Each state guide shows the specific facts checked and the remaining gaps.</p><p>Legacy institution, cutoff and career records are retained for compatibility and must not be assumed verified. Missing new facts remain null and pending. A structural validation test checks data shape; it does not establish that a fee, salary or rule is accurate.</p></section>
  <section><h2 className="text-xl font-semibold">Coverage and corrections</h2><p>All 28 states and 8 union territories have guides, but most sections still need verification. The printable checklist is explicitly incomplete until relevant official requirements are checked. Calendar exports exclude pending dates. Scholarship amounts remain unknown where no official value was verified.</p><p>Use “Report wrong data” on a college, cutoff or state page to suggest a correction with an official source. Administrators review submissions before changing data. Reports are not published automatically.</p><Link href="/states" className="text-blue-800 underline">Explore state coverage</Link></section>
  <section><h2 className="text-xl font-semibold">Frequently asked questions</h2>{faqs.map(f => <div key={f.question} className="border-t py-4"><h3 className="font-semibold">{f.question}</h3><p>{f.answer}</p></div>)}</section>
  <nav className="flex flex-wrap gap-6"><Link href="/privacy" className="text-blue-800 underline">Privacy and deletion requests</Link><Link href="/disclaimer" className="text-blue-800 underline">Prediction disclaimer</Link></nav>
 </article>;
}
