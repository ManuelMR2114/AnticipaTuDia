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

    it('falla si falta cualquier otra variable obligatoria', () => {
        const { SUPABASE_URL: _omitida, ...sinUrl } = COMPLETO;
        expect(() => validateEnv(sinUrl)).toThrow(/SUPABASE_URL/);
    });
});
