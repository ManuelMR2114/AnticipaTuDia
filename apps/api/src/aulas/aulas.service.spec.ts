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
        order: () => query,
    });
    return query;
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
