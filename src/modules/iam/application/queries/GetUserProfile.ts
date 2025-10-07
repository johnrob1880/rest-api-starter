/**
 * GetUserProfile Query
 *
 * CQRS Query: Retrieves the authenticated user's profile information
 *
 * Part of User Story 3 (US3): Protected Resource Access with JWT Verification
 */

export interface GetUserProfile {
  userId: string;
}
