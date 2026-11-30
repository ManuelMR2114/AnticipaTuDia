import { ServiceUnavailableException, UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { SupabaseService } from '../../supabase/supabase.service.js';
import { SupabaseAuthGuard } from './supabase-auth.guard.js';

interface Peticion {
    headers: { authorization?: string };
    user?: unknown;
}

function preparar(opciones: {
    getUser?: { data?: { user?: { id: string; email?: string } | null }; error?: unknown };
    perfil?: { data?: unknown; error?: unknown };
} = {}) {
    const getUser = vi.fn().mockResolvedValue({
        data: { user: { id: 'user-1', email: 'ana@colegio.es' } },
        error: null,
        ...opciones.getUser,
    });
    const perfil = opciones.perfil ?? { data: { role: 'tutor', deactivated_at: null }, error: null };
    const chain = Object.assign(Promise.resolve(perfil), {
        select: () => chain,
        eq: () => chain,
        maybeSingle: () => Promise.resolve(perfil),
    });
    const supabase = {
        admin: { auth: { getUser }, from: () => chain },
    } as unknown as SupabaseService;
    return { guard: new SupabaseAuthGuard(supabase), getUser };
}

function contexto(req: Peticion): ExecutionContext {
    return {
        switchToHttp: () => ({ getRequest: () => req }),
    } as unknown as ExecutionContext;
}

describe('SupabaseAuthGuard', () => {
    it('rechaza sin cabecera Authorization y con formato incorrecto', async () => {
        const { guard, getUser } = preparar();
        await expect(guard.canActivate(contexto({ headers: {} }))).rejects.toBeInstanceOf(UnauthorizedException);
        await expect(
            guard.canActivate(contexto({ headers: { authorization: 'token-a-pelo' } })),
        ).rejects.toBeInstanceOf(UnauthorizedException);
        expect(getUser).not.toHaveBeenCalled();
    });

    it('rechaza un token que Supabase no valida', async () => {
        const { guard } = preparar({ getUser: { data: { user: null }, error: { message: 'invalid' } } });
        await expect(
            guard.canActivate(contexto({ headers: { authorization: 'Bearer malo' } })),
        ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('rechaza usuarios dados de baja o sin perfil', async () => {
        const baja = preparar({ perfil: { data: { role: 'tutor', deactivated_at: '2026-01-01' }, error: null } });
        await expect(
            baja.guard.canActivate(contexto({ headers: { authorization: 'Bearer ok' } })),
        ).rejects.toBeInstanceOf(UnauthorizedException);

        const sinPerfil = preparar({ perfil: { data: null, error: null } });
        await expect(
            sinPerfil.guard.canActivate(contexto({ headers: { authorization: 'Bearer ok' } })),
        ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('con sesión válida deja el rol del perfil en request.user', async () => {
        const { guard } = preparar();
        const req: Peticion = { headers: { authorization: 'Bearer ok' } };
        await expect(guard.canActivate(contexto(req))).resolves.toBe(true);
        expect(req.user).toEqual({ sub: 'user-1', role: 'tutor', user_role: 'tutor', email: 'ana@colegio.es' });
    });

    it('si la BD falla al leer el perfil responde 503, no 401', async () => {
        const { guard } = preparar({ perfil: { data: null, error: { code: 'XX000', message: 'caída' } } });
        await expect(
            guard.canActivate(contexto({ headers: { authorization: 'Bearer ok' } })),
        ).rejects.toBeInstanceOf(ServiceUnavailableException);
    });
});
