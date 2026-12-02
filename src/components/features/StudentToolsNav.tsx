import { T } from '@/components/providers/LanguageProvider';
import Link from 'next/link';
export function StudentToolsNav() {
  return <nav aria-label="Student planning tools" className="mb-8 flex flex-wrap gap-x-5 gap-y-2 print:hidden">
    {[['State guides', '/states'], ['Admissions calendar', '/calendar'], ['Document checklist', '/documents'], ['Cost calculator', '/cost-calculator'], ['Scholarships', '/scholarships']].map(([label, href]) => <Link className="inline-block py-3 text-blue-800 underline" key={href} href={href}><T>{label}</T></Link>)}
  </nav>;
}
