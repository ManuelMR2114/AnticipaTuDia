import { ForbiddenException } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import type { Reflector } from '@nestjs/core';
import { RolesGuard } from './roles.guard.js';

function contextWith(userRole?: string): ExecutionContext {
    return {
        getHandler: () => function handler() {},
        getClass: () => class Ctrl {},
        switchToHttp: () => ({
            getRequest: () => ({
                user: userRole === undefined ? undefined : { sub: 'u1', user_role: userRole },
            }),
        }),
    } as unknown as ExecutionContext;
}

function guardWith(roles: string[] | undefined): RolesGuard {
    const reflector = {
        getAllAndOverride: () => roles,
        get: () => roles,
    } as unknown as Reflector;
    return new RolesGuard(reflector);
}

describe('RolesGuard (fail-closed)', () => {
    it('deniega cuando el endpoint no declara @Roles', () => {
        expect(() => guardWith(undefined).canActivate(contextWith('admin'))).toThrow(
            ForbiddenException,
        );
    });

    it('deniega cuando @Roles está vacío', () => {
        expect(() => guardWith([]).canActivate(contextWith('admin'))).toThrow(
            ForbiddenException,
        );
    });

    it('permite un rol incluido en @Roles', () => {
        expect(guardWith(['admin', 'tutor']).canActivate(contextWith('tutor'))).toBe(true);
    });

    it('deniega un rol no incluido en @Roles', () => {
        expect(() => guardWith(['admin']).canActivate(contextWith('student'))).toThrow(
            ForbiddenException,
        );
    });

    it('deniega si no hay usuario o no tiene rol', () => {
        expect(() => guardWith(['admin']).canActivate(contextWith(undefined))).toThrow(
            ForbiddenException,
        );
    });
});
