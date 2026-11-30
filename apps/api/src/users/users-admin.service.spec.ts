import { BadRequestException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { SupabaseService } from '../supabase/supabase.service.js';
import type { PerfilBasico, UserProfilesService } from './user-profiles.service.js';
import { UsersAdminService } from './users-admin.service.js';

const ACTOR = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const OTRO = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

function preparar(perfil: PerfilBasico) {
    const update = vi.fn().mockReturnThis();
    const updateUserById = vi.fn().mockResolvedValue({ data: {}, error: null });
    const supabase = {
        admin: {
            auth: { admin: { updateUserById } },
            from: vi.fn().mockReturnValue({
                update,
                eq: vi.fn().mockReturnThis(),
                is: vi.fn().mockResolvedValue({ error: null }),
            }),
        },
    } as unknown as SupabaseService;
    // La cadena de setRole es update().eq() esperada directamente.
    update.mockReturnValue({
        eq: vi.fn().mockResolvedValue({ error: null }),
        is: vi.fn().mockResolvedValue({ error: null }),
    });

    const perfiles = {
        leerPerfil: vi.fn().mockResolvedValue(perfil),
    } as unknown as UserProfilesService;

    return { service: new UsersAdminService(supabase, perfiles), updateUserById };
}

describe('UsersAdminService', () => {
    it('no deja darse de baja a uno mismo', async () => {
        const { service } = preparar({ id: ACTOR, role: 'admin', deactivated_at: null });
        await expect(service.deactivate(ACTOR, ACTOR)).rejects.toBeInstanceOf(BadRequestException);
    });

    it('no deja cambiarse el propio rol', async () => {
        const { service } = preparar({ id: ACTOR, role: 'admin', deactivated_at: null });
        await expect(service.setRole(ACTOR, 'tutor', ACTOR)).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rechaza pasar un alumno a personal y al revés', async () => {
        const alumno = preparar({ id: OTRO, role: 'student', deactivated_at: null });
        await expect(alumno.service.setRole(OTRO, 'tutor', ACTOR)).rejects.toBeInstanceOf(BadRequestException);

        const tutor = preparar({ id: OTRO, role: 'tutor', deactivated_at: null });
        await expect(tutor.service.setRole(OTRO, 'student', ACTOR)).rejects.toBeInstanceOf(BadRequestException);
    });

    it('cambia el rol dentro del personal', async () => {
        const { service } = preparar({ id: OTRO, role: 'tutor', deactivated_at: null });
        await expect(service.setRole(OTRO, 'teacher', ACTOR)).resolves.toEqual({ id: OTRO, role: 'teacher' });
    });
});
