import { NotFoundException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import type { SupabaseService } from '../supabase/supabase.service.js';
import { ClassroomsService } from './aulas.service.js';

/** Cadena de Supabase simulada: una promesa real con los métodos de la cadena pegados. */
function chain(result: { data: unknown; error: unknown }) {
    const query = Object.assign(Promise.resolve(result), {
        select: () => query,
        eq: () => query,
        is: () => query,
        not: () => query,
        single: () => query,
        order: () => query,
    });
    return query;
}

function serviceWithResult(result: { data: unknown; error: unknown }) {
    const supabase = { admin: { from: () => chain(result) } };
    return new ClassroomsService(supabase as unknown as SupabaseService);
}

function serviceWithStudents(names: string[]) {
    const data = names.map((full_name, i) => ({
        student: `id-${i}`,
        profiles: { id: `id-${i}`, full_name, login_method: 'pin' },
    }));
    const supabase = { admin: { from: () => chain({ data, error: null }) } };
    return new ClassroomsService(supabase as unknown as SupabaseService);
}

describe('ClassroomsService', () => {
    it('findAll mapea las aulas a camelCase', async () => {
        const service = serviceWithResult({
            data: [
                { id: 'aula-1', name: 'Infantil 4A', group_name: 'A' },
                { id: 'aula-2', name: 'Primaria 1B', group_name: null },
            ],
            error: null,
        });
        await expect(service.findAll()).resolves.toEqual([
            { id: 'aula-1', name: 'Infantil 4A', groupName: 'A' },
            { id: 'aula-2', name: 'Primaria 1B', groupName: null },
        ]);
    });

    it('findByStudent mapea el aula anidada del join (sin as any)', async () => {
        const service = serviceWithResult({
            data: {
                student: 'alumno-1',
                classrooms: { id: 'aula-1', name: 'Infantil 4A', group_name: 'A' },
            },
            error: null,
        });
        await expect(service.findByStudent('alumno-1')).resolves.toEqual({
            id: 'aula-1',
            name: 'Infantil 4A',
            groupName: 'A',
        });
    });

    it('findByStudent devuelve 404 si el alumno no tiene aula (PGRST116)', async () => {
        const service = serviceWithResult({
            data: null,
            error: { code: 'PGRST116', message: 'Results contain 0 rows' },
        });
        await expect(service.findByStudent('alumno-1')).rejects.toBeInstanceOf(NotFoundException);
    });

    it('findByClass devuelve el nombre completo (ruta autenticada)', async () => {
        const service = serviceWithStudents(['Lucía Martín Ruiz']);
        await expect(service.findByClass('aula-1')).resolves.toEqual([
            { id: 'id-0', fullName: 'Lucía Martín Ruiz', loginMethod: 'pin' },
        ]);
    });

    it('findForLogin recorta a nombre + inicial del apellido', async () => {
        const service = serviceWithStudents(['Lucía Martín Ruiz', 'Noa Sanz']);
        const login = await service.findForLogin('aula-1');
        expect(login.map((a) => a.fullName)).toEqual(['Lucía M.', 'Noa S.']);
        // El resto del contrato pre-login no cambia.
        expect(login[0]).toMatchObject({ id: 'id-0', loginMethod: 'pin' });
    });

    it('findForLogin alarga el apellido cuando dos alumnos colisionan', async () => {
        const service = serviceWithStudents(['Lucía Martín', 'Lucía Moreno']);
        const login = await service.findForLogin('aula-1');
        expect(login.map((a) => a.fullName)).toEqual(['Lucía Ma.', 'Lucía Mo.']);
    });

    it('findForLogin usa la inicial del segundo apellido si el primero coincide', async () => {
        const service = serviceWithStudents(['Lucía Martín Ruiz', 'Lucía Martín Sanz']);
        const login = await service.findForLogin('aula-1');
        expect(login.map((a) => a.fullName)).toEqual(['Lucía M. R.', 'Lucía M. S.']);
    });

    it('findForLogin deja igual un nombre sin apellido', async () => {
        const service = serviceWithStudents(['Noa']);
        await expect(service.findForLogin('aula-1')).resolves.toMatchObject([
            { fullName: 'Noa' },
        ]);
    });
});
