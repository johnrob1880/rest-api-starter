import { z } from 'zod';

/**
 * Refresh Request DTO
 *
 * Validates refresh token request payload with Zod schema.
 * Refresh token is required to obtain a new access token.
 */

export const RefreshRequestSchema = z.object({
  refreshToken: z
    .string()
    .min(1, 'Refresh token is required'),
});

export type RefreshRequest = z.infer<typeof RefreshRequestSchema>;
