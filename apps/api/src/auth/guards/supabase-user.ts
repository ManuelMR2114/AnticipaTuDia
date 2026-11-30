import { JWTPayload } from 'jose';
import type { UserRole } from '@agenda/shared';

export interface SupabaseUser extends JWTPayload {
  sub: string;
  email?: string;
  user_role?: UserRole;
}
