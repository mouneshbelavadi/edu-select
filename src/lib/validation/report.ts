import { z } from 'zod';

export const reportSchema = z.object({
  entityType: z.enum(['institution', 'cutoff', 'state', 'scholarship', 'calendar', 'privacy']),
  entityId: z.string().trim().min(1).max(200),
  field: z.string().trim().min(1).max(100),
  suggestedValue: z.string().trim().min(3).max(2000),
  contact: z.union([z.string().trim().email().max(254), z.literal('')]).optional(),
  consent: z.literal(true),
}).strict();
