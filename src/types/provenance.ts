/** Required for new data; Partial<Provenance> keeps legacy datasets compatible. */
export interface Provenance {
  source_url: string | null;
  data_year: number | null;
  last_verified_at: string | null;
  confidence: 'official' | 'secondary' | 'unverified';
  status: 'verified' | 'pending_verification';
}
