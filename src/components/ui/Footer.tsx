'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { GraduationCapIcon } from '@/components/ui/Icons';
import { T } from '@/components/providers/LanguageProvider';

const FEATURE_LINKS = [
  { href: '/search', label: 'Search' },
  { href: '/institutions', label: 'All Institutions' },
  { href: '/colleges', label: 'Colleges' },
  { href: '/states', label: 'State Guides' },
  { href: '/predictors', label: 'Predictors' },
  { href: '/exams', label: 'Exams' },
  { href: '/calendar', label: 'Calendar' },
  { href: '/scholarships', label: 'Scholarships' },
  { href: '/cost-calculator', label: 'Cost Calculator' },
];

const TRUST_LINKS = [
  { href: '/about-data', label: 'About' },
  { href: '/about-data#sources', label: 'Data Sources' },
  { href: '/privacy#requests', label: 'Contact' },
  { href: '/privacy', label: 'Privacy Policy' },
  { href: '/disclaimer', label: 'Disclaimer' },
];

export const Footer: React.FC = () => {
  const pathname = usePathname();

  // Hide footer on /admin routes
  if (pathname.startsWith('/admin')) {
    return null;
  }

  return (
    <footer className="w-full bg-[#F8FAFC] border-t border-[#E2E8F0] py-12 mt-auto">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="flex flex-col lg:flex-row items-start justify-between gap-8 pb-8 border-b border-[#E2E8F0]">
          {/* Brand & Mission */}
          <div className="flex flex-col gap-2 max-w-sm">
            <Link href="/" className="flex items-center gap-2.5" aria-label="EduSelect Home">
              <div className="w-7 h-7 rounded-[6px] bg-[#1D4ED8] text-white flex items-center justify-center">
                <GraduationCapIcon className="w-4 h-4 text-white" />
              </div>
              <span className="font-bold text-lg text-[#0F172A]">
                Edu<span className="text-[#1D4ED8]">Select</span>
              </span>
            </Link>
            <p className="text-sm text-[#475569] leading-relaxed">
              <T>{"A free career-guidance platform for Indian students. Discover step-by-step roadmaps, entrance exams, and college records with verification status."}</T>
            </p>
          </div>

          {/* Navigation Links */}
          <nav className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-10 text-sm text-[#475569]" aria-label="Footer Navigation">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#0F172A] mb-2.5">
                <T>{"Features & Tools"}</T>
              </h2>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-medium">
                {FEATURE_LINKS.map((link) => (
                  <Link key={link.href} href={link.href} className="hover:text-[#1D4ED8] transition-colors">
                    <T>{link.label}</T>
                  </Link>
                ))}
              </div>
            </div>

            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#0F172A] mb-2.5">
                <T>{"Platform & Trust"}</T>
              </h2>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-medium">
                {TRUST_LINKS.map((link) => (
                  <Link key={link.href} href={link.href} className="hover:text-[#1D4ED8] transition-colors">
                    <T>{link.label}</T>
                  </Link>
                ))}
              </div>
            </div>
          </nav>
        </div>

        {/* Disclaimer & Copyright */}
        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#64748B]">
          <p className="leading-relaxed">
            <T>{"Predictions are estimates and data may be outdated. Confirm on official portals. EduSelect is not affiliated with any government body or college."}</T>
          </p>
          <div className="flex items-center gap-4 shrink-0">
            <span>© {new Date().getFullYear()} EduSelect. <T>{"All rights reserved."}</T></span>
            <a
              href="https://github.com/mouneshbelavadi/edu-select"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#0F172A] transition-colors"
              aria-label="GitHub"
            >
              GitHub
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};
