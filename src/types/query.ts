import { z } from 'zod';

export const parsedQuerySchema = z.object({
  budget_min: z.number().nonnegative().nullable(),
  budget_max: z.number().nonnegative().nullable(),
  category: z.string().trim().min(1).nullable(),
  brand: z.string().trim().min(1).nullable(),
  keywords: z.array(z.string().trim().min(1)).max(20)
});

export type ParsedQuery = z.infer<typeof parsedQuerySchema>;
