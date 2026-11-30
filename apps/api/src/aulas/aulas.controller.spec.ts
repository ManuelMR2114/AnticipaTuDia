import 'reflect-metadata';
import { describe, expect, it } from 'vitest';
import { GUARDS_METADATA } from '@nestjs/common/constants.js';
import { ROLES_KEY } from '../auth/guards/roles.decorator.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { SupabaseAuthGuard } from '../auth/guards/supabase-auth.guard.js';
import { ClassroomsController } from './aulas.controller.js';

function metodo(nombre: string): object {
    const descriptor = Object.getOwnPropertyDescriptor(
        ClassroomsController.prototype,
        nombre,
    );
    if (!descriptor?.value) throw new Error(`Método no encontrado: ${nombre}`);
    return descriptor.value as object;
}

function guardsDe(nombre: string): unknown[] {
    return (Reflect.getMetadata(GUARDS_METADATA, metodo(nombre)) as unknown[]) ?? [];
}

function rolesDe(nombre: string): string[] | undefined {
    return Reflect.getMetadata(ROLES_KEY, metodo(nombre)) as string[] | undefined;
}

describe('ClassroomsController (qué rutas son públicas)', () => {
    it('el nombre completo (findByClass) exige sesión y rol de personal', () => {
        expect(guardsDe('findByClass')).toEqual(
            expect.arrayContaining([SupabaseAuthGuard, RolesGuard]),
        );
        expect(rolesDe('findByClass')).toEqual(['tutor', 'teacher', 'specialist', 'admin']);
    });

    it('el aula de un alumno (findByStudent) exige sesión', () => {
        expect(guardsDe('findByStudent')).toEqual(
            expect.arrayContaining([SupabaseAuthGuard, RolesGuard]),
        );
        expect(rolesDe('findByStudent')).toContain('student');
    });

    it('listado de aulas y login-students siguen públicos (pre-login)', () => {
        expect(guardsDe('findAll')).not.toContain(SupabaseAuthGuard);
        expect(guardsDe('findForLogin')).not.toContain(SupabaseAuthGuard);
    });
});
