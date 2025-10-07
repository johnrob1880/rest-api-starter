import { z } from 'zod';

/**
 * Login Request DTO
 *
 * Validates login request payload with Zod schema.
 * Email and password are required for authentication.
 */

export const LoginRequestSchema = z.object({
  email: z
    .string()
    .email('Invalid email format')
    .max(254, 'Email must not exceed 254 characters'),
  password: z
    .string()
    .min(1, 'Password is required'),
});

export type LoginRequest = z.infer<typeof LoginRequestSchema>;
