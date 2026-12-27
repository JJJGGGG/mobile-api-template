import { z } from 'zod';

// An installed app rejects a value it doesn't know, so adding one is a breaking change.
const healthStatusSchema = z.enum(['ok', 'error']);

// GET /health/live: the process is up. It never checks the database.
export const healthLiveResponseSchema = z.object({
  status: healthStatusSchema,
  version: z.string().min(1),
});

export type HealthLiveResponse = z.infer<typeof healthLiveResponseSchema>;

// GET /health/ready, sent with HTTP 200 when ok and 503 when not. Both use this shape, not the
// error one. Response schemas are not strict: unknown keys are stripped, so installed app versions
// keep working when the API adds a field (.claude/rules/contracts.md).
export const healthReadyResponseSchema = healthLiveResponseSchema.extend({
  checks: z.object({
    database: healthStatusSchema,
  }),
});

export type HealthReadyResponse = z.infer<typeof healthReadyResponseSchema>;
