'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { T } from '@/components/providers/LanguageProvider';

const TOOLS = [
  { label: 'State guides', href: '/states' },
  { label: 'Admissions calendar', href: '/calendar' },
  { label: 'Document checklist', href: '/documents' },
  { label: 'Cost calculator', href: '/cost-calculator' },
  { label: 'Scholarships', href: '/scholarships' },
] as const;

export function StudentToolsNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Student planning tools" className="mb-6 flex flex-wrap gap-2 print:hidden">
      {TOOLS.map(({ label, href }) => {
        const isActive = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={isActive ? 'page' : undefined}
            className={`inline-flex items-center rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors shadow-xs ${
              isActive
                ? 'border-[#1E2A78] bg-[#1E2A78] text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-[#1D4ED8]'
            }`}
          >
            <T>{label}</T>
          </Link>
        );
      })}
    </nav>
  );
}
