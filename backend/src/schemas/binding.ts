import { z } from 'zod';

export const BindingCreateSchema = z.object({
  routing_key: z.string().max(255).default(''),
  arguments: z.record(z.string(), z.unknown()).default({}),
});
