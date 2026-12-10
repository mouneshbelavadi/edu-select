import type {
  FieldProvenance,
  ProvenanceConfidence,
  ProvenanceFieldKey,
  ProvenanceInput,
  ProvenanceStatus,
  TrustTier,
} from '@/types/provenance';

const PLACEHOLDER_FEE_TEXT_RE = /^(?:n\/?a|na|-+|none|not available|verify\b.*)$/i;
const POSITIVE_RUPEE_DISPLAY_RE = /₹\s*[1-9]/;

export function normalizeSafeUrl(raw: unknown, requireHttps = false): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    const allowedProtocol = requireHttps
      ? parsed.protocol === 'https:'
      : parsed.protocol === 'https:' || parsed.protocol === 'http:';
    if (!allowedProtocol || parsed.username || parsed.password) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function formatVerificationDate(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  // Convert ISO timestamps (e.g. 2026-12-02T15:50:53+00:00) into clean YYYY-MM-DD dates.
  const isoMatch = trimmed.match(/^(\d{4}-\d{2}-\d{2})T/);
  if (isoMatch) return isoMatch[1];
  return trimmed;
}

function isSecondarySourceHostOrName(raw: string | null | undefined): boolean {
  if (!raw) return false;
  const lower = raw.toLowerCase();
  return (
    lower.includes('wikipedia') ||
    lower.includes('openalex') ||
    lower.includes('wikidata')
  );
}

function extractHostnameLabel(url: string | null): string | null {
  if (!url) return null;
  try {
    return new URL(url).hostname.replace(/^www\./i, '');
  } catch {
    return null;
  }
}

function normalizeStatus(raw: unknown, needsReview?: boolean | null): ProvenanceStatus {
  if (raw === 'verified') return needsReview ? 'unverified' : 'verified';
  if (raw === 'estimated') return 'estimated';
  if (raw === 'stale') return 'stale';
  if (raw === 'pending_verification' || raw === 'unverified' || raw === 'needs-verification') {
    return raw === 'pending_verification' ? 'pending_verification' : 'unverified';
  }
  return 'unverified';
}

function normalizeConfidence(
  raw: unknown,
  sourceUrl: string | null,
  sourceName: string | null
): ProvenanceConfidence {
  if (isSecondarySourceHostOrName(sourceUrl) || isSecondarySourceHostOrName(sourceName)) {
    return raw === 'legacy' ? 'legacy' : 'secondary';
  }
  if (
    raw === 'official' ||
    raw === 'secondary' ||
    raw === 'unverified' ||
    raw === 'legacy' ||
    raw === 'unknown'
  ) {
    return raw;
  }
  return 'unknown';
}

export interface NormalizedProvenance {
  sourceName: string | null;
  source_url: string | null;
  data_year: number | string | null;
  last_verified_at: string | null;
  status: ProvenanceStatus;
  confidence: ProvenanceConfidence;
  note: string | null;
  needsReview: boolean;
}

export function normalizeProvenance(
  data?: ProvenanceInput | null,
  field?: ProvenanceFieldKey
): NormalizedProvenance {
  if (!data) {
    return {
      sourceName: null,
      source_url: null,
      data_year: null,
      last_verified_at: null,
      status: 'unverified',
      confidence: 'unknown',
      note: null,
      needsReview: false,
    };
  }

  const fieldData: FieldProvenance | undefined =
    field && data.fieldEvidence ? data.fieldEvidence[field] : undefined;

  if (field && fieldData) {
    const fieldUrl = normalizeSafeUrl(fieldData.source_url);
    const fieldSourceName =
      (typeof fieldData.sourceName === 'string' && fieldData.sourceName.trim()) ||
      extractHostnameLabel(fieldUrl);
    const fieldConfidence = normalizeConfidence(
      fieldData.confidence,
      fieldUrl,
      fieldSourceName
    );
    const fieldStatus = normalizeStatus(fieldData.status, false);
    return {
      sourceName: fieldSourceName,
      source_url: fieldUrl,
      data_year: fieldData.data_year ?? null,
      last_verified_at: formatVerificationDate(fieldData.last_verified_at),
      status: fieldStatus,
      confidence: fieldConfidence,
      note: fieldData.note ?? null,
      needsReview: false,
    };
  }

  const candidateUrls: Array<unknown> = [
    data.source_url,
    data.seatSourceUrl,
    data.sourceUrl,
    ...(Array.isArray(data.sourceUrls) ? data.sourceUrls : []),
    data.officialWebsite,
    (data as { officialUrl?: unknown }).officialUrl,
    data.website,
  ];
  let resolvedUrl: string | null = null;
  for (const cand of candidateUrls) {
    const safe = normalizeSafeUrl(cand);
    if (safe) {
      resolvedUrl = safe;
      break;
    }
  }

  const rawSourceName =
    (typeof data.sourceName === 'string' && data.sourceName.trim()) ||
    (typeof data.dataSource === 'string' && data.dataSource.trim()) ||
    (typeof data.source === 'string' && data.source.trim()) ||
    extractHostnameLabel(resolvedUrl);

  const needsReview = Boolean(data.needsReview);
  const rawStatus = data.status ?? data.verificationStatus;
  const status = normalizeStatus(rawStatus, needsReview);
  const confidence = normalizeConfidence(data.confidence, resolvedUrl, rawSourceName);
  const dataYear = data.data_year ?? data.seatAcademicYear ?? null;
  const lastVerifiedAt = formatVerificationDate(data.last_verified_at ?? data.lastVerified);

  return {
    sourceName: rawSourceName || null,
    source_url: resolvedUrl,
    data_year: dataYear,
    last_verified_at: lastVerifiedAt,
    status,
    confidence,
    note: null,
    needsReview,
  };
}

export function isOfficialVerified(
  data?: ProvenanceInput | null,
  field?: ProvenanceFieldKey
): boolean {
  const norm = normalizeProvenance(data, field);
  if (norm.needsReview) return false;
  if (norm.status !== 'verified' || norm.confidence !== 'official') return false;
  const hasHttpsSource = normalizeSafeUrl(norm.source_url, true) !== null;
  if (!hasHttpsSource) return false;
  if (isSecondarySourceHostOrName(norm.source_url) || isSecondarySourceHostOrName(norm.sourceName)) {
    return false;
  }
  return Boolean(norm.data_year && norm.last_verified_at);
}

export interface TrustTierInfo {
  tier: TrustTier;
  label: string;
  description: string;
  tone: 'emerald' | 'sky' | 'amber' | 'slate';
  sourceUrl: string | null;
  sourceName: string | null;
  dataYear: number | string | null;
  lastVerifiedAt: string | null;
  note: string | null;
}

export function getTrustTier(
  data?: ProvenanceInput | null,
  field?: ProvenanceFieldKey
): TrustTierInfo {
  const norm = normalizeProvenance(data, field);
  const common = {
    sourceUrl: norm.source_url,
    sourceName: norm.sourceName,
    dataYear: norm.data_year,
    lastVerifiedAt: norm.last_verified_at,
    note: norm.note,
  };

  if (isOfficialVerified(data, field)) {
    return {
      ...common,
      tier: 'official_verified',
      label: 'Official source checked',
      description: 'Checked against the linked official source for the stated year',
      tone: 'emerald',
    };
  }

  if (norm.status === 'estimated') {
    return {
      ...common,
      tier: 'estimated',
      label: 'Estimated / planning figure',
      description: 'Planning estimate — confirm current official details before deciding',
      tone: 'amber',
    };
  }

  if (norm.status === 'stale') {
    return {
      ...common,
      tier: 'stale',
      label: 'Earlier cycle (needs re-check)',
      description: 'From an earlier academic cycle — confirm latest official notice',
      tone: 'amber',
    };
  }

  if (norm.status === 'verified' && norm.confidence === 'secondary') {
    return {
      ...common,
      tier: 'secondary',
      label: 'Secondary source',
      description: 'Sourced from a secondary directory — verify on the official portal',
      tone: 'sky',
    };
  }

  return {
    ...common,
    tier: 'unverified',
    label: 'Unverified',
    description: 'Not yet verified, check the official site',
    tone: 'amber',
  };
}

export function isKnownPositiveNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

export interface FeeDisplayResult {
  text: string;
  isAvailable: boolean;
  isEstimate: boolean;
}

export function formatFeeDisplay(
  fees: number | null | undefined,
  options?: {
    feesDisplay?: string | null;
    feesIsEstimate?: boolean | null;
    zeroIsWaived?: boolean;
    notAvailableLabel?: string;
    compact?: boolean;
  }
): FeeDisplayResult {
  const notAvailableLabel = options?.notAvailableLabel ?? 'Fees not available';
  const rawDisplay = typeof options?.feesDisplay === 'string' ? options.feesDisplay.trim() : '';

  if (fees === 0 && options?.zeroIsWaived) {
    return {
      text: rawDisplay || '₹0 (Tuition waived)',
      isAvailable: true,
      isEstimate: options?.feesIsEstimate === true,
    };
  }

  if (isKnownPositiveNumber(fees)) {
    const isEstimate = options?.feesIsEstimate !== false;
    if (options?.compact) {
      const compactText =
        fees >= 100000
          ? `${isEstimate ? '≈ ' : ''}₹${(fees / 100000).toFixed(2)} L/yr`
          : `${isEstimate ? '≈ ' : ''}₹${fees.toLocaleString('en-IN')}/yr`;
      return {
        text: compactText,
        isAvailable: true,
        isEstimate,
      };
    }

    const formattedNumber = new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(fees);

    const hasUsableDisplay = rawDisplay && !PLACEHOLDER_FEE_TEXT_RE.test(rawDisplay);
    return {
      text: hasUsableDisplay ? rawDisplay : formattedNumber,
      isAvailable: true,
      isEstimate,
    };
  }

  if (
    rawDisplay &&
    !PLACEHOLDER_FEE_TEXT_RE.test(rawDisplay) &&
    POSITIVE_RUPEE_DISPLAY_RE.test(rawDisplay)
  ) {
    return {
      text: options?.compact ? rawDisplay.split(';')[0].trim() : rawDisplay,
      isAvailable: true,
      isEstimate: options?.feesIsEstimate !== false,
    };
  }

  return {
    text: notAvailableLabel,
    isAvailable: false,
    isEstimate: false,
  };
}

export function formatCountDisplay(
  count: number | null | undefined,
  singular: string,
  plural?: string,
  options?: {
    status?: ProvenanceStatus | string | null;
    zeroLabel?: string;
    unknownLabel?: string;
    pendingLabel?: string;
  }
): string {
  const unitPlural = plural ?? `${singular}s`;
  if (count === null || count === undefined || !Number.isFinite(count) || count < 0) {
    if (
      options?.pendingLabel &&
      (options.status === 'pending_verification' || options.status === 'unverified')
    ) {
      return options.pendingLabel;
    }
    return options?.unknownLabel ?? 'Not available';
  }
  if (count === 0) {
    return options?.zeroLabel ?? `0 ${unitPlural}`;
  }
  return `${count.toLocaleString('en-IN')} ${count === 1 ? singular : unitPlural}`;
}

export function formatRatingDisplay(
  rating: number | null | undefined,
  options?: {
    ratingDisplay?: string | null;
  }
): string {
  const rawDisplay = typeof options?.ratingDisplay === 'string' ? options.ratingDisplay.trim() : '';
  if (isKnownPositiveNumber(rating)) {
    if (rawDisplay && !/^n\/?a$/i.test(rawDisplay)) {
      return rawDisplay;
    }
    return `${rating.toFixed(1)} / 5`;
  }
  if (
    rawDisplay &&
    !/^n\/?a$/i.test(rawDisplay) &&
    !/^0(?:\.0+)?(?:\s*\/\s*5)?$/.test(rawDisplay)
  ) {
    return rawDisplay;
  }
  return 'Not rated';
}

export function formatLpaDisplay(
  lpa: number | null | undefined,
  options?: { unknownLabel?: string }
): string {
  if (!isKnownPositiveNumber(lpa)) {
    return options?.unknownLabel ?? 'Not available';
  }
  return `₹${lpa} LPA`;
}

/**
 * Sorts nullable positive numeric metrics (like tuition fees) so missing, null, or
 * non-positive unknown values ALWAYS sink to the bottom regardless of asc/desc.
 */
export function compareNullablePositiveNumber(
  a: number | null | undefined,
  b: number | null | undefined,
  order: 'asc' | 'desc' = 'asc'
): number {
  const validA = isKnownPositiveNumber(a);
  const validB = isKnownPositiveNumber(b);
  if (!validA && !validB) return 0;
  if (!validA) return 1;
  if (!validB) return -1;
  return order === 'asc' ? a - b : b - a;
}

/**
 * Derives field-level provenance metadata from an institution/college record.
 */
export function buildInstitutionProvenance(
  record?: (ProvenanceInput & {
    type?: string | null;
    managementType?: string | null;
    totalApprovedSeats?: number | null;
    rating?: number | null;
    nirfRank2025?: number | null;
  }) | null
): ProvenanceInput {
  if (!record) return {};
  const base = normalizeProvenance(record);

  const feeAvailable = isKnownPositiveNumber(record.fees);
  const feesField: FieldProvenance = !feeAvailable
    ? {
        status: 'unverified',
        confidence: 'unknown',
        note: 'Annual tuition not available in stored record',
      }
    : record.feesIsEstimate !== false
    ? {
        sourceName: base.sourceName,
        source_url: base.source_url,
        data_year: base.data_year,
        last_verified_at: base.last_verified_at,
        status: 'estimated',
        confidence: base.confidence === 'official' ? 'secondary' : base.confidence,
        note: 'Estimated annual tuition',
      }
    : {
        sourceName: base.sourceName,
        source_url: base.source_url,
        data_year: base.data_year,
        last_verified_at: base.last_verified_at,
        status: base.status,
        confidence: base.confidence,
      };

  const seatSourceUrl = normalizeSafeUrl(record.seatSourceUrl ?? record.source_url);
  const seatsKnown = isKnownPositiveNumber(record.totalApprovedSeats);
  const seatYear = record.seatAcademicYear ?? base.data_year ?? null;
  const seatsField: FieldProvenance | undefined =
    record.totalApprovedSeats !== undefined || record.seatCountVerified !== undefined
      ? record.seatCountVerified && seatSourceUrl && seatsKnown
        ? {
            sourceName: base.sourceName ?? extractHostnameLabel(seatSourceUrl),
            source_url: seatSourceUrl,
            data_year: seatYear,
            last_verified_at: base.last_verified_at,
            status: seatYear === '2025-26' ? 'stale' : 'verified',
            confidence: 'official',
            note: seatYear ? `Cycle ${seatYear}` : null,
          }
        : {
            sourceName: base.sourceName,
            source_url: seatSourceUrl,
            data_year: seatYear,
            last_verified_at: base.last_verified_at,
            status: 'unverified',
            confidence: seatSourceUrl ? base.confidence : 'unknown',
            note: seatsKnown ? 'Intake figure pending official verification' : 'Intake not recorded',
          }
      : undefined;

  const ownershipVal = record.type || record.managementType;
  const ownershipField: FieldProvenance = ownershipVal
    ? {
        sourceName: base.sourceName,
        source_url: base.source_url,
        data_year: base.data_year,
        last_verified_at: base.last_verified_at,
        status: base.status,
        confidence: base.confidence,
      }
    : {
        status: 'unverified',
        confidence: 'unknown',
        note: 'Ownership type not recorded',
      };

  const fieldEvidence: Partial<Record<ProvenanceFieldKey, FieldProvenance>> = {
    ...(record.fieldEvidence || {}),
    fees: record.fieldEvidence?.fees ?? feesField,
    ownership: record.fieldEvidence?.ownership ?? ownershipField,
    ...(seatsField ? { seats: record.fieldEvidence?.seats ?? seatsField } : {}),
  };

  return {
    ...record,
    sourceName: base.sourceName,
    source_url: base.source_url,
    data_year: typeof base.data_year === 'number' ? base.data_year : record.data_year ?? null,
    last_verified_at: base.last_verified_at,
    status: base.status,
    confidence: base.confidence,
    fieldEvidence,
  };
}
