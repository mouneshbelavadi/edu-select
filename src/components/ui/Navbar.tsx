'use client';
import { T, LanguageSwitcher, useLanguage } from '@/components/providers/LanguageProvider';


import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import { GraduationCapIcon, SearchIcon, SparklesIcon, ScaleIcon } from '@/components/ui/Icons';
import { useCompareStore } from '@/lib/store/useCompareStore';
import {
  useStudentProfile,
  getCalendarUrlForProfile,
  getCareersUrlForProfile,
  getInstitutionsUrlForState,
  getPredictorUrlForState,
  getStateGuideUrl,
} from '@/lib/store/useStudentProfile';

const EXPLORE_ROUTES = [
  '/careers',
  '/pathways',
  '/exams',
  '/predictors',
  '/states',
  '/calendar',
  '/scholarships',
  '/puc-colleges',
  '/medical-allied-health',
  '/about-data',
];

export const Navbar: React.FC = () => {
  const pathname = usePathname();
  const { t } = useLanguage();
  const router = useRouter();
  const { data: session, status } = useSession();
  const { selectedColleges } = useCompareStore();
  const { profile, onboardingProfile, hasSavedProfile } = useStudentProfile();

  const savedState = hasSavedProfile ? (onboardingProfile?.state || profile.state || '').trim() : '';
  const collegesHref = getInstitutionsUrlForState(savedState);
  const careersHref = hasSavedProfile ? getCareersUrlForProfile(profile, onboardingProfile) : '/careers';
  const predictorsHref = savedState ? getPredictorUrlForState(savedState) : '/predictors';
  const calendarHref = hasSavedProfile ? getCalendarUrlForProfile(profile, onboardingProfile) : '/calendar';
  const myStateGuideHref = savedState ? getStateGuideUrl(savedState) : '/states';

  const exploreSections = [
    {
      title: 'Directories & Pathways',
      items: [
        { href: '/institutions', label: 'All Institutions Explorer' },
        { href: careersHref, label: 'Careers' },
        { href: '/pathways', label: 'Pathways' },
        { href: '/exams', label: 'Entrance Exams' },
        { href: '/states', label: 'State Admissions Guides (28)' },
        { href: '/puc-colleges', label: 'Pan India PU Colleges (6,600+)' },
        { href: '/medical-allied-health', label: 'Medical & Allied Health Seats' },
      ],
    },
    {
      title: 'Tools & Predictors',
      items: [
        { href: predictorsHref, label: 'Exam Predictors Hub' },
        { href: calendarHref, label: 'Admissions Calendar' },
        { href: '/scholarships', label: 'Scholarships' },
      ],
    },
  ];

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isExploreOpen, setIsExploreOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const exploreRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const closeTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Close mobile menu on route changes
  useEffect(() => {
    setIsMobileMenuOpen(false);
    setShowSearchModal(false);
    setIsExploreOpen(false);
    setIsProfileOpen(false);
  }, [pathname]);

  // Handle outside click and escape key to close dropdown cleanly
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (exploreRef.current && !exploreRef.current.contains(e.target as Node)) {
        setIsExploreOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setIsProfileOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsExploreOpen(false);
        setIsProfileOpen(false);
        setShowSearchModal(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
      if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
    };
  }, []);

  const handleExploreMouseEnter = () => {
    if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
    setIsExploreOpen(true);
  };

  const handleExploreMouseLeave = () => {
    closeTimeoutRef.current = setTimeout(() => {
      setIsExploreOpen(false);
    }, 180);
  };

  const handleExploreToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
    setIsExploreOpen((prev) => !prev);
  };

  // Do not render student Navbar inside the Admin Portal
  if (pathname.startsWith('/admin')) {
    return null;
  }

  const isExploreActive = EXPLORE_ROUTES.some((route) => pathname.startsWith(route));

  // Complete, fully-featured navigation links
  const mobileNavLinks = [
    { href: '/', label: 'Home' },
    { href: '/saved', label: 'My Plan & Shortlist', count: selectedColleges.length },
    { href: '/onboarding', label: hasSavedProfile ? 'Edit My Profile' : 'Personalize Profile' },
    { href: '/search', label: 'Search' },
    { href: collegesHref, label: 'Colleges & Institutions' },
    { href: '/puc-colleges', label: 'Pan India PU Colleges (6,600+)', pill: 'PU' },
    { href: '/medical-allied-health', label: 'Medical & Allied Seats', pill: 'NEET' },
    { href: careersHref, label: 'Careers' },
    { href: '/pathways', label: 'Pathways' },
    { href: '/exams', label: 'Entrance Exams' },
    { href: '/states', label: 'State admissions guides' },
    { href: predictorsHref, label: 'Exam Predictors Hub' },
    { href: calendarHref, label: 'Admissions calendar' },
    { href: '/scholarships', label: 'Scholarships' },
    { href: '/about-data', label: 'Data Sources, Trust & Privacy' },
    { href: '/compare', label: 'Compare', count: selectedColleges.length },
    { href: '/kcet-2026-predictor', label: 'KCET Predictor', highlight: true },
    { href: '/ai-counsellor', label: 'AI Counsellor', pill: 'AI' },
    { href: '/telegram', label: 'Telegram Bot', pill: 'Bot' },
  ];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setShowSearchModal(false);
      setSearchQuery('');
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-white border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-4 xl:px-8 min-h-16 py-2 flex flex-wrap lg:flex-nowrap items-center justify-between gap-2">
          {/* Left: Brand Logo */}
          <Link
            href="/"
            className="flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E2A78] rounded-md shrink-0 mr-1 xl:mr-2"
            aria-label="EduSelect Home"
          >
            <div className="w-7 h-7 xl:w-8 xl:h-8 min-w-[28px] xl:min-w-[32px] min-h-[28px] xl:min-h-[32px] rounded-[8px] bg-ink text-white flex items-center justify-center shadow-xs">
              <GraduationCapIcon className="w-4 h-4 xl:w-5 xl:h-5 text-white" size={20} />
            </div>
            <span className="font-bold text-base xl:text-xl tracking-tight text-[#0F172A] whitespace-nowrap">
              Edu<span className="text-ink">Select</span>
            </span>
          </Link>

          {/* Center: Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-0.5 xl:gap-1 shrink-0" aria-label="Main Navigation">
            <Link
              href="/"
              className={`px-2 xl:px-2.5 py-1.5 rounded-[8px] text-[11px] xl:text-xs font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-ink ${pathname === '/'
                ? 'text-ink font-bold bg-blue-50/60'
                : 'text-[#475569] hover:text-[#0F172A] hover:bg-slate-50'
                }`}
            > <T>{"Home"}</T> </Link>

            <Link
              href={collegesHref}
              className={`px-2 xl:px-2.5 py-1.5 rounded-[8px] text-[11px] xl:text-xs font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-ink ${pathname.startsWith('/institutions') || pathname.startsWith('/colleges')
                ? 'text-ink font-bold bg-blue-50/60'
                : 'text-[#475569] hover:text-[#0F172A] hover:bg-slate-50'
                }`}
            > <T>{"Colleges"}</T> </Link>

            {/* Explore Grouped Dropdown */}
            <div
              ref={exploreRef}
              className="relative shrink-0"
              onMouseEnter={handleExploreMouseEnter}
              onMouseLeave={handleExploreMouseLeave}
            >
              <button
                type="button"
                onClick={handleExploreToggle}
                aria-expanded={isExploreOpen}
                aria-haspopup="true"
                className={`px-2 xl:px-2.5 py-1.5 rounded-[8px] text-[11px] xl:text-xs font-semibold whitespace-nowrap shrink-0 transition-colors flex items-center gap-1 focus-visible:outline-2 focus-visible:outline-ink cursor-pointer ${isExploreActive || isExploreOpen
                  ? 'text-ink font-bold bg-blue-50/60'
                  : 'text-[#475569] hover:text-[#0F172A] hover:bg-slate-50'
                  }`}
              >
                <span> <T>{"Explore"}</T> </span>
                <svg
                  className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${isExploreOpen ? 'rotate-180 text-ink' : 'text-slate-400'}`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {isExploreOpen && (
                <div className="absolute top-full left-0 pt-1.5 w-64 z-50 animate-in fade-in slide-in-from-top-1 duration-150">
                  <div className="bg-white border border-[#E2E8F0] rounded-[12px] shadow-lg shadow-blue-950/10 py-1.5 max-h-[calc(100vh-5rem)] overflow-y-auto">
                      {
                        exploreSections.map((section, idx) => (
                          <div
                            key={section.title}
                            className={idx > 0 ? 'mt-1 pt-1 border-t border-[#E2E8F0]' : ''}
                          >
                            <div className="px-3.5 pt-1.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                              <T>{section.title}</T>
                            </div>
                            {section.items.map((item) => (
                              <Link
                                key={`${section.title}-${item.href}`}
                                href={item.href}
                                onClick={() => setIsExploreOpen(false)}
                                className={`block px-3.5 py-2 text-xs font-medium transition-colors ${pathname.startsWith(item.href.split('?')[0])
                                    ? 'text-ink font-bold bg-blue-50/60'
                                    : 'text-[#475569] hover:text-[#0F172A] hover:bg-slate-50'
                                  }`}
                              >
                                <T>{item.label}</T>
                              </Link>
                            ))}
                          </div>
                        ))
                      }
                  </div>
                </div>
              )}
            </div>

            <Link
              href="/compare"
              className={`px-2 xl:px-2.5 py-1.5 rounded-[8px] text-[11px] xl:text-xs font-semibold whitespace-nowrap shrink-0 transition-colors flex items-center gap-1 focus-visible:outline-2 focus-visible:outline-ink ${pathname.startsWith('/compare')
                ? 'text-ink font-bold bg-blue-50/60'
                : 'text-[#475569] hover:text-[#0F172A] hover:bg-slate-50'
                }`}
            >
              <span> <T>{"Compare"}</T> </span>
              {selectedColleges.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-ink text-white leading-none">
                  {selectedColleges.length}
                </span>
              )}
            </Link>

            <Link
              href="/kcet-2026-predictor"
              className={`px-2 xl:px-2.5 py-1.5 rounded-full text-[11px] xl:text-xs font-bold whitespace-nowrap shrink-0 transition-all flex items-center gap-1 border ${pathname === '/kcet-2026-predictor'
                ? 'bg-ink text-white border-ink'
                : 'bg-blue-50 text-ink border-blue-200 hover:bg-blue-100 hover:border-blue-300'
                }`}
            >
              <span> <T>{"KCET Predictor"}</T> </span>
            </Link>

            <Link
              href="/ai-counsellor"
              className={`px-2 xl:px-2.5 py-1.5 rounded-[8px] text-[11px] xl:text-xs font-semibold whitespace-nowrap shrink-0 transition-colors flex items-center gap-1 focus-visible:outline-2 focus-visible:outline-ink ${pathname.startsWith('/ai-counsellor')
                ? 'text-ink font-bold bg-blue-50/60'
                : 'text-[#475569] hover:text-[#0F172A] hover:bg-slate-50'
                }`}
            >
              <span> <T>{"AI Counsellor"}</T> </span>
              <span className="px-1 xl:px-1.5 py-0.5 rounded text-[9px] xl:text-[10px] font-bold bg-marigold/20 text-[#B26E00] leading-none shrink-0">
                AI
              </span>
            </Link>

            <Link
              href="/telegram"
              className={`px-2 xl:px-2.5 py-1.5 rounded-[8px] text-[11px] xl:text-xs font-semibold whitespace-nowrap shrink-0 transition-colors flex items-center gap-1 focus-visible:outline-2 focus-visible:outline-ink ${pathname.startsWith('/telegram')
                ? 'text-ink font-bold bg-blue-50/60'
                : 'text-[#475569] hover:text-[#0F172A] hover:bg-slate-50'
                }`}
            >
              <svg className="w-3.5 h-3.5 text-[#24A1DE] shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.894 8.221l-1.97 9.28c-.145.658-.537.818-1.084.508l-3-2.21-1.446 1.394c-.14.18-.357.295-.6.295-.002 0-.003 0-.005 0l.213-3.054 5.56-5.022c.24-.213-.054-.334-.373-.121l-6.869 4.326-2.96-.924c-.643-.204-.657-.643.136-.953l11.57-4.458c.538-.196 1.006.128.832.943z" />
              </svg>
              <span><T>{"Telegram Bot"}</T></span>
            </Link>
          </nav>

          {/* Right: Search, Auth & Mobile Menu */}
          <div className="flex items-center gap-1.5 xl:gap-2 shrink-0">
            <LanguageSwitcher />
            {/* Quick Search Button */}
            <button
              type="button"
              onClick={() => setShowSearchModal(true)}
              className="p-1.5 xl:p-2 rounded-[8px] text-[#475569] hover:text-[#0F172A] hover:bg-slate-100 transition-colors focus-visible:outline-2 focus-visible:outline-[#1D4ED8] shrink-0"
              title="Search Colleges, PUC, Medical, Careers & Exams"
              aria-label={t("Search")}
            >
              <SearchIcon className="w-4 h-4 text-[#475569]" />
            </button>

            {/* Desktop Auth & Profile Menu */}
            <div className="hidden sm:flex items-center gap-1.5 xl:gap-2 shrink-0">
              {status === 'loading' ? (
                <div className="w-16 h-8 bg-slate-100 rounded-[8px] animate-pulse" />
              ) : (
                <>
                  <div ref={profileRef} className="relative shrink-0">
                    <button
                      type="button"
                      onClick={() => setIsProfileOpen((prev) => !prev)}
                      aria-expanded={isProfileOpen}
                      aria-haspopup="menu"
                      aria-label={session?.user ? 'Account & Profile Menu' : 'My Plan & Profile Menu'}
                      className={`flex items-center gap-1.5 text-[11px] xl:text-xs font-semibold px-2 xl:px-2.5 py-1.5 rounded-[8px] border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        pathname === '/saved' || pathname === '/onboarding' || isProfileOpen
                          ? 'border-[#1D4ED8] text-[#1D4ED8] bg-blue-50/60'
                          : 'border-[#E2E8F0] text-[#0F172A] hover:border-blue-300 hover:bg-blue-50/40'
                      }`}
                    >
                      {session?.user ? (
                        <>
                          <div className="w-5 h-5 rounded-full bg-[#1D4ED8] text-white font-bold text-[10px] flex items-center justify-center shrink-0">
                            {session.user.name?.[0]?.toUpperCase() || 'U'}
                          </div>
                          <span className="max-w-[64px] xl:max-w-[80px] truncate">{session.user.name?.split(' ')[0]}</span>
                        </>
                      ) : (
                        <>
                          <span
                            className={`w-5 h-5 rounded-full font-bold text-[10px] flex items-center justify-center shrink-0 ${
                              hasSavedProfile ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-700'
                            }`}
                            aria-hidden="true"
                          >
                            {hasSavedProfile ? (savedState?.[0]?.toUpperCase() || 'P') : 'M'}
                          </span>
                          <span><T>{"My Plan"}</T></span>
                        </>
                      )}
                      <svg
                        className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${isProfileOpen ? 'rotate-180 text-[#1D4ED8]' : 'text-slate-400'}`}
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        aria-hidden="true"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>

                    {isProfileOpen && (
                      <div
                        role="menu"
                        className="absolute right-0 top-full mt-1.5 w-56 bg-white border border-[#E2E8F0] rounded-[12px] shadow-lg shadow-blue-950/10 py-1.5 z-50 animate-in fade-in slide-in-from-top-1 duration-150"
                      >
                        <Link
                          href="/saved"
                          role="menuitem"
                          onClick={() => setIsProfileOpen(false)}
                          className={`block px-3.5 py-2 text-xs font-medium transition-colors ${
                            pathname === '/saved'
                              ? 'text-[#1D4ED8] font-bold bg-blue-50/60'
                              : 'text-[#0F172A] hover:bg-slate-50'
                          }`}
                        >
                          <T>{"My Plan & Shortlist"}</T>
                        </Link>
                        <Link
                          href="/onboarding"
                          role="menuitem"
                          onClick={() => setIsProfileOpen(false)}
                          className={`block px-3.5 py-2 text-xs font-medium transition-colors ${
                            pathname === '/onboarding'
                              ? 'text-[#1D4ED8] font-bold bg-blue-50/60'
                              : 'text-[#0F172A] hover:bg-slate-50'
                          }`}
                        >
                          <T>{hasSavedProfile ? 'Edit My Profile' : 'Personalize Profile'}</T>
                        </Link>
                        {savedState && (
                          <Link
                            href={myStateGuideHref}
                            role="menuitem"
                            onClick={() => setIsProfileOpen(false)}
                            className="block px-3.5 py-2 text-xs font-medium text-[#475569] hover:text-[#0F172A] hover:bg-slate-50 transition-colors"
                          >
                            <T>{`${savedState} Guide`}</T>
                          </Link>
                        )}
                        {session?.user && (
                          <div className="mt-1 pt-1 border-t border-[#E2E8F0]">
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                setIsProfileOpen(false);
                                try {
                                  localStorage.removeItem('eduselect-offline-shortlist');
                                } catch {}
                                void signOut({ callbackUrl: '/' });
                              }}
                              className="w-full text-left px-3.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            >
                              <T>{"Logout"}</T>
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {!session?.user && (
                    <>
                      <Link
                        href="/login"
                        className="px-2 xl:px-2.5 py-1.5 text-[11px] xl:text-xs font-semibold whitespace-nowrap shrink-0 text-[#0F172A] hover:text-[#1D4ED8] rounded-[8px] transition-colors"
                      > <T>{"Log In"}</T> </Link>
                      <Link
                        href="/signup"
                        className="px-2.5 xl:px-3.5 py-1.5 text-[11px] xl:text-xs font-semibold whitespace-nowrap shrink-0 text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-[8px] transition-colors shadow-xs"
                      > <T>{"Sign Up"}</T> </Link>
                    </>
                  )}
                </>
              )}
            </div>

            {/* Mobile Hamburger Toggle */}
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2 rounded-[8px] text-[#475569] hover:text-[#0F172A] hover:bg-slate-100 lg:hidden focus-visible:outline-2 focus-visible:outline-[#1D4ED8] shrink-0"
              aria-label={t("Toggle navigation menu")}
              aria-expanded={isMobileMenuOpen}
            >
              {isMobileMenuOpen ? (
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : (
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {isMobileMenuOpen && (
          <div className="lg:hidden bg-white border-b border-[#E2E8F0] px-4 pt-2 pb-6 flex flex-col gap-2 max-h-[calc(100vh-4rem)] overflow-y-auto">
            <nav className="flex flex-col gap-1" aria-label="Mobile Navigation">
              {mobileNavLinks.map((link) => {
                const baseHref = link.href.split('?')[0];
                const isActive =
                  baseHref === '/'
                    ? pathname === '/'
                    : pathname.startsWith(baseHref) ||
                      (baseHref === '/institutions' && pathname.startsWith('/colleges'));
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`px-3 py-2 rounded-[8px] text-sm font-semibold transition-colors flex items-center justify-between ${isActive ? 'text-[#1D4ED8] bg-blue-50/60 font-bold' : 'text-[#475569] hover:bg-slate-50'
                      }`}
                  >
                    <span><T>{link.label}</T></span>
                    {typeof link.count === 'number' && link.count > 0 && (
                      <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-[#1D4ED8] text-white">
                        {link.count}
                      </span>
                    )}
                    {link.pill && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-[#1D4ED8]">
                        {link.pill}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>

            <div className="border-t border-[#E2E8F0] pt-4 mt-2">
              {session?.user ? (
                <div className="flex flex-col gap-2">
                  <Link
                    href="/saved"
                    className="px-3 py-2 text-sm font-semibold text-[#0F172A] hover:bg-slate-50 rounded-[8px] flex items-center justify-between"
                  >
                    <span> <T>{"My Dashboard & Saved Colleges"}</T> </span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => { try { localStorage.removeItem('eduselect-offline-shortlist'); } catch { } void signOut({ callbackUrl: '/' }); }}
                    className="w-full text-left px-3 py-2 text-sm font-semibold text-rose-600 hover:bg-rose-50 rounded-[8px]"
                  > <T>{"Sign Out"}</T> </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href="/login"
                    className="py-2.5 text-center text-sm font-semibold text-[#0F172A] border border-[#E2E8F0] rounded-[8px] hover:bg-slate-50"
                  > <T>{"Log In"}</T> </Link>
                  <Link
                    href="/signup"
                    className="py-2.5 text-center text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-[8px]"
                  > <T>{"Sign Up"}</T> </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Quick Database Search Modal */}
      {showSearchModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-start justify-center pt-20 px-4">
          <div className="bg-white rounded-[12px] p-6 w-full max-w-xl shadow-xl border border-[#E2E8F0] flex flex-col gap-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <h3 className="font-bold text-[#0F172A] text-base flex items-center gap-2">
                <SearchIcon className="w-5 h-5 text-[#1D4ED8]" />
                <span> <T>{"Search EduSelect Database"}</T> </span>
              </h3>
              <button
                type="button"
                onClick={() => setShowSearchModal(false)}
                className="text-[#64748B] hover:text-[#0F172A] text-lg font-bold p-1"
                aria-label={t("Close search")}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSearchSubmit} className="flex gap-2">
              <input
                type="text"
                placeholder={t("Search colleges, PUC, medical, careers, exams...")}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                autoFocus
                className="flex-1 px-4 py-2.5 bg-slate-50 border border-[#E2E8F0] rounded-[8px] text-[#0F172A] text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
              <button
                type="submit"
                className="px-5 py-2.5 bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold text-sm rounded-[8px] transition-colors"
              > <T>{"Search"}</T> </button>
            </form>

            <div className="pt-2 border-t border-[#E2E8F0]">
              <p className="text-xs font-semibold text-[#64748B] mb-2">
                <T>{"Or explore directly:"}</T>
              </p>
              <div className="flex flex-wrap gap-2">
                {[
                  { href: '/search', label: 'Universal Search' },
                  { href: '/institutions', label: 'All Institutions' },
                  { href: '/states', label: 'State Guides' },
                  { href: '/exams', label: 'Entrance Exams' },
                  { href: '/puc-colleges', label: 'PUC Colleges' },
                  { href: '/medical-allied-health', label: 'Medical & Allied' },
                ].map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setShowSearchModal(false)}
                    className="px-3 py-1.5 rounded-full text-xs font-semibold bg-slate-100 hover:bg-blue-50 text-[#475569] hover:text-[#1D4ED8] border border-[#E2E8F0] hover:border-blue-200 transition-colors"
                  >
                    <T>{item.label}</T>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
