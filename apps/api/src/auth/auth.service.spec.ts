import { ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { describe, expect, it, vi } from 'vitest';
import type { SupabaseService } from '../supabase/supabase.service.js';
import { derivarPassword } from '../users/credentials.js';
import { AuthService } from './auth.service.js';

const PEPPER = 'pepper-de-test-de-mas-de-32-caracteres';
const SESION = { access_token: 'at-1', refresh_token: 'rt-1' };

interface Opciones {
    signIn?: { data?: unknown; error?: unknown };
    perfilStaff?: { data?: unknown; error?: unknown };
    perfilAlumno?: { data?: unknown; error?: unknown };
    getUserById?: { data?: unknown; error?: unknown };
    signOut?: { error?: unknown };
}

function preparar(opciones: Opciones = {}) {
    const signIn = vi.fn().mockResolvedValue(
        opciones.signIn ?? {
            data: { session: SESION, user: { id: 'user-1' } },
            error: null,
        },
    );
    const signOut = vi.fn().mockResolvedValue(opciones.signOut ?? { error: null });
    const getUserById = vi.fn().mockResolvedValue(
        opciones.getUserById ?? { data: { user: { email: 'est-x@alumnos.anticipatudia.invalid' } }, error: null },
    );

    // La lectura de profiles difiere entre staff y alumno por las columnas.
    const from = vi.fn().mockImplementation(() => {
        let esAlumno = false;
        const chain = Object.assign(Promise.resolve({ data: null, error: null }), {
            select: (cols: string) => {
                esAlumno = cols.includes('login_method');
                return chain;
            },
            eq: () => chain,
            maybeSingle: () =>
                Promise.resolve(
                    (esAlumno ? opciones.perfilAlumno : opciones.perfilStaff) ?? {
                        data: esAlumno
                            ? { id: 'user-1', full_name: 'Leo Alumno', role: 'student', deactivated_at: null, login_method: 'pin' }
                            : { id: 'user-1', full_name: 'Ana Tutor', role: 'tutor', deactivated_at: null },
                        error: null,
                    },
                ),
        });
        return chain;
    });

    const supabase = {
        admin: { from, auth: { admin: { getUserById, signOut } } },
        createAnonClient: () => ({ auth: { signInWithPassword: signIn } }),
    } as unknown as SupabaseService;
    const config = { getOrThrow: vi.fn().mockReturnValue(PEPPER) } as unknown as ConfigService;

    return { service: new AuthService(supabase, config), signIn, signOut };
}

describe('AuthService.loginStaff', () => {
    it('devuelve la sesión con el perfil cuando todo va bien', async () => {
        const { service } = preparar();
        await expect(service.loginStaff('ana@colegio.es', 'password1')).resolves.toEqual({
            accessToken: 'at-1',
            refreshToken: 'rt-1',
            user: { id: 'user-1', fullName: 'Ana Tutor', role: 'tutor' },
        });
    });

    it('credenciales malas (4xx) son 401 genérico; caída de Auth (5xx) es 503', async () => {
        const malas = preparar({ signIn: { data: { session: null }, error: { status: 400, message: 'Invalid credentials' } } });
        await expect(malas.service.loginStaff('a@b.es', 'x')).rejects.toBeInstanceOf(UnauthorizedException);

        const caido = preparar({ signIn: { data: { session: null }, error: { status: 500, message: 'boom' } } });
        await expect(caido.service.loginStaff('a@b.es', 'x')).rejects.toBeInstanceOf(ServiceUnavailableException);
    });

    it('un alumno por loginStaff recibe el mismo 401 y se le revoca la sesión', async () => {
        const { service, signOut } = preparar({
            perfilStaff: { data: { id: 'user-1', full_name: 'Leo', role: 'student', deactivated_at: null }, error: null },
        });
        await expect(service.loginStaff('leo@x.es', 'x')).rejects.toThrowError('Credenciales incorrectas');
        expect(signOut).toHaveBeenCalledWith('at-1');
    });

    it('si la BD falla tras el login, revoca la sesión y responde 503', async () => {
        const { service, signOut } = preparar({
            perfilStaff: { data: null, error: { code: 'XX000', message: 'caída de BD' } },
        });
        await expect(service.loginStaff('a@b.es', 'x')).rejects.toBeInstanceOf(ServiceUnavailableException);
        expect(signOut).toHaveBeenCalledWith('at-1');
    });
});

describe('AuthService.loginStudent', () => {
    it('con PIN entra con la contraseña derivada y el correo opaco de Auth', async () => {
        const { service, signIn } = preparar();
        await service.loginStudent('user-1', '1234');
        expect(signIn).toHaveBeenCalledWith({
            email: 'est-x@alumnos.anticipatudia.invalid',
            password: derivarPassword(PEPPER, 'user-1', 'pin', '1234'),
        });
    });

    it('con patrón normaliza como en el alta (trim) antes de derivar', async () => {
        const { service, signIn } = preparar({
            perfilAlumno: {
                data: { id: 'user-1', full_name: 'Leo', role: 'student', deactivated_at: null, login_method: 'pattern' },
                error: null,
            },
        });
        await service.loginStudent('user-1', '  circulo,triangulo  ');
        expect(signIn).toHaveBeenCalledWith(
            expect.objectContaining({
                password: derivarPassword(PEPPER, 'user-1', 'pattern', 'circulo,triangulo'),
            }),
        );
    });

    it('con password normal no deriva nada', async () => {
        const { service, signIn } = preparar({
            perfilAlumno: {
                data: { id: 'user-1', full_name: 'Leo', role: 'student', deactivated_at: null, login_method: 'password' },
                error: null,
            },
        });
        await service.loginStudent('user-1', 'mi-clave-larga');
        expect(signIn).toHaveBeenCalledWith(expect.objectContaining({ password: 'mi-clave-larga' }));
    });

    it('inexistente, de baja o no-alumno dan el mismo 401 (anti-enumeración)', async () => {
        const casos = [
            { data: null, error: null },
            { data: { id: 'user-1', full_name: 'Leo', role: 'student', deactivated_at: '2026-01-01', login_method: 'pin' }, error: null },
            { data: { id: 'user-1', full_name: 'Ana', role: 'tutor', deactivated_at: null, login_method: null }, error: null },
        ];
        for (const perfilAlumno of casos) {
            const { service, signIn } = preparar({ perfilAlumno });
            await expect(service.loginStudent('user-1', '1234')).rejects.toThrowError('Credenciales incorrectas');
            expect(signIn).not.toHaveBeenCalled();
        }
    });

    it('si Auth no encuentra el correo del alumno responde el mismo 401', async () => {
        const { service, signIn } = preparar({
            getUserById: { data: { user: null }, error: { status: 404, message: 'not found' } },
        });
        await expect(service.loginStudent('user-1', '1234')).rejects.toThrowError('Credenciales incorrectas');
        expect(signIn).not.toHaveBeenCalled();
    });
});

describe('AuthService.logout', () => {
    it('cierra la sesión local sin devolver nada', async () => {
        const { service, signOut } = preparar();
        await expect(service.logout('at-1')).resolves.toBeUndefined();
        expect(signOut).toHaveBeenCalledWith('at-1', 'local');
    });

    it('si Supabase falla al cerrar responde 503', async () => {
        const { service } = preparar({ signOut: { error: { message: 'boom' } } });
        await expect(service.logout('at-1')).rejects.toBeInstanceOf(ServiceUnavailableException);
    });
});
