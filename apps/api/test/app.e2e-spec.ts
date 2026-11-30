import 'reflect-metadata';
import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { SupabaseService } from '../src/supabase/supabase.service.js';

const AULA_ID = '11111111-1111-4111-8111-111111111111';

/** Cadena de Supabase simulada: promesa real con los métodos pegados. */
function chain(result: { data: unknown; error: unknown }) {
    const query = Object.assign(Promise.resolve(result), {
        select: () => query,
        eq: () => query,
        is: () => query,
        not: () => query,
        order: () => query,
        single: () => query,
        maybeSingle: () => Promise.resolve(result),
    });
    return query;
}

/**
 * E2E de humo: arranca la app completa (AppModule) con Supabase
 * sustituido por un falso. No toca la BD real: las variables de
 * entorno de test van inline para que validateEnv pase en cualquier CI.
 */
describe('App (e2e de humo)', () => {
    let app: INestApplication;

    beforeAll(async () => {
        process.env.SUPABASE_URL = 'https://proyecto-test.supabase.co';
        process.env.SUPABASE_ANON_KEY = 'anon-test';
        process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-test';
        process.env.PASSWORD_PEPPER = 'pepper-de-test-de-mas-de-32-caracteres';

        const supabaseFalso = {
            admin: {
                from: (tabla: string) =>
                    chain({
                        data:
                            tabla === 'student-classroom'
                                ? [
                                      {
                                          student: 'alumno-1',
                                          profiles: { id: 'alumno-1', full_name: 'Lucía Martín Ruiz', login_method: 'pin' },
                                      },
                                  ]
                                : [],
                        error: null,
                    }),
                auth: { getUser: async () => ({ data: { user: null }, error: { message: 'sin sesión' } }) },
            },
        };

        const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
            .overrideProvider(SupabaseService)
            .useValue(supabaseFalso)
            .compile();

        app = moduleRef.createNestApplication();
        app.setGlobalPrefix('api');
        app.useGlobalPipes(
            new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
        );
        await app.init();
    });

    afterAll(async () => {
        await app?.close();
    });

    it('GET /api/health responde 200', async () => {
        await request(app.getHttpServer()).get('/api/health').expect(200).expect({ status: 'ok' });
    });

    it('una ruta protegida sin token responde 401', async () => {
        await request(app.getHttpServer()).get('/api/tasks').expect(401);
    });

    it('el listado completo de alumnos sin sesión responde 401 (mejora 1)', async () => {
        await request(app.getHttpServer()).get(`/api/classrooms/${AULA_ID}/students`).expect(401);
    });

    it('la ruta pública de login devuelve el nombre recortado', async () => {
        const res = await request(app.getHttpServer())
            .get(`/api/classrooms/${AULA_ID}/login-students`)
            .expect(200);
        expect(res.body).toEqual([{ id: 'alumno-1', fullName: 'Lucía M.', loginMethod: 'pin' }]);
    });

    it('un id que no es UUID en la ruta pública responde 400', async () => {
        await request(app.getHttpServer()).get('/api/classrooms/no-es-uuid/login-students').expect(400);
    });
});
