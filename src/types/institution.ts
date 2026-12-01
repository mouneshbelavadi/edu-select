export const INSTITUTION_CATEGORIES = [
  'engineering',
  'medical',
  'puc',
  'bba',
  'mba',
  'architecture',
  'agriculture-veterinary',
  'arts-science-commerce',
  'polytechnic',
  'law',
] as const;

export type InstitutionCategory = (typeof INSTITUTION_CATEGORIES)[number];

export interface InstitutionCategoryMeta {
  id: InstitutionCategory;
  label: string;
  shortLabel: string;
  description: string;
  idPrefix: string;
}

export const CATEGORY_DEFINITIONS: Record<InstitutionCategory, InstitutionCategoryMeta> = {
  engineering: {
    id: 'engineering',
    label: 'Engineering & Technology',
    shortLabel: 'Engineering',
    description: 'B.E. / B.Tech institutes across Indian states with NIRF ranks, branches, and cutoffs.',
    idPrefix: 'eng',
  },
  medical: {
    id: 'medical',
    label: 'Medical & Allied Health',
    shortLabel: 'Medical',
    description: 'MBBS, BDS, Pharmacy, Nursing, Physiotherapy, AYUSH, Allied Health, and BNYS institutes.',
    idPrefix: 'med',
  },
  puc: {
    id: 'puc',
    label: 'Pre-University (PU / 11th-12th)',
    shortLabel: 'PU Colleges',
    description: 'Class 11-12 Junior / Pre-University colleges across Science, Commerce, and Arts.',
    idPrefix: 'puc',
  },
  bba: {
    id: 'bba',
    label: 'BBA & Undergraduate Management',
    shortLabel: 'BBA',
    description: 'State-wise Bachelor of Business Administration and management colleges.',
    idPrefix: 'bba',
  },
  mba: {
    id: 'mba',
    label: 'MBA & PG Management',
    shortLabel: 'MBA',
    description: 'State-wise MBA / PGDM business schools and management institutions.',
    idPrefix: 'mba',
  },
  architecture: {
    id: 'architecture',
    label: 'Architecture & Planning',
    shortLabel: 'Architecture',
    description: 'B.Arch and Architecture institutions approved for NATA / entrance admissions.',
    idPrefix: 'arch',
  },
  'agriculture-veterinary': {
    id: 'agriculture-veterinary',
    label: 'Agriculture & Veterinary Sciences',
    shortLabel: 'Agri & Vet',
    description: 'B.Sc Agriculture, Horticulture, Forestry, Food Tech, and Veterinary (B.V.Sc) institutes.',
    idPrefix: 'agri',
  },
  'arts-science-commerce': {
    id: 'arts-science-commerce',
    label: 'Arts, Science & Commerce Degrees',
    shortLabel: 'Degree Colleges',
    description: 'General undergraduate B.Com, B.Sc, B.A., and BCA institutions.',
    idPrefix: 'deg',
  },
  polytechnic: {
    id: 'polytechnic',
    label: 'Polytechnic & Diploma Institutes',
    shortLabel: 'Polytechnic',
    description: 'State DTE polytechnic colleges offering 3-year engineering and technical diplomas.',
    idPrefix: 'poly',
  },
  law: {
    id: 'law',
    label: 'Law & Legal Studies',
    shortLabel: 'Law',
    description: '5-year integrated BA LLB / BBA LLB and 3-year LLB colleges.',
    idPrefix: 'law',
  },
};

import type { Provenance } from './provenance';

export interface BaseInstitutionRecord extends Partial<Provenance> {
  id: string;
  uid?: string;
  slug: string;
  name: string;
  category: InstitutionCategory;
  state: string;
  stateSlug: string;
  city: string;
  district?: string;
  managementType?: string;
  type?: string;
  code?: string;
  fees?: number;
  rating?: number | null;
  nirfRank2025?: number | null;
  entranceExams?: Array<{ exam: string; code: string }>;
  courses?: Array<Record<string, any>>;
  [key: string]: any;
}

export interface StateShardInfo {
  state: string;
  stateSlug: string;
  count: number;
  file: string;
  topInstitutes: Array<{ id: string; name: string; city: string; nirfRank2025?: number | null }>;
}

export interface CategoryRegistryEntry {
  category: InstitutionCategory;
  label: string;
  totalCount: number;
  statesCount: number;
  states: Record<string, StateShardInfo>;
}

export interface InstitutionRegistry {
  version: string;
  generatedAt: string;
  totalInstitutions: number;
  categories: Record<InstitutionCategory, CategoryRegistryEntry>;
}
