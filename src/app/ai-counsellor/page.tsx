'use client';

import React, { useState, useEffect, useRef, useMemo, useCallback, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  SparklesIcon,
  CheckIcon,
  ArrowRightIcon,
  GraduationCapIcon,
  BuildingLibraryIcon,
  CompassIcon,
  BookOpenIcon,
  ScaleIcon,
  MapPinIcon,
} from '@/components/ui/Icons';

type TopicIconType =
  | 'compass'
  | 'calendar'
  | 'badge'
  | 'grad'
  | 'book'
  | 'building'
  | 'document'
  | 'scale'
  | 'pin'
  | 'university'
  | 'award'
  | 'map';

function TopicIcon({ type, className = 'w-4 h-4' }: { type: TopicIconType; className?: string }) {
  switch (type) {
    case 'compass':
      return <CompassIcon className={className} aria-hidden="true" />;
    case 'grad':
      return <GraduationCapIcon className={className} aria-hidden="true" />;
    case 'book':
      return <BookOpenIcon className={className} aria-hidden="true" />;
    case 'building':
    case 'university':
      return <BuildingLibraryIcon className={className} aria-hidden="true" />;
    case 'scale':
      return <ScaleIcon className={className} aria-hidden="true" />;
    case 'pin':
      return <MapPinIcon className={className} aria-hidden="true" />;
    case 'calendar':
      return (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
          <line x1="16" x2="16" y1="2" y2="6" />
          <line x1="8" x2="8" y1="2" y2="6" />
          <line x1="3" x2="21" y1="10" y2="10" />
        </svg>
      );
    case 'badge':
      return (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <rect width="20" height="14" x="2" y="5" rx="2" />
          <circle cx="8" cy="12" r="2" />
          <path d="M14 10h4" />
          <path d="M14 14h4" />
        </svg>
      );
    case 'document':
      return (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="8" x2="16" y1="13" y2="13" />
          <line x1="8" x2="16" y1="17" y2="17" />
        </svg>
      );
    case 'award':
      return (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <circle cx="12" cy="8" r="6" />
          <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
        </svg>
      );
    case 'map':
      return (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21" />
          <line x1="9" x2="9" y1="3" y2="18" />
          <line x1="15" x2="15" y1="6" y2="21" />
        </svg>
      );
  }
}

interface MessageSource {
  title: string;
  url: string;
  type: string;
  tier?: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  sources?: MessageSource[];
}

interface QuickTopic {
  id: string;
  category: string;
  iconType: TopicIconType;
  title: string;
  prompt: string;
  badge: string;
}

const CAREER_TOPIC_CATEGORIES = [
  { id: 'all', label: 'All Project Topics (Verified & Estimates)' },
  { id: 'institutions', label: 'Colleges & Institutions' },
  { id: 'exams', label: 'Exams & Dates' },
  { id: 'careers', label: 'Careers & Pathways' },
  { id: 'scholarships', label: 'Scholarships' },
  { id: 'states', label: 'State Guides & PSCs' },
];

const PRE_FILLED_QUESTIONS: QuickTopic[] = [
  {
    id: 'iit-bombay',
    category: 'institutions',
    iconType: 'university',
    title: 'IIT Bombay (Engineering Directory)',
    prompt: 'Tell me about IIT Bombay',
    badge: 'Directory',
  },
  {
    id: 'kcet-kea',
    category: 'exams',
    iconType: 'compass',
    title: 'KCET & Karnataka Authority (KEA)',
    prompt: 'What is the Karnataka Common Entrance Test (KCET) and KEA?',
    badge: 'Official Verified',
  },
  {
    id: 'jee-2027-dates',
    category: 'exams',
    iconType: 'calendar',
    title: 'JEE Main 2027 Session 1 Dates',
    prompt: 'When are JEE Main 2027 Session 1 exam dates?',
    badge: 'Official Calendar',
  },
  {
    id: 'aicte-pragati',
    category: 'scholarships',
    iconType: 'grad',
    title: 'AICTE Pragati Scholarship & Deadline',
    prompt: 'Tell me about AICTE Pragati Scholarship for Girl Students and its deadline',
    badge: 'Official Verified',
  },
  {
    id: 'kl-med-colleges',
    category: 'institutions',
    iconType: 'building',
    title: 'Medical Colleges in Kerala',
    prompt: 'Show medical colleges in Kerala',
    badge: 'Directory',
  },
  {
    id: 'branch-cse',
    category: 'careers',
    iconType: 'book',
    title: 'Computer Science Engineering (CSE)',
    prompt: 'Tell me about Computer Science engineering branch and careers',
    badge: 'Career Guide',
  },
  {
    id: 'rvce-kcet-cutoff',
    category: 'exams',
    iconType: 'scale',
    title: 'RVCE KCET Historical Cutoffs',
    prompt: 'Show KCET cutoff estimate for RV College of Engineering',
    badge: 'Unverified Estimate',
  },
  {
    id: 'ka-kseab',
    category: 'states',
    iconType: 'document',
    title: 'Karnataka SSLC & II PUC Board (KSEAB)',
    prompt: 'Which board conducts Karnataka SSLC and II PUC examination results (KSEAB)?',
    badge: 'Official Verified',
  },
  {
    id: 'mh-eng-colleges',
    category: 'institutions',
    iconType: 'university',
    title: 'Engineering Colleges in Maharashtra',
    prompt: 'Show engineering colleges in Maharashtra',
    badge: 'Directory',
  },
  {
    id: 'ka-puc-colleges',
    category: 'institutions',
    iconType: 'building',
    title: 'PU Colleges in Karnataka',
    prompt: 'Show PU colleges in Karnataka',
    badge: 'Directory',
  },
  {
    id: 'gj-law-colleges',
    category: 'institutions',
    iconType: 'scale',
    title: 'Law Colleges in Gujarat',
    prompt: 'Show law colleges in Gujarat',
    badge: 'Directory',
  },
  {
    id: 'tn-bba-mba',
    category: 'institutions',
    iconType: 'award',
    title: 'BBA vs MBA Colleges in Tamil Nadu',
    prompt: 'Compare BBA vs MBA colleges in Tamil Nadu',
    badge: 'Directory',
  },
  {
    id: 'neet-ug-guide',
    category: 'exams',
    iconType: 'compass',
    title: 'NEET-UG Entrance Exam Guide',
    prompt: 'Tell me about NEET-UG entrance exam',
    badge: 'Exam Guide',
  },
  {
    id: 'after-12-pcm',
    category: 'careers',
    iconType: 'compass',
    title: 'Career Pathways After 12th PCM',
    prompt: 'What are the career pathways after 12th PCM?',
    badge: 'Career Guide',
  },
  {
    id: 'govt-jobs-guide',
    category: 'careers',
    iconType: 'badge',
    title: 'Government Jobs (UPSC / SSC)',
    prompt: 'Tell me about government jobs after graduation like UPSC and SSC',
    badge: 'Career Guide',
  },
  {
    id: 'top-class-sc',
    category: 'scholarships',
    iconType: 'book',
    title: 'Top Class Scholarship (SC) & Deadline',
    prompt: 'Tell me about Top Class Scholarship for SC Students and its deadline',
    badge: 'Official Verified',
  },
  {
    id: 'ka-ssp',
    category: 'scholarships',
    iconType: 'building',
    title: 'Karnataka State Scholarship Portal (SSP)',
    prompt: 'What is the Karnataka State Scholarship Portal (SSP)?',
    badge: 'Official Verified',
  },
  {
    id: 'mh-psc',
    category: 'states',
    iconType: 'map',
    title: 'Maharashtra PSC Authority (MPSC)',
    prompt: 'What is the Maharashtra Public Service Commission authority?',
    badge: 'Official Verified',
  },
  {
    id: 'tn-psc',
    category: 'states',
    iconType: 'map',
    title: 'Tamil Nadu PSC Authority (TNPSC)',
    prompt: 'What is the Tamil Nadu Public Service Commission authority?',
    badge: 'Official Verified',
  },
];

// Lightweight safe markdown renderer component
function MarkdownRenderer({ content }: { content: string }) {
  const renderedElements = useMemo(() => {
    const lines = content.split('\n');
    const elements: React.ReactNode[] = [];
    let currentList: string[] = [];
    let listType: 'ul' | 'ol' | null = null;
    let inTable = false;
    let tableRows: string[][] = [];

    const flushList = () => {
      if (currentList.length > 0 && listType) {
        if (listType === 'ul') {
          elements.push(
            <ul key={`ul-${elements.length}`} className="my-2 space-y-1 list-disc pl-5 text-sm text-slate-700 leading-relaxed">
              {currentList.map((item, idx) => (
                <li key={idx} dangerouslySetInnerHTML={{ __html: formatInline(item) }} />
              ))}
            </ul>
          );
        } else {
          elements.push(
            <ol key={`ol-${elements.length}`} className="my-2 space-y-1 list-decimal pl-5 text-sm text-slate-700 leading-relaxed">
              {currentList.map((item, idx) => (
                <li key={idx} dangerouslySetInnerHTML={{ __html: formatInline(item) }} />
              ))}
            </ol>
          );
        }
        currentList = [];
        listType = null;
      }
    };

    const flushTable = () => {
      if (tableRows.length > 0) {
        const header = tableRows[0];
        const rows = tableRows.slice(1);
        elements.push(
          <div key={`table-${elements.length}`} className="my-3 overflow-x-auto border border-slate-200 rounded-lg shadow-xs">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 text-slate-800 font-semibold border-b border-slate-200">
                <tr>
                  {header.map((col, idx) => (
                    <th key={idx} className="p-2.5 whitespace-nowrap">
                      {col.trim()}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-slate-50/50">
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} className="p-2.5 text-slate-700">
                        {cell.trim()}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
        tableRows = [];
        inTable = false;
      }
    };

    const formatInline = (text: string) => {
      const escaped = text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
      return escaped
        .replace(/\*\*(.*?)\*\*/g, '<strong class="font-semibold text-slate-900">$1</strong>')
        .replace(/\*(.*?)\*/g, '<em class="italic text-slate-800">$1</em>')
        .replace(/`([^`]+)`/g, '<code class="bg-slate-100 text-blue-700 px-1 py-0.5 rounded text-[12px] font-mono">$1</code>')
        .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_m, label, rawUrl) => {
          const url = String(rawUrl).trim();
          const isInternal = url.startsWith('/') && !url.startsWith('//');
          const isExternal = /^https?:\/\//i.test(url);
          if (!isInternal && !isExternal) return label;
          if (isInternal) {
            return `<a href="${url}" class="text-blue-700 underline font-medium hover:text-blue-900">${label}</a>`;
          }
          return `<a href="${url}" class="text-blue-700 underline font-medium hover:text-blue-900" target="_blank" rel="noopener noreferrer">${label}</a>`;
        });
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();

      // Table line
      if (line.startsWith('|') && line.endsWith('|')) {
        flushList();
        if (/^\|[-|\s]+\|$/.test(line)) {
          continue;
        }
        const cols = line.split('|').slice(1, -1);
        tableRows.push(cols);
        inTable = true;
        continue;
      } else if (inTable) {
        flushTable();
      }

      // Empty line
      if (!line) {
        flushList();
        continue;
      }

      // Headings
      if (line.startsWith('#### ')) {
        flushList();
        elements.push(
          <h4 key={`h4-${i}`} className="mt-3 mb-1 text-sm font-bold text-slate-900">
            {line.replace('#### ', '')}
          </h4>
        );
        continue;
      }
      if (line.startsWith('### ')) {
        flushList();
        elements.push(
          <h3 key={`h3-${i}`} className="mt-4 mb-2 text-base font-bold text-slate-900 border-b border-slate-100 pb-1">
            {line.replace('### ', '')}
          </h3>
        );
        continue;
      }
      if (line.startsWith('## ')) {
        flushList();
        elements.push(
          <h2 key={`h2-${i}`} className="mt-4 mb-2 text-lg font-bold text-[#1E2A78]">
            {line.replace('## ', '')}
          </h2>
        );
        continue;
      }

      // Unordered list item
      if (line.startsWith('- ') || line.startsWith('* ')) {
        if (listType !== 'ul') {
          flushList();
          listType = 'ul';
        }
        currentList.push(line.substring(2));
        continue;
      }

      // Ordered list item
      const numMatch = line.match(/^(\d+)\.\s+(.*)$/);
      if (numMatch) {
        if (listType !== 'ol') {
          flushList();
          listType = 'ol';
        }
        currentList.push(numMatch[2]);
        continue;
      }

      // Regular paragraph
      flushList();
      elements.push(
        <p
          key={`p-${i}`}
          className="my-1.5 text-sm text-slate-700 leading-relaxed"
          dangerouslySetInnerHTML={{ __html: formatInline(line) }}
        />
      );
    }

    flushList();
    flushTable();

    return elements;
  }, [content]);

  return <div className="space-y-1">{renderedElements}</div>;
}

function AiCounsellorChat() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') || searchParams.get('query') || '';

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>('all');

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const initialSentRef = useRef(false);

  // Auto-scroll to bottom on new messages
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  // Adjust textarea height dynamically
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 160)}px`;
    }
  }, [inputText]);

  // Send message function wrapped in useCallback for stable reference
  const sendMessage = useCallback(
    async (textToSend?: string) => {
      const text = (textToSend || inputText).trim();
      if (!text || isLoading) return;

      const userMessage: ChatMessage = {
        id: `user-${Date.now()}`,
        role: 'user',
        content: text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, userMessage]);
      setInputText('');
      setIsLoading(true);

      try {
        const history = messages.map((m) => ({
          role: m.role,
          content: m.content,
        }));

        const res = await fetch('/api/ai/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: text, history: history.slice(-6).map(h => ({ role: h.role, content: h.content.slice(0, 2000) })) }),
        });

        const data = await res.json();

        if (data.success && data.reply) {
          const assistantMessage: ChatMessage = {
            id: `assistant-${Date.now()}`,
            role: 'assistant',
            content: data.reply,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            sources: data.sources || [],
          };
          setMessages((prev) => [...prev, assistantMessage]);
        } else {
          const errorMsg = data.error || 'Unable to receive advice right now. Please try again.';
          const assistantMessage: ChatMessage = {
            id: `assistant-${Date.now()}`,
            role: 'assistant',
            content: `**Notice:** ${errorMsg}`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          };
          setMessages((prev) => [...prev, assistantMessage]);
        }
      } catch {
        const assistantMessage: ChatMessage = {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: `**Network Issue:** Could not reach the counsellor service. Please check your connection and try again.`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        setMessages((prev) => [...prev, assistantMessage]);
      } finally {
        setIsLoading(false);
      }
    },
    [inputText, isLoading, messages]
  );

  // Handle initial query from URL
  useEffect(() => {
    if (initialQuery && !initialSentRef.current) {
      initialSentRef.current = true;
      sendMessage(initialQuery);
    }
  }, [initialQuery, sendMessage]);

  // Handle Enter key (Shift+Enter for newline)
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  // Copy message text
  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Clear chat
  const handleClearChat = () => {
    setMessages([]);
    setInputText('');
  };

  // Filtered pre-filled questions based on selected category
  const filteredQuestions = useMemo(() => {
    if (activeCategory === 'all') return PRE_FILLED_QUESTIONS;
    return PRE_FILLED_QUESTIONS.filter((q) => q.category === activeCategory);
  }, [activeCategory]);

  return (
    <div className="flex flex-col h-[calc(100vh-64px)] bg-[#F8FAFC]">
      {/* 1. TOP CHAT HEADER */}
      <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3.5 shrink-0 z-10 shadow-xs">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#1E2A78] to-blue-600 flex items-center justify-center text-white shadow-sm">
              <SparklesIcon className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-bold text-slate-900 leading-tight">
                  EduSelect AI Counsellor
                </h1>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Grounded Records Guide
                </span>
              </div>
              <p className="text-xs text-slate-500 hidden sm:block">
                Verified state guides, exam dates &amp; scholarships plus 26,904 directory institutions, careers &amp; KCET estimates
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleClearChat}
                className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors border border-slate-200 cursor-pointer"
                title="Start a new conversation"
              >
                Clear Chat
              </button>
            )}
            <Link
              href="/careers"
              className="px-3 py-1.5 text-xs font-semibold text-blue-700 hover:text-blue-900 hover:bg-blue-50 rounded-lg transition-colors border border-blue-200 hidden sm:flex items-center gap-1"
            >
              <CompassIcon className="w-3.5 h-3.5" />
              <span>Career Explorer</span>
            </Link>
          </div>
        </div>
      </header>

      {/* 2. CHAT MESSAGES CONTAINER */}
      <main
        className="flex-1 overflow-y-auto px-4 sm:px-6 py-6"
        role="log"
        aria-live="polite"
        aria-relevant="additions"
        aria-label="EduSelect AI Counsellor conversation"
      >
        <div className="max-w-4xl mx-auto space-y-6">
          {/* EMPTY STATE / PURE CHATBOT LANDING WITH PRE-FILLED DATA SELECTOR */}
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center py-4 sm:py-8 text-center">
              <div className="w-16 h-16 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center mb-4 shadow-sm">
                <SparklesIcon className="w-8 h-8 text-blue-600" />
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Ask EduSelect AI Counsellor
              </h2>
              <p className="mt-2 text-sm text-slate-600 max-w-xl leading-relaxed">
                Say hi or ask about verified state portals, exam dates, 37 scholarships, 26,904 institutions across 28 states, 97 exams, career pathways, or historical KCET cutoff references (clearly labeled verified vs directory/estimate).
                Invented fees, salaries, seat counts, personal eligibility verdicts, and admission guarantees are refused by design.
              </p>
              <div className="mt-3 max-w-xl rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-2.5 text-xs text-slate-700 leading-relaxed">
                Need rank &amp; cutoff estimates? Try the{' '}
                <Link href="/kcet-2026-predictor" className="font-semibold text-blue-700 underline hover:text-blue-900">
                  KCET 2026 Predictor
                </Link>
                . Need tuition, living budget, or loan EMI calculations? Use the{' '}
                <Link href="/cost-calculator" className="font-semibold text-blue-700 underline hover:text-blue-900">
                  Cost &amp; EMI Calculator
                </Link>
                .
              </div>

              {/* CATEGORY SELECTOR PILLS */}
              <div className="mt-6 w-full max-w-3xl">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-none justify-start sm:justify-center">
                  {CAREER_TOPIC_CATEGORIES.map((cat) => {
                    const isActive = activeCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setActiveCategory(cat.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                          isActive
                            ? 'bg-[#1E2A78] text-white shadow-xs'
                            : 'bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200'
                        }`}
                      >
                        {cat.label}
                      </button>
                    );
                  })}
                </div>

                {/* PRE-FILLED QUESTIONS GRID */}
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-left">
                  {filteredQuestions.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => sendMessage(item.prompt)}
                      className="p-3.5 bg-white border border-slate-200 hover:border-blue-300 hover:bg-blue-50/30 rounded-xl text-left transition-all duration-150 group flex flex-col justify-between shadow-xs hover:shadow-sm cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-100 text-[#1D4ED8] flex items-center justify-center shrink-0">
                          <TopicIcon type={item.iconType} className="w-4 h-4" />
                        </div>
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 group-hover:bg-blue-100 group-hover:text-blue-700">
                          {item.badge}
                        </span>
                      </div>
                      <div className="mt-2.5">
                        <h3 className="text-xs font-bold text-slate-900 group-hover:text-blue-700 leading-snug">
                          {item.title}
                        </h3>
                        <p className="mt-1 text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                          {item.prompt}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ACTIVE MESSAGES STREAM */}
          {messages.map((message) => {
            const isUser = message.role === 'user';
            return (
              <div
                key={message.id}
                role="article"
                aria-label={isUser ? 'Your message' : 'EduSelect AI Counsellor response'}
                className={`flex gap-3 sm:gap-4 ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                {/* Assistant Avatar */}
                {!isUser && (
                  <div className="w-8 h-8 rounded-xl bg-[#1E2A78] flex items-center justify-center text-white shrink-0 shadow-xs mt-1">
                    <SparklesIcon className="w-4 h-4 text-amber-300" />
                  </div>
                )}

                {/* Message Bubble */}
                <div
                  className={`max-w-[85%] sm:max-w-[78%] rounded-2xl p-4 sm:p-5 shadow-xs transition-all ${
                    isUser
                      ? 'bg-[#1E2A78] text-white rounded-br-xs'
                      : 'bg-white border border-slate-200 text-slate-800 rounded-bl-xs'
                  }`}
                >
                  {isUser ? (
                    <p className="text-sm font-medium leading-relaxed whitespace-pre-wrap">
                      {message.content}
                    </p>
                  ) : (
                    <div>
                      <MarkdownRenderer content={message.content} />

                      {/* Matched Data Source Chips */}
                      {message.sources && message.sources.length > 0 && (
                        <div className="mt-4 pt-3 border-t border-slate-100">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-2">
                            {message.sources.every((s) => s.tier === 'official_verified' || (s.type === 'official' && !s.tier))
                              ? 'Verified Official Sources:'
                              : 'Grounded Platform Sources & References (check provenance labels):'}
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {message.sources.map((src, sIdx) => {
                              const chipClass =
                                'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-slate-50 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 hover:border-blue-200 transition-colors';
                              const chipContent = (
                                <>
                                  {src.type === 'College' || src.type === 'Colleges' || src.type === 'Directory' ? (
                                    <BuildingLibraryIcon className="w-3 h-3 text-slate-400" />
                                  ) : src.type === 'Branch' || src.type === 'Pathway' || src.type === 'Career' ? (
                                    <GraduationCapIcon className="w-3 h-3 text-slate-400" />
                                  ) : (
                                    <CompassIcon className="w-3 h-3 text-slate-400" />
                                  )}
                                  <span>{src.title}</span>
                                  {src.type && src.type !== 'official' && (
                                    <span className="rounded bg-slate-200/80 px-1 py-0.2 text-[9px] font-bold uppercase text-slate-600">
                                      {src.type}
                                    </span>
                                  )}
                                  <ArrowRightIcon className="w-2.5 h-2.5 opacity-60" />
                                </>
                              );

                              if (src.url.startsWith('http')) {
                                return (
                                  <a
                                    key={sIdx}
                                    href={src.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={chipClass}
                                  >
                                    {chipContent}
                                  </a>
                                );
                              }

                              return (
                                <Link key={sIdx} href={src.url} className={chipClass}>
                                  {chipContent}
                                </Link>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Action Bar (Copy) */}
                      <div className="mt-3 pt-2 flex items-center justify-between text-[11px] text-slate-400">
                        <span>{message.timestamp}</span>
                        <button
                          type="button"
                          onClick={() => handleCopy(message.id, message.content)}
                          className="hover:text-slate-700 transition-colors flex items-center gap-1 font-medium cursor-pointer"
                          title="Copy answer"
                        >
                          {copiedId === message.id ? (
                            <>
                              <CheckIcon className="w-3 h-3 text-emerald-600" />
                              <span className="text-emerald-600">Copied</span>
                            </>
                          ) : (
                            <span>Copy</span>
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  {isUser && (
                    <div className="mt-1 text-right text-[10px] text-blue-200/80">
                      {message.timestamp}
                    </div>
                  )}
                </div>

                {/* User Avatar */}
                {isUser && (
                  <div className="w-8 h-8 rounded-xl bg-blue-600 flex items-center justify-center text-white shrink-0 shadow-xs mt-1 text-xs font-bold">
                    You
                  </div>
                )}
              </div>
            );
          })}

          {/* THINKING / TYPING INDICATOR */}
          {isLoading && (
            <div className="flex gap-3 sm:gap-4 justify-start items-center" role="status" aria-live="polite">
              <div className="w-8 h-8 rounded-xl bg-[#1E2A78] flex items-center justify-center text-white shrink-0 shadow-xs">
                <SparklesIcon className="w-4 h-4 text-amber-300" />
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl rounded-bl-xs p-4 shadow-xs flex items-center gap-3">
                <div className="flex gap-1.5 items-center">
                  <span className="w-2 h-2 rounded-full bg-blue-600 animate-bounce [animation-delay:-0.3s]" />
                  <span className="w-2 h-2 rounded-full bg-blue-600 animate-bounce [animation-delay:-0.15s]" />
                  <span className="w-2 h-2 rounded-full bg-blue-600 animate-bounce" />
                </div>
                <span className="text-xs font-medium text-slate-500">
                  Searching EduSelect records &amp; verifying provenance...
                </span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </main>

      {/* 3. STICKY BOTTOM INPUT BAR WITH PRE-FILLED TOPIC PILLS */}
      <footer className="bg-white border-t border-slate-200 p-3 sm:p-4 shrink-0 shadow-lg">
        <div className="max-w-4xl mx-auto">
          {/* PERSISTENT QUICK SELECTOR PILLS STRIP */}
          <div className="mb-2.5 flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 shrink-0 mr-1 hidden sm:inline">
              Suggested:
            </span>
            {PRE_FILLED_QUESTIONS.slice(0, 8).map((q) => (
              <button
                key={q.id}
                type="button"
                onClick={() => sendMessage(q.prompt)}
                disabled={isLoading}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-600 text-[11px] font-medium whitespace-nowrap transition-colors border border-slate-200 hover:border-blue-200 cursor-pointer disabled:opacity-50 shrink-0"
              >
                <TopicIcon type={q.iconType} className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                <span>{q.title}</span>
              </button>
            ))}
          </div>

          <p className="my-2.5 text-xs text-slate-700 leading-relaxed">
            Do not share personal identifiers or documents. If AI selection is enabled, your domain question is sent to Google Gemini. Answers clearly label verified official notices vs directory records &amp; estimates. For cutoff exploration visit{' '}
            <Link href="/kcet-2026-predictor" className="font-semibold text-blue-700 underline hover:text-blue-900">
              KCET 2026 Predictor
            </Link>
            , and for fee or EMI calculations visit{' '}
            <Link href="/cost-calculator" className="font-semibold text-blue-700 underline hover:text-blue-900">
              Cost Calculator
            </Link>
            .
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex items-end gap-2 sm:gap-3 bg-slate-50 border border-slate-300 focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-100 rounded-2xl p-2 transition-all"
          >
            <textarea
              maxLength={2000}
              aria-label="Education question"
              ref={textareaRef}
              rows={1}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Say hi or ask about colleges, exams, scholarships, state guides, careers, or KCET references..."
              className="flex-1 bg-transparent border-0 resize-none px-2 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-0 max-h-40 leading-relaxed"
              disabled={isLoading}
            />

            <button
              type="submit"
              disabled={!inputText.trim() || isLoading}
              className="px-4 py-2 bg-[#1E2A78] hover:bg-blue-900 disabled:opacity-40 disabled:hover:bg-[#1E2A78] text-white font-semibold text-xs rounded-xl transition-all flex items-center gap-1.5 shrink-0 shadow-xs cursor-pointer disabled:cursor-not-allowed"
            >
              <span>Send</span>
              <ArrowRightIcon className="w-3.5 h-3.5" />
            </button>
          </form>

          <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400 px-1">
            <span>
              Press <kbd className="font-mono bg-slate-100 px-1 py-0.5 rounded text-[10px]">Enter</kbd> to send,{' '}
              <kbd className="font-mono bg-slate-100 px-1 py-0.5 rounded text-[10px]">Shift + Enter</kbd> for newline
            </span>
            <span className="hidden sm:inline">Grounded in verified state/calendar/scholarship data &amp; labeled directory/estimate records • Always verify official notices</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function AiCounsellorPage() {
  return (
    <Suspense
      fallback={
        <div className="w-full h-screen flex items-center justify-center bg-slate-50 text-slate-500 text-sm">
          Loading AI Counsellor...
        </div>
      }
    >
      <AiCounsellorChat />
    </Suspense>
  );
}
