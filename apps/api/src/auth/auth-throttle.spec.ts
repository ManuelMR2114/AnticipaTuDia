import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { SupabaseService } from '../supabase/supabase.service.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';

/**
 * El límite sale del @Throttle real de AuthController (60/min): si alguien
 * lo quita, estos tests caen porque el techo global de 300 no saltaría.
 * AuthService va simulado para no tocar Supabase.
 */
describe('Rate-limiting en login', () => {
    let app: INestApplication;

    beforeAll(async () => {
        const moduleRef = await Test.createTestingModule({
            imports: [ThrottlerModule.forRoot([{ ttl: 60_000, limit: 300 }])],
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

    it('POST /auth/login devuelve 429 al pasar el límite por IP', async () => {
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
});
