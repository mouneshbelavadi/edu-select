import { z } from 'zod';

export const SECTION_TITLES = {
  boards: 'Boards', grading: 'Grading and equivalence', entrance_exams: 'Entrance exams',
  counselling: 'Counselling authority', rounds: 'Counselling rounds', reservation: 'Reservation categories',
  domicile: 'Domicile and local-area rules', fee_regulation: 'Fee regulation', documents: 'Documents and issuing offices',
  universities: 'Affiliating universities', scholarships: 'Scholarship portal and schemes', psc: 'PSC and government exams',
  technical_routes: 'Polytechnic, ITI and lateral entry', medical: 'Medical counselling', helplines: 'Official helplines',
  grievances: 'Grievance links', scam_warning: 'Scam warnings', calendar: 'Admissions calendar',
} as const;
export type SectionKey = keyof typeof SECTION_TITLES;

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value => {
  const date = new Date(value);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}, 'Use a real ISO calendar date');
export const officialUrl = z.string().url().refine(value => {
  const url = new URL(value);
  return ['https:', 'http:'].includes(url.protocol) && (/((^|\.)(gov\.in|nic\.in))$/.test(url.hostname) || ['nta.ac.in', 'www.nta.ac.in'].includes(url.hostname)) && !url.username && !url.password;
}, 'Use a public government source');
export const provenanceShape = {
  source_url: officialUrl.nullable(), data_year: z.number().int().min(1900).max(2100).nullable(),
  last_verified_at: isoDate.nullable(), confidence: z.enum(['official', 'secondary', 'unverified']),
  status: z.enum(['verified', 'pending_verification']),
};
type Evidence = { status: string; confidence: string; source_url: string | null; last_verified_at: string | null; data_year: number | null };
export function verifiedEvidence(data: Evidence) {
  return data.status !== 'verified' || (data.confidence === 'official' && data.source_url !== null && data.last_verified_at !== null && data.data_year !== null);
}
export const sectionSchema = z.object({
  ...provenanceShape, value: z.string().min(1).nullable(), official_site: officialUrl.nullable(),
}).strict().refine(verifiedEvidence, 'Verified sections need official provenance').refine(data => data.status === 'verified' ? data.value !== null : data.value === null, 'Pending values must be null');

export const examSchema = z.object({
  ...provenanceShape, id: z.string().min(1), name: z.string().min(1), conducting_body: z.string().nullable(), official_site: officialUrl.nullable(),
}).strict().refine(verifiedEvidence);
export const documentSchema = z.object({
  ...provenanceShape, id: z.string().min(1), name: z.string().min(1), issuing_office: z.string().nullable(),
  categories: z.array(z.string()).nullable(), exams: z.array(z.string()).nullable(), courses: z.array(z.string()).nullable(),
  get_early: z.boolean().nullable(), requirement: z.string().nullable(),
}).strict().refine(verifiedEvidence).refine(data => data.status !== 'verified' || Boolean(data.issuing_office && data.requirement && data.categories && data.exams && data.courses), 'Verified checklist items require verified applicability');
export const calendarSchema = z.object({
  ...provenanceShape, id: z.string().regex(/^[a-z0-9-]+$/), title: z.string().min(1), state: z.string(), stream: z.string(), exam: z.string(),
  date: isoDate.nullable(), end_date: isoDate.nullable(),
}).strict().refine(verifiedEvidence).refine(data => data.status === 'verified' ? data.date !== null : data.date === null && data.end_date === null, 'Pending calendar dates must be null')
  .refine(data => !data.end_date || Boolean(data.date && data.end_date >= data.date), 'End date must follow start');

const sectionsShape = Object.fromEntries(Object.keys(SECTION_TITLES).map(key => [key, sectionSchema])) as Record<SectionKey, typeof sectionSchema>;
export const stateProfileSchema = z.object({
  ...provenanceShape, slug: z.string().regex(/^[a-z-]+$/), name: z.string().min(1), kind: z.enum(['state', 'union_territory']),
  sections: z.object(sectionsShape).strict(), entrance_exams: z.array(examSchema), documents: z.array(documentSchema), calendar: z.array(calendarSchema),
}).strict().refine(verifiedEvidence);
export type StateProfile = z.infer<typeof stateProfileSchema>;
export type CalendarEntry = z.infer<typeof calendarSchema>;
export type DocumentEntry = z.infer<typeof documentSchema>;
export function completeness(profile: StateProfile) {
  return Object.values(profile.sections).filter(section => section.status === 'verified').length;
}
