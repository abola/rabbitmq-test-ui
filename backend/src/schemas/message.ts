import { z } from 'zod';

export const PublishMessageSchema = z.object({
  routing_key: z.string().max(255),
  payload: z.string().max(1048576), // 1MB
  payload_encoding: z.enum(['string', 'base64']).default('string'),
  properties: z.object({
    content_type: z.string().optional(),
    delivery_mode: z.number().min(1).max(2).optional(),
    headers: z.record(z.string(), z.unknown()).optional(),
  }).default({}),
});

export const GetMessagesSchema = z.object({
  count: z.number().min(1).max(1000).default(1),
  ackmode: z.enum(['ack_requeue_true', 'ack_requeue_false', 'reject_requeue_true', 'reject_requeue_false']).default('ack_requeue_true'),
  encoding: z.enum(['auto', 'base64']).default('auto'),
});
