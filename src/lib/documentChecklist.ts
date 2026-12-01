import type { DocumentEntry } from '@/types/stateProfile';
export function matchDocuments(documents: DocumentEntry[], filters: { category: string; exam: string; course: string }) {
  return documents.filter(document => document.status === 'verified' && document.confidence === 'official' &&
    ([['categories', filters.category], ['exams', filters.exam], ['courses', filters.course]] as const).every(([key, value]) => document[key]?.some(item => item === 'all' || item.toLowerCase() === value.toLowerCase())));
}
