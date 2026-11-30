import { SetMetadata } from '@nestjs/common';
import type { UserRole } from '@agenda/shared';

export const ROLES_KEY = 'roles';

// Tipado con UserRole: un rol mal escrito ya no compila, en vez de
// denegar (o permitir) en silencio en tiempo de ejecución.
export const Roles = (...roles: UserRole[]) =>
    SetMetadata(ROLES_KEY, roles);
