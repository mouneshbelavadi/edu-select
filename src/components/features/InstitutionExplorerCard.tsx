'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { useCompareStore } from '@/lib/store/useCompareStore';
import { findStateSlug } from '@/lib/constants';
import {
  CATEGORY_DEFINITIONS,
  type BaseInstitutionRecord,
} from '@/types/institution';
import {
  buildInstitutionProvenance,
  formatFeeDisplay,
  getTrustTier,
  isKnownPositiveNumber,
} from '@/lib/provenance';
import {
  ArrowRightIcon,
  BuildingLibraryIcon,
  CheckIcon,
  HeartIcon,
  LinkIcon,
  MapPinIcon,
  ShieldCheckIcon,
  StarIcon,
  TrophyIcon,
} from '@/components/ui/Icons';

export interface InstitutionExplorerCardProps {
  item: BaseInstitutionRecord;
  isSaved: boolean;
  onToggleSave: (item: BaseInstitutionRecord) => Promise<void> | void;
}

function isSecondaryHost(url: string): boolean {
  const lower = url.toLowerCase();
  return (
    lower.includes('wikipedia.org') ||
    lower.includes('wikidata.org') ||
    lower.includes('openalex.org')
  );
}

function getSafeExternalLink(item: BaseInstitutionRecord): {
  url: string;
  isSecondary: boolean;
} | null {
  const officialCandidates = [
    item.officialWebsite,
    item.website,
    item.officialUrl,
    item.source_url,
    ...(Array.isArray(item.sourceUrls) ? item.sourceUrls : []),
    item.sourceUrl,
  ];

  let fallbackSecondary: string | null = null;

  for (const candidate of officialCandidates) {
    if (typeof candidate !== 'string') continue;
    const trimmed = candidate.trim();
    if (!/^https?:\/\//i.test(trimmed)) continue;
    if (!isSecondaryHost(trimmed)) {
      return { url: trimmed, isSecondary: false };
    }
    if (!fallbackSecondary) {
      fallbackSecondary = trimmed;
    }
  }

  return fallbackSecondary
    ? { url: fallbackSecondary, isSecondary: true }
    : null;
}

function getPrimaryLink(item: BaseInstitutionRecord): { href: string; label: string } {
  if (item.sourceCollection === 'engineering' || item.category === 'engineering') {
    return {
      href: `/colleges/${encodeURIComponent(item.slug || item.id)}`,
      label: 'View Profile',
    };
  }
  if (item.category === 'puc') {
    const params = new URLSearchParams({ search: item.name });
    if (item.state) params.set('state', item.state);
    return {
      href: `/puc-colleges?${params.toString()}`,
      label: 'Open PUC Directory',
    };
  }
  if (
    item.category === 'medical' ||
    item.category === 'architecture' ||
    item.category === 'agriculture-veterinary'
  ) {
    const params = new URLSearchParams();
    if (item.discipline) params.set('discipline', String(item.discipline));
    if (item.state) params.set('state', item.state);
    const qs = params.toString();
    return {
      href: qs ? `/medical-allied-health?${qs}` : '/medical-allied-health',
      label: 'View Seat Matrix',
    };
  }
  return {
    href: `/states/${findStateSlug(item.state)}`,
    label: 'State Guide',
  };
}

function getOwnershipBadge(item: BaseInstitutionRecord): {
  label: string;
  className: string;
} {
  const raw = String(item.type || item.managementType || item.management || '').trim();
  if (!raw) {
    return {
      label: 'Type not listed',
      className: 'bg-slate-50 text-slate-500 border-slate-200',
    };
  }

  const upper = raw.toUpperCase();
  if (upper.includes('DEEMED')) {
    return {
      label: 'Deemed',
      className: 'bg-amber-50 text-amber-800 border-amber-200',
    };
  }
  if (
    upper === 'GOVERNMENT' ||
    upper.startsWith('GOVT') ||
    upper === 'CENTRAL' ||
    upper === 'STATE'
  ) {
    return {
      label: 'Government',
      className: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    };
  }
  if (upper.includes('AIDED') && !upper.includes('UNAIDED')) {
    return {
      label: 'Aided',
      className: 'bg-sky-50 text-sky-800 border-sky-200',
    };
  }
  if (upper.includes('PRIVATE') || upper.includes('UNAIDED')) {
    return {
      label: 'Private',
      className: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    };
  }
  return {
    label: raw,
    className: 'bg-slate-100 text-slate-700 border-slate-200',
  };
}

function extractProgramsList(item: BaseInstitutionRecord): string[] {
  if (Array.isArray(item.streams) && item.streams.length > 0) {
    return item.streams.map(String);
  }
  if (Array.isArray(item.courses) && item.courses.length > 0) {
    return item.courses
      .map((c: Record<string, unknown>) => String(c.branchCode || c.name || ''))
      .filter(Boolean);
  }
  if (Array.isArray(item.coursesOffered) && item.coursesOffered.length > 0) {
    return Array.from(new Set(item.coursesOffered.map(String)));
  }
  if (typeof item.course === 'string' && item.course.trim()) {
    return [item.course.trim()];
  }
  return [];
}

function extractExamsList(item: BaseInstitutionRecord): string[] {
  const exams: string[] = [];
  if (typeof item.entranceExam === 'string' && item.entranceExam.trim()) {
    exams.push(item.entranceExam.trim());
  }
  if (Array.isArray(item.entranceExams)) {
    for (const ex of item.entranceExams) {
      if (ex && typeof ex.exam === 'string' && ex.exam.trim()) {
        const label = ex.exam.trim();
        if (!exams.includes(label)) exams.push(label);
      }
    }
  }
  return exams;
}

export const InstitutionExplorerCard: React.FC<InstitutionExplorerCardProps> = ({
  item,
  isSaved,
  onToggleSave,
}) => {
  const { selectedColleges, addCollege, removeCollege } = useCompareStore();
  const [isSaving, setIsSaving] = useState(false);

  const isCompared = selectedColleges.some((c) => c.id === item.id);
  const categoryMeta = CATEGORY_DEFINITIONS[item.category];
  const ownership = getOwnershipBadge(item);
  const programs = extractProgramsList(item);
  const exams = extractExamsList(item);
  const primaryLink = getPrimaryLink(item);
  const externalLink = getSafeExternalLink(item);
  const trust = getTrustTier(buildInstitutionProvenance(item));
  const feeDisplay = formatFeeDisplay(item.fees, {
    feesDisplay: item.feesDisplay,
    feesIsEstimate: item.feesIsEstimate,
    compact: true,
    notAvailableLabel: 'Fees not listed',
  });

  const locationParts = [
    item.city,
    item.district && item.district !== item.city ? item.district : null,
    item.state,
  ].filter(Boolean);

  const hasNirfRank =
    typeof item.nirfRank2025 === 'number' &&
    item.nirfRank2025 > 0 &&
    item.nirfRank2025 < 9999;
  const hasNirfBand =
    !hasNirfRank &&
    typeof item.nirfBand2025 === 'string' &&
    item.nirfBand2025.trim().length > 0;

  const handleCompareClick = () => {
    if (isCompared) {
      removeCollege(item.id);
      toast('Removed from comparison');
      return;
    }
    const added = addCollege({
      id: item.id,
      name: item.name,
      slug: item.slug,
      city: item.city,
      state: item.state,
    });
    if (added) {
      toast.success(`Added ${item.name} to comparison`);
    } else {
      toast.error('Maximum 4 institutions allowed for comparison');
    }
  };

  const handleSaveClick = async () => {
    if (isSaving) return;
    try {
      setIsSaving(true);
      await onToggleSave(item);
    } finally {
      setIsSaving(false);
    }
  };

  const trustPillClass =
    trust.tier === 'official_verified'
      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
      : trust.tier === 'secondary'
      ? 'bg-sky-50 text-sky-800 border-sky-200'
      : 'bg-amber-50 text-amber-900 border-amber-200';

  return (
    <article className="bg-white rounded-2xl border border-slate-200 hover:border-blue-300 hover:shadow-md p-5 flex flex-col justify-between gap-4 transition-[border-color,box-shadow] duration-150 min-w-0">
      <div className="flex flex-col gap-3 min-w-0">
        {/* Top Row: Category + Code + NIRF Rank / Not NIRF-ranked */}
        <div className="flex items-start justify-between gap-2 flex-wrap">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-ink border border-blue-200">
              {categoryMeta?.shortLabel || item.category}
            </span>
            {item.code && (
              <span
                className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[11px] font-mono truncate max-w-[180px]"
                title={item.code}
              >
                {item.code}
              </span>
            )}
          </div>

          {hasNirfRank ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-300 text-[11px] font-bold shrink-0 tabular-nums">
              <TrophyIcon className="w-3 h-3 text-amber-600 shrink-0" aria-hidden="true" />
              <span>NIRF #{item.nirfRank2025}</span>
            </span>
          ) : hasNirfBand ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-800 border border-blue-200 text-[11px] font-bold shrink-0">
              <span>NIRF Band {item.nirfBand2025}</span>
            </span>
          ) : (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 text-[11px] font-medium shrink-0">
              Not NIRF-ranked
            </span>
          )}
        </div>

        {/* Name & Location */}
        <div className="flex flex-col gap-1 min-w-0">
          <h2 className="text-base font-bold text-slate-900 leading-snug line-clamp-2">
            {item.name}
          </h2>
          {locationParts.length > 0 && (
            <p className="text-xs text-slate-600 flex items-start gap-1.5 min-w-0">
              <MapPinIcon className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span className="truncate">{locationParts.join(', ')}</span>
            </p>
          )}
        </div>

        {/* Sub-type / Type Detail */}
        {item.typeDetail && (
          <div
            className="text-[11px] font-medium text-slate-600 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200/80 flex items-center gap-1.5 min-w-0"
            title={String(item.typeDetail)}
          >
            <BuildingLibraryIcon className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
            <span className="truncate">{item.typeDetail}</span>
          </div>
        )}

        {/* Ownership / Provenance / Rating / Approval / Seats / Exam Badges */}
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded-md font-semibold border ${ownership.className}`}
          >
            {ownership.label}
          </span>

          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-medium border ${trustPillClass}`}
            title={trust.description}
          >
            {trust.label}
          </span>

          {isKnownPositiveNumber(item.rating) && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 font-bold tabular-nums">
              <StarIcon className="w-3 h-3 text-amber-500 shrink-0" aria-hidden="true" />
              <span>{item.rating.toFixed(1)}</span>
            </span>
          )}

          {typeof item.totalApprovedSeats === 'number' && item.totalApprovedSeats > 0 && (
            <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-800 border border-rose-200 font-medium tabular-nums">
              {item.totalApprovedSeats} seats{item.seatAcademicYear ? ` (${item.seatAcademicYear})` : ''}
            </span>
          )}

          {exams.slice(0, 2).map((examLabel) => (
            <span
              key={examLabel}
              className="px-2 py-0.5 rounded-md bg-purple-50 text-purple-800 border border-purple-200 font-medium max-w-full truncate"
            >
              {examLabel}
            </span>
          ))}

          {item.approval && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 font-medium max-w-full truncate">
              <ShieldCheckIcon className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span className="truncate">{item.approval}</span>
            </span>
          )}
        </div>

        {/* Streams / Courses / Branches */}
        {programs.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {programs.slice(0, 4).map((prog, idx) => (
              <span
                key={`${item.id}-prog-${idx}`}
                className="px-2 py-0.5 rounded bg-slate-50 border border-slate-200 text-slate-600 text-[11px] max-w-[160px] truncate"
              >
                {prog}
              </span>
            ))}
            {programs.length > 4 && (
              <span className="px-2 py-0.5 rounded bg-slate-50 text-slate-500 text-[11px] font-medium">
                +{programs.length - 4} more
              </span>
            )}
          </div>
        )}
      </div>

      {/* Bottom Section: Average Annual Fee + Compare/Save + Navigation */}
      <div className="flex flex-col gap-3 pt-3 border-t border-slate-100">
        {/* Avg Annual Fee */}
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-xs text-slate-500 font-medium shrink-0">Avg Annual Fee</span>
          <div className="flex items-center justify-end gap-1.5 min-w-0 text-right">
            <span
              className={`tabular-nums truncate ${
                feeDisplay.isAvailable
                  ? 'text-sm font-bold text-slate-900'
                  : 'text-xs font-medium text-slate-500'
              }`}
              title={feeDisplay.text}
            >
              {feeDisplay.text}
            </span>
            {feeDisplay.isAvailable && feeDisplay.isEstimate && (
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 shrink-0">
                Est.
              </span>
            )}
          </div>
        </div>

        {/* Compare & Save Buttons */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleCompareClick}
            aria-pressed={isCompared}
            className={`h-9 px-3 rounded-xl text-xs font-semibold border transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] ${
              isCompared
                ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50 hover:border-slate-400'
            }`}
          >
            {isCompared && <CheckIcon className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />}
            <span>{isCompared ? 'Compared' : '+ Compare'}</span>
          </button>

          <button
            type="button"
            onClick={handleSaveClick}
            disabled={isSaving}
            aria-pressed={isSaved}
            className={`h-9 px-3 rounded-xl text-xs font-semibold border transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] ${
              isSaved
                ? 'bg-rose-50 text-rose-700 border-rose-300 hover:bg-rose-100'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50 hover:border-slate-400'
            }`}
          >
            <HeartIcon
              className={`w-3.5 h-3.5 shrink-0 ${
                isSaved ? 'text-rose-600 fill-rose-600' : 'text-slate-500'
              }`}
              aria-hidden="true"
            />
            <span>{isSaving ? 'Saving…' : isSaved ? 'Saved' : 'Save'}</span>
          </button>
        </div>

        {/* Primary Profile Link & Official Source */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <Link
            href={primaryLink.href}
            className="flex-1 min-w-[120px] h-9 px-3 rounded-xl bg-ink hover:bg-ink-900 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
          >
            <span>{primaryLink.label}</span>
            <ArrowRightIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </Link>

          {externalLink && (
            <a
              href={externalLink.url}
              target="_blank"
              rel="noopener noreferrer"
              className="h-9 px-3 rounded-xl border border-blue-200 bg-blue-50 text-[#1D4ED8] hover:bg-blue-100 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
            >
              <LinkIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{externalLink.isSecondary ? 'Source' : 'Official Source'}</span>
            </a>
          )}
        </div>
      </div>
    </article>
  );
};
