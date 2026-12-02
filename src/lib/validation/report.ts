import { z } from 'zod';

export const optionalEvidenceUrlSchema = z.union([
  z
    .string()
    .trim()
    .url('Enter a valid URL starting with https:// or http://')
    .max(500)
    .refine((value) => /^https?:\/\//i.test(value), {
      message: 'Supporting URL must start with https:// or http://',
    }),
  z.literal(''),
]);

export const reportSchema = z.object({
  entityType: z.enum(['institution', 'cutoff', 'state', 'scholarship', 'calendar', 'privacy']),
  entityId: z.string().trim().min(1).max(200),
  field: z.string().trim().min(1).max(100),
  suggestedValue: z.string().trim().min(3).max(2000),
  evidenceUrl: optionalEvidenceUrlSchema.optional(),
  contact: z.union([z.string().trim().email().max(254), z.literal('')]).optional(),
  consent: z.literal(true),
}).strict();

export function combineReportSuggestion(suggestedValue: string, evidenceUrl?: string): string {
  const cleanVal = suggestedValue.trim();
  const cleanUrl = typeof evidenceUrl === 'string' ? evidenceUrl.trim() : '';
  if (!cleanUrl) return cleanVal;
  const suffix = `\n\nOfficial evidence: ${cleanUrl}`;
  if (cleanVal.length + suffix.length <= 2000) {
    return `${cleanVal}${suffix}`;
  }
  const allowedBase = Math.max(3, 2000 - suffix.length);
  return `${cleanVal.slice(0, allowedBase).trimEnd()}${suffix}`;
}
