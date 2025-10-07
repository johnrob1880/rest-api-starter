import { z } from 'zod';

/**
 * RegisterRequest DTO
 * Validates incoming registration request data using Zod
 *
 * Validation Rules:
 * - email: Must be valid email format, max 254 characters
 * - password: Min 8 chars, uppercase, lowercase, digit, special char
 */
export const RegisterRequestSchema = z.object({
  email: z
    .string({ required_error: 'Email is required' })
    .email('Invalid email format')
    .max(254, 'Email must be at most 254 characters')
    .trim()
    .toLowerCase(),
  password: z
    .string({ required_error: 'Password is required' })
    .min(8, 'Password must be at least 8 characters long')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Password must contain at least one digit')
    .regex(
      /[!@#$%^&*()_+\-=\[\]{}|;:,.<>?]/,
      'Password must contain at least one special character'
    ),
});

/**
 * TypeScript type inferred from Zod schema
 */
export type RegisterRequest = z.infer<typeof RegisterRequestSchema>;
