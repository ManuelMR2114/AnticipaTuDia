import {
    CanActivate,
    ExecutionContext,
    ForbiddenException,
    Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { UserRole } from '@agenda/shared';

import { ROLES_KEY } from './roles.decorator.js';
import { SupabaseUser } from './supabase-user.js';

@Injectable()
export class RolesGuard implements CanActivate {
    constructor(
        private readonly reflector: Reflector,
    ) {}

    canActivate(
        context: ExecutionContext,
    ): boolean {
        const requiredRoles =
            this.reflector.getAllAndOverride<UserRole[]>(
                ROLES_KEY,
                [context.getHandler(), context.getClass()],
            );

        // Fail-closed: un endpoint protegido con este guard que olvida
        // su @Roles() (de método o de clase) se deniega, no se permite.
        if (!requiredRoles || requiredRoles.length === 0) {
            throw new ForbiddenException(
                'Insufficient permissions',
            );
        }

        const request =
            context.switchToHttp().getRequest();

        const user =
            request.user as SupabaseUser;

        if (
            !user?.user_role ||
            !requiredRoles.includes(user.user_role)
        ) {
            throw new ForbiddenException(
                'Insufficient permissions',
            );
        }

        return true;
    }
}