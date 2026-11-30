import { describe, expect, it, vi } from 'vitest';
import type { SupabaseService } from '../supabase/supabase.service.js';
import { StudentLinksService } from './vinculos.service.js';

const TOKEN = 'token-del-usuario';

function chain(result: { data: unknown; error: unknown }) {
    const query = Object.assign(Promise.resolve(result), {
        select: () => query,
        eq: () => query,
        in: () => query,
        order: () => query,
    });
    return query;
}

/** Cliente en nombre del usuario simulado: rpc por nombre y from por tabla. */
function preparar(opciones: {
    rpc?: { data?: unknown; error?: unknown };
    vinculos?: unknown[];
    perfiles?: unknown[];
} = {}) {
    const rpc = vi.fn().mockResolvedValue({ data: null, error: null, ...opciones.rpc });
    const cliente = {
        rpc,
        from: (tabla: string) =>
            chain({
                data: tabla === 'profiles' ? (opciones.perfiles ?? []) : (opciones.vinculos ?? []),
                error: null,
            }),
    };
    const createUserClient = vi.fn().mockReturnValue(cliente);
    const supabase = { createUserClient } as unknown as SupabaseService;
    return { service: new StudentLinksService(supabase), rpc, createUserClient };
}

const VINCULO = { id: 'link-1', student_id: 'alumno-1', linked_user_id: 'tutor-1', relation: 'tutor' };

describe('StudentLinksService', () => {
    it('link llama a la RPC con el cliente del usuario y devuelve el vínculo con nombre', async () => {
        const { service, rpc, createUserClient } = preparar({
            rpc: { data: VINCULO },
            perfiles: [{ id: 'tutor-1', full_name: 'Ana Tutor' }],
        });

        const resultado = await service.link(TOKEN, { studentId: 'alumno-1', linkedUserId: 'tutor-1' });

        expect(createUserClient).toHaveBeenCalledWith(TOKEN);
        expect(rpc).toHaveBeenCalledWith('link_student', { p_student_id: 'alumno-1', p_user_id: 'tutor-1' });
        expect(resultado).toEqual({
            id: 'link-1',
            studentId: 'alumno-1',
            relation: 'tutor',
            linkedUser: { id: 'tutor-1', fullName: 'Ana Tutor' },
        });
    });

    it('unlink llama a su RPC y no devuelve nada', async () => {
        const { service, rpc } = preparar();
        await expect(service.unlink(TOKEN, 'alumno-1', 'tutor-1')).resolves.toBeUndefined();
        expect(rpc).toHaveBeenCalledWith('unlink_student', { p_student_id: 'alumno-1', p_user_id: 'tutor-1' });
    });

    it('listForStudent une nombres con una consulta y tolera perfiles ausentes (nombre vacío)', async () => {
        const otro = { id: 'link-2', student_id: 'alumno-1', linked_user_id: 'familia-1', relation: 'family' };
        const { service } = preparar({
            vinculos: [VINCULO, otro],
            perfiles: [{ id: 'tutor-1', full_name: 'Ana Tutor' }], // familia-1 no viene
        });

        const resultado = await service.listForStudent(TOKEN, 'alumno-1');
        expect(resultado.map((v) => v.linkedUser.fullName)).toEqual(['Ana Tutor', '']);
    });

    it('listForStudent sin vínculos devuelve lista vacía', async () => {
        const { service } = preparar({ vinculos: [] });
        await expect(service.listForStudent(TOKEN, 'alumno-1')).resolves.toEqual([]);
    });

    it('myStudents mapea el recuento de tareas de la RPC', async () => {
        const { service } = preparar({
            rpc: {
                data: [
                    { student_id: 'alumno-1', full_name: 'Leo', relation: 'tutor', pending: 2, started: 1, completed: 5 },
                ],
            },
        });
        await expect(service.myStudents(TOKEN)).resolves.toEqual([
            { studentId: 'alumno-1', fullName: 'Leo', relation: 'tutor', pending: 2, started: 1, completed: 5 },
        ]);
    });
});
