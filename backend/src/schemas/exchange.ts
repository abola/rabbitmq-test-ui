import { z } from 'zod';

export const ExchangeCreateSchema = z.object({
  type: z.enum(['direct', 'fanout', 'topic', 'headers']),
  durable: z.boolean().default(true),
  auto_delete: z.boolean().default(false),
  internal: z.boolean().default(false),
  arguments: z.record(z.string(), z.unknown()).default({}),
});

export const ExchangeNameSchema = z.string().min(1).max(255).regex(/^[a-zA-Z0-9._-]+$/);
