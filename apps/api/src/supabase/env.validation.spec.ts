import { validateEnv } from './env.validation.js';

const COMPLETO: Record<string, unknown> = {
    SUPABASE_URL: 'https://proyecto.supabase.co',
    SUPABASE_ANON_KEY: 'anon',
    SUPABASE_SERVICE_ROLE_KEY: 'service',
    PASSWORD_PEPPER: 'x'.repeat(32),
};

describe('validateEnv', () => {
    it('acepta un entorno completo y aplica PORT por defecto', () => {
        const env = validateEnv(COMPLETO);
        expect(env.PASSWORD_PEPPER).toHaveLength(32);
        expect(env.PORT).toBe(3000);
    });

    it('falla en el arranque si falta PASSWORD_PEPPER', () => {
        const { PASSWORD_PEPPER: _omitido, ...sinPepper } = COMPLETO;
        expect(() => validateEnv(sinPepper)).toThrow(/PASSWORD_PEPPER/);
    });

    it('falla si PASSWORD_PEPPER es demasiado corto', () => {
        expect(() => validateEnv({ ...COMPLETO, PASSWORD_PEPPER: 'corto' })).toThrow(
            /PASSWORD_PEPPER/,
        );
    });

    it('aplica CORS_ORIGIN por defecto y acepta varios orígenes', () => {
        expect(validateEnv(COMPLETO).CORS_ORIGIN).toBe('http://localhost:5173');
        const varios = 'https://app.ejemplo.es, http://localhost:5173';
        expect(validateEnv({ ...COMPLETO, CORS_ORIGIN: varios }).CORS_ORIGIN).toBe(varios);
        expect(() => validateEnv({ ...COMPLETO, CORS_ORIGIN: 'no-es-url' })).toThrow(/CORS_ORIGIN/);
    });

    it('rechaza SUPABASE_URL con sufijo /rest/v1/ o /auth/v1/', () => {
        expect(() =>
            validateEnv({ ...COMPLETO, SUPABASE_URL: 'https://proyecto.supabase.co/rest/v1/' }),
        ).toThrow(/SUPABASE_URL/);
        expect(() =>
            validateEnv({ ...COMPLETO, SUPABASE_URL: 'https://proyecto.supabase.co/auth/v1' }),
        ).toThrow(/SUPABASE_URL/);
    });

    it('valida el rango de PORT (1-65535)', () => {
        expect(validateEnv({ ...COMPLETO, PORT: '65535' }).PORT).toBe(65535);
        expect(validateEnv({ ...COMPLETO, PORT: '1' }).PORT).toBe(1);
        expect(() => validateEnv({ ...COMPLETO, PORT: '65536' })).toThrow(/PORT/);
        expect(() => validateEnv({ ...COMPLETO, PORT: '99999' })).toThrow(/PORT/);
        expect(() => validateEnv({ ...COMPLETO, PORT: '0' })).toThrow(/PORT/);
        expect(() => validateEnv({ ...COMPLETO, PORT: 'abc' })).toThrow(/PORT/);
    });

    it('falla si falta cualquier otra variable obligatoria', () => {
        const { SUPABASE_URL: _omitida, ...sinUrl } = COMPLETO;
        expect(() => validateEnv(sinUrl)).toThrow(/SUPABASE_URL/);
    });
});
