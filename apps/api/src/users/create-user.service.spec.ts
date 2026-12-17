import { BadRequestException, ConflictException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { ConfigService } from '@nestjs/config';
import type { SupabaseService } from '../supabase/supabase.service.js';
import type { CreateUserDto } from './create-user.dto.js';
import { derivarPassword } from './credentials.js';
import { CreateUserService } from './create-user.service.js';
import { UserProfilesService } from './user-profiles.service.js';

const PEPPER = 'pepper-de-test-de-mas-de-32-caracteres';
const USER_ID = '11111111-1111-4111-8111-111111111111';

/** Supabase simulado para el alta de un alumno: Auth crea el usuario y BD no da errores. */
function preparar() {
    const updateUserById = vi.fn().mockResolvedValue({ data: {}, error: null });
    const deleteUser = vi.fn().mockResolvedValue({ data: {}, error: null });

    const consulta = {
        upsert: vi.fn().mockResolvedValue({ error: null }),
        insert: vi.fn().mockResolvedValue({ error: null }),
        delete: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        in: vi.fn().mockResolvedValue({ data: [{ id: 'a' }, { id: 'b' }, { id: 'c' }], error: null }),
    };

    const createUser = vi.fn().mockResolvedValue({
        data: { user: { id: USER_ID } },
        error: null,
    });

    const supabase = {
        admin: {
            auth: {
                admin: {
                    createUser,
                    updateUserById,
                    deleteUser,
                },
            },
            from: vi.fn().mockReturnValue(consulta),
        },
    } as unknown as SupabaseService;

    const config = {
        getOrThrow: vi.fn().mockReturnValue(PEPPER),
    } as unknown as ConfigService;

    const service = new CreateUserService(supabase, config, new UserProfilesService(supabase));
    return { service, createUser, updateUserById, deleteUser };
}

function alumnoCon(access: CreateUserDto['access']): CreateUserDto {
    return { fullName: 'Alumno Test', role: 'student', access } as CreateUserDto;
}

describe('CreateUserService.create (alumno)', () => {
    // Regresión del punto 3 de REVISION-API: con `pattern`, el alta calculaba
    // el secreto desde `pictograms` (undefined) y reventaba con un 500.
    it('da de alta con pattern derivando la contraseña del patrón', async () => {
        const { service, updateUserById, deleteUser } = preparar();

        const creado = await service.create(
            alumnoCon({ method: 'pattern', pattern: 'circulo,triangulo,cuadrado,estrella' }),
        );

        expect(creado).toEqual({ id: USER_ID, fullName: 'Alumno Test', role: 'student' });
        expect(updateUserById).toHaveBeenCalledWith(USER_ID, {
            password: derivarPassword(PEPPER, USER_ID, 'pattern', 'circulo,triangulo,cuadrado,estrella'),
        });
        expect(deleteUser).not.toHaveBeenCalled();
    });

    it('sigue dando de alta con pin', async () => {
        const { service, updateUserById, deleteUser } = preparar();

        await service.create(alumnoCon({ method: 'pin', pin: '1234' }));

        expect(updateUserById).toHaveBeenCalledWith(USER_ID, {
            password: derivarPassword(PEPPER, USER_ID, 'pin', '1234'),
        });
        expect(deleteUser).not.toHaveBeenCalled();
    });

    it('sigue dando de alta con pictogramas', async () => {
        const { service, updateUserById, deleteUser } = preparar();
        const ids = [
            '22222222-2222-4222-8222-222222222222',
            '33333333-3333-4333-8333-333333333333',
            '44444444-4444-4444-8444-444444444444',
        ];

        await service.create(alumnoCon({ method: 'pictogram', pictograms: ids }));

        expect(updateUserById).toHaveBeenCalledWith(USER_ID, {
            password: derivarPassword(PEPPER, USER_ID, 'pictogram', ids.join('|')),
        });
        expect(deleteUser).not.toHaveBeenCalled();
    });

    // Sin casts: si un llamante se salta el DTO, el alta falla con 400 y
    // no crea nada en Auth, en vez de reventar con un TypeError (500).
    it('rechaza con 400 si falta el secreto del método elegido', async () => {
        const { service, deleteUser } = preparar();
        await expect(service.create(alumnoCon({ method: 'pin' }))).rejects.toBeInstanceOf(
            BadRequestException,
        );
        expect(deleteUser).not.toHaveBeenCalled();
    });

    it('rechaza con 400 un alumno sin bloque access', async () => {
        const { service } = preparar();
        await expect(
            service.create({ fullName: 'Sin Acceso', role: 'student' } as CreateUserDto),
        ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rechaza con 400 un alta de personal sin correo', async () => {
        const { service } = preparar();
        await expect(
            service.create({ fullName: 'Sin Correo', role: 'tutor', password: 'password1' } as CreateUserDto),
        ).rejects.toBeInstanceOf(BadRequestException);
    });
});

describe('CreateUserService.create (personal)', () => {
    const tutor = {
        fullName: 'Ana Tutora',
        role: 'tutor',
        email: 'ana@colegio.es',
        password: 'password1',
    } as CreateUserDto;

    // Supabase responde 422 en los dos casos: solo el código los distingue.
    it.each([
        ['weak_password', BadRequestException],
        ['email_exists', ConflictException],
    ])('un 422 con código %s se traduce a %o', async (code, excepcion) => {
        const { service, createUser } = preparar();
        createUser.mockResolvedValueOnce({
            data: { user: null },
            error: { status: 422, code, message: code },
        });

        await expect(service.create(tutor)).rejects.toBeInstanceOf(excepcion);
    });
});
