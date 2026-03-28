import { z } from 'zod';

export const QueueCreateSchema = z.object({
  durable: z.boolean().default(true),
  auto_delete: z.boolean().default(false),
  arguments: z.record(z.string(), z.unknown()).default({}),
});

export const QueueNameSchema = z.string().min(1).max(255).regex(/^[a-zA-Z0-9._-]+$/);
