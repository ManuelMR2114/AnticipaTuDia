import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { THROTTLERS } from '../common/throttlers.js';
import { SupabaseService } from '../supabase/supabase.service.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';

/**
 * Usa los límites reales (common/throttlers.ts y el @Throttle de AuthController):
 * 60/min por cuenta y 150/min por IP en los login. AuthService va simulado.
 */
describe('Rate-limiting en login', () => {
    let app: INestApplication;

    beforeAll(async () => {
        const moduleRef = await Test.createTestingModule({
            imports: [ThrottlerModule.forRoot(THROTTLERS)],
            controllers: [AuthController],
            providers: [
                {
                    provide: AuthService,
                    useValue: {
                        loginStaff: vi.fn().mockResolvedValue({ accessToken: 'x' }),
                        loginStudent: vi.fn().mockResolvedValue({ accessToken: 'x' }),
                        logout: vi.fn().mockResolvedValue(undefined),
                    },
                },
                // Solo para que SupabaseAuthGuard (logout) resuelva dependencias.
                { provide: SupabaseService, useValue: {} },
                { provide: APP_GUARD, useClass: ThrottlerGuard },
            ],
        }).compile();

        app = moduleRef.createNestApplication();
        await app.init();
    });

    afterAll(async () => {
        await app?.close();
    });

    it('POST /auth/login devuelve 429 al pasar el límite de una cuenta', async () => {
        const server = app.getHttpServer();
        let ultimoStatus = 0;
        for (let i = 0; i < 61; i++) {
            const res = await request(server)
                .post('/auth/login')
                .send({ email: 'a@b.co', password: 'password1' });
            ultimoStatus = res.status;
        }
        expect(ultimoStatus).toBe(429);
    });

    it('POST /auth/student/login también está limitado', async () => {
        const server = app.getHttpServer();
        let ultimoStatus = 0;
        for (let i = 0; i < 61; i++) {
            const res = await request(server)
                .post('/auth/student/login')
                .send({ studentId: '11111111-1111-4111-8111-111111111111', password: '1234' });
            ultimoStatus = res.status;
        }
        expect(ultimoStatus).toBe(429);
    });

    // Un aula entera comparte IP: los intentos de unos alumnos no deben bloquear a otros.
    it('alumnos distintos desde la misma IP no se bloquean entre sí', async () => {
        const server = app.getHttpServer();
        const estados = new Set<number>();
        // 61 del test anterior + 70 = 131: por debajo del techo de 150 por IP.
        for (let i = 0; i < 70; i++) {
            const id = `22222222-2222-4222-8222-${String(i).padStart(12, '0')}`;
            const res = await request(server)
                .post('/auth/student/login')
                .send({ studentId: id, password: '1234' });
            estados.add(res.status);
        }
        expect(estados.has(429)).toBe(false);
    });

    // Sin techo por IP se podría probar el mismo PIN contra todas las cuentas.
    it('edge: el login sigue teniendo un techo por IP aunque cambie la cuenta', async () => {
        const server = app.getHttpServer();
        let ultimoStatus = 0;
        for (let i = 0; i < 151; i++) {
            const res = await request(server)
                .post('/auth/login')
                .send({ email: `otro${i}@b.co`, password: 'password1' });
            ultimoStatus = res.status;
        }
        expect(ultimoStatus).toBe(429);
    });
});
