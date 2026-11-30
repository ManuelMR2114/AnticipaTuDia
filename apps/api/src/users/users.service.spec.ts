import { describe, expect, it, vi } from 'vitest';
import type { SupabaseService } from '../supabase/supabase.service.js';
import { UsersService } from './users.service.js';

function chain(result: { data: unknown; error: unknown }) {
    const query = Object.assign(Promise.resolve(result), {
        select: () => query,
        order: () => query,
    });
    return query;
}

describe('UsersService.findAll', () => {
    it('mapea perfiles y oculta el correo opaco de los alumnos', async () => {
        const supabase = {
            admin: {
                from: () => chain({
                    data: [
                        { id: 'tutor-1', full_name: 'Ana Tutor', role: 'tutor', deactivated_at: null },
                        { id: 'alumno-1', full_name: 'Leo Alumno', role: 'student', deactivated_at: null },
                    ],
                    error: null,
                }),
                auth: {
                    admin: {
                        listUsers: vi.fn().mockResolvedValue({
                            data: {
                                users: [
                                    { id: 'tutor-1', email: 'ana@colegio.es' },
                                    { id: 'alumno-1', email: 'est-x@alumnos.anticipatudia.invalid' },
                                ],
                            },
                            error: null,
                        }),
                    },
                },
            },
        } as unknown as SupabaseService;

        const service = new UsersService(supabase);
        await expect(service.findAll()).resolves.toEqual([
            { id: 'tutor-1', fullName: 'Ana Tutor', email: 'ana@colegio.es', role: 'tutor', deactivatedAt: null },
            { id: 'alumno-1', fullName: 'Leo Alumno', email: null, role: 'student', deactivatedAt: null },
        ]);
    });
});
