import { BadRequestException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { SupabaseService } from '../supabase/supabase.service.js';
import { UserProfilesService } from './user-profiles.service.js';

function chain(result: { data: unknown; error: unknown }) {
    const query = Object.assign(Promise.resolve(result), {
        select: () => query,
        eq: () => query,
        in: () => query,
        maybeSingle: () => Promise.resolve(result),
        upsert: vi.fn().mockResolvedValue({ error: null }),
        insert: vi.fn().mockResolvedValue({ error: null }),
    });
    return query;
}

function preparar(result: { data: unknown; error: unknown } = { data: null, error: null }) {
    const consulta = chain(result);
    const supabase = { admin: { from: vi.fn().mockReturnValue(consulta) } };
    const service = new UserProfilesService(supabase as unknown as SupabaseService);
    return { service, consulta };
}

describe('UserProfilesService', () => {
    it('leerPerfil devuelve 404 si el perfil no existe', async () => {
        const { service } = preparar({ data: null, error: null });
        await expect(service.leerPerfil('no-existe')).rejects.toBeInstanceOf(NotFoundException);
    });

    it('comprobarPictogramas rechaza si alguno no existe o no está activo', async () => {
        // La consulta devuelve 2 de los 3 pedidos: contraseña imposible.
        const { service } = preparar({ data: [{ id: 'a' }, { id: 'b' }], error: null });
        await expect(service.comprobarPictogramas(['a', 'b', 'c'])).rejects.toBeInstanceOf(BadRequestException);
    });

    it('comprobarPictogramas pasa cuando están los tres', async () => {
        const { service } = preparar({ data: [{ id: 'a' }, { id: 'b' }, { id: 'c' }], error: null });
        await expect(service.comprobarPictogramas(['a', 'b', 'c'])).resolves.toBeUndefined();
    });

    it('guardarPictogramas inserta ordenados por id, nunca en orden de contraseña', async () => {
        const { service, consulta } = preparar();
        await service.guardarPictogramas('alumno-1', ['c-id', 'a-id', 'b-id']);
        expect(consulta.insert).toHaveBeenCalledWith([
            { user_id: 'alumno-1', pictogram_id: 'a-id' },
            { user_id: 'alumno-1', pictogram_id: 'b-id' },
            { user_id: 'alumno-1', pictogram_id: 'c-id' },
        ]);
    });

    it('guardarPerfil hace upsert y solo añade login_method si se indica', async () => {
        const { service, consulta } = preparar();
        await service.guardarPerfil('u1', 'Ana Tutor', 'tutor');
        expect(consulta.upsert).toHaveBeenCalledWith(
            { id: 'u1', full_name: 'Ana Tutor', role: 'tutor' },
            { onConflict: 'id' },
        );
        await service.guardarPerfil('u2', 'Leo Alumno', 'student', 'pin');
        expect(consulta.upsert).toHaveBeenCalledWith(
            { id: 'u2', full_name: 'Leo Alumno', role: 'student', login_method: 'pin' },
            { onConflict: 'id' },
        );
    });
});
