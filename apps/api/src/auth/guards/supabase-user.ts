import type { UserRole } from '@agenda/shared';

/**
 * Payload del usuario autenticado que deja SupabaseAuthGuard en
 * request.user. Sustituye a `JWTPayload` de jose, que era la única
 * razón de tener esa dependencia: solo se usan estos campos.
 */
export interface SupabaseUser {
  sub: string;
  email?: string;
  user_role?: UserRole;
  [claim: string]: unknown;
}
