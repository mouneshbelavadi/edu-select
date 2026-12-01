import { z } from 'zod';
import { provenanceShape, officialUrl, verifiedEvidence } from './stateProfile';
const nullableList = z.array(z.string().min(1)).min(1).nullable();
const deadlineSchema = z.object({ ...provenanceShape, value: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable() }).strict().refine(verifiedEvidence)
  .refine(d => d.status === 'verified' ? Boolean(d.value && !Number.isNaN(Date.parse(d.value)) && new Date(d.value).toISOString().slice(0, 10) === d.value) : d.value === null);
export const scholarshipSchema = z.object({
  ...provenanceShape, id: z.string().regex(/^[a-z0-9-]+$/), name: z.string().min(1), summary: z.string().min(1),
  apply_url: officialUrl, states: z.array(z.string()).min(1), deadline: deadlineSchema,
  amount: z.object({ ...provenanceShape, value: z.number().nonnegative().nullable() }).strict().refine(verifiedEvidence).refine(d => d.status === 'verified' ? d.value !== null : d.value === null),
  eligibility: z.object({
    ...provenanceShape, categories: nullableList, genders: nullableList, courses: nullableList,
    income_max: z.number().nonnegative().nullable(), notes: z.string().nullable(),
  }).strict().refine(verifiedEvidence).refine(e => e.status === 'verified' || [e.categories, e.genders, e.courses, e.income_max, e.notes].every(v => v === null)),
}).strict().refine(verifiedEvidence);
export type Scholarship = z.infer<typeof scholarshipSchema>;
