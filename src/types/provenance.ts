/** Required for new data; Partial<Provenance> keeps earlier datasets compatible. */
export type ProvenanceStatus =
  | 'verified'
  | 'pending_verification'
  | 'unverified'
  | 'estimated'
  | 'stale';

export type ProvenanceConfidence =
  | 'official'
  | 'secondary'
  | 'unverified'
  | 'legacy'
  | 'unknown';

export type ProvenanceFieldKey =
  | 'fees'
  | 'seats'
  | 'cutoffs'
  | 'ownership'
  | 'courses'
  | 'placements'
  | 'rating'
  | 'eligibility'
  | 'deadline'
  | string;

export interface FieldProvenance {
  sourceName?: string | null;
  source_url?: string | null;
  data_year?: number | string | null;
  last_verified_at?: string | null;
  status?: ProvenanceStatus;
  confidence?: ProvenanceConfidence;
  note?: string | null;
}

export type TrustTier =
  | 'official_verified'
  | 'secondary'
  | 'estimated'
  | 'stale'
  | 'unverified';

export interface Provenance {
  sourceName?: string | null;
  source_url: string | null;
  data_year: number | null;
  last_verified_at: string | null;
  confidence: ProvenanceConfidence;
  status: ProvenanceStatus;
  fieldEvidence?: Partial<Record<ProvenanceFieldKey, FieldProvenance>>;
}

/** Flexible provenance input supporting both canonical Provenance and institution/cutoff records. */
export interface ProvenanceInput extends Partial<Provenance> {
  source?: string | null;
  dataSource?: string | null;
  sourceUrl?: string | null;
  sourceUrls?: string[] | null;
  seatSourceUrl?: string | null;
  seatAcademicYear?: string | null;
  seatCountVerified?: boolean | null;
  lastVerified?: string | null;
  verificationStatus?: string | null;
  officialWebsite?: string | null;
  website?: string | null;
  fees?: number | null;
  feesIsEstimate?: boolean | null;
  needsReview?: boolean | null;
  data_year?: number | null;
}
