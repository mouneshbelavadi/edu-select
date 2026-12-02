import { z } from 'zod';

const optionalNonNegativeNumber = (msg: string) =>
  z.preprocess(
    (value) => (value === '' || value === null || value === undefined ? undefined : value),
    z.coerce.number().finite().min(0, msg).optional()
  );

const optionalBoundedRating = z.preprocess(
  (value) => (value === '' || value === null || value === undefined ? undefined : value),
  z.coerce.number().finite().min(0).max(5, 'minRating must be between 0 and 5').optional()
);

export const collegeQuerySchema = z.object({
  search: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  type: z.enum(['GOVERNMENT', 'PRIVATE', 'DEEMED']).optional(),
  category: z.string().optional(),
  exam: z.string().optional(),
  branch: z.string().optional(),
  minFees: optionalNonNegativeNumber('minFees must be non-negative'),
  maxFees: optionalNonNegativeNumber('maxFees must be non-negative'),
  minRating: optionalBoundedRating,
  sortBy: z.enum(['nirf', 'rating', 'fees', 'name']).default('nirf'),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
  page: z.coerce.number().int().min(1, 'page must be at least 1').default(1),
  limit: z.coerce.number().int().min(1).max(500, 'limit cannot exceed 500').default(12),
});

export type CollegeQueryInput = z.infer<typeof collegeQuerySchema>;
