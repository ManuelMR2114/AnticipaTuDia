export interface EnvVars {
    SUPABASE_URL: string;
    SUPABASE_ANON_KEY: string;
    SUPABASE_SERVICE_ROLE_KEY: string;
    PASSWORD_PEPPER: string;
    CORS_ORIGIN: string;
    PORT: number;
}

const CORS_ORIGIN_POR_DEFECTO = 'http://localhost:5173';

const REQUIRED = [
    'SUPABASE_URL',
    'SUPABASE_ANON_KEY',
    'SUPABASE_SERVICE_ROLE_KEY',
    'PASSWORD_PEPPER',
] as const;

/** El pepper alimenta el HMAC de las credenciales de los alumnos: debe ser largo. */
const PEPPER_MIN_LENGTH = 32;

export function validateEnv(config: Record<string, unknown>): EnvVars {
    const missing = REQUIRED.filter((key) => {
        const value = config[key];
        return typeof value !== 'string' || value.trim() === '';
    });
    if (missing.length > 0) {
        throw new Error(`Faltan variables de entorno: ${missing.join(', ')}`);
    }

    const url = (config.SUPABASE_URL as string).replace(/\/+$/, '');
    try {
        new URL(url);
    } catch {
        throw new Error('SUPABASE_URL no es una URL válida');
    }
    // supabase-js espera la URL del proyecto; con sufijo construiría
    // rutas como /rest/v1/auth/v1/...
    if (/\/(rest|auth)\/v1$/.test(url)) {
        throw new Error(
            'SUPABASE_URL debe ser la URL del proyecto, sin sufijo /rest/v1/ ni /auth/v1/',
        );
    }

    const corsOrigin =
        typeof config.CORS_ORIGIN === 'string' && config.CORS_ORIGIN.trim() !== ''
            ? config.CORS_ORIGIN.trim()
            : CORS_ORIGIN_POR_DEFECTO;
    for (const origen of corsOrigin.split(',')) {
        try {
            new URL(origen.trim());
        } catch {
            throw new Error(`CORS_ORIGIN contiene un origen no válido: ${origen.trim()}`);
        }
    }

    const pepper = config.PASSWORD_PEPPER as string;
    if (pepper.length < PEPPER_MIN_LENGTH) {
        throw new Error(`PASSWORD_PEPPER debe tener al menos ${PEPPER_MIN_LENGTH} caracteres`);
    }

    const port = config.PORT === undefined || config.PORT === '' ? 3000 : Number(config.PORT);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error('PORT debe ser un entero entre 1 y 65535');
    }

    return {
        SUPABASE_URL: url,
        SUPABASE_ANON_KEY: config.SUPABASE_ANON_KEY as string,
        SUPABASE_SERVICE_ROLE_KEY: config.SUPABASE_SERVICE_ROLE_KEY as string,
        PASSWORD_PEPPER: pepper,
        CORS_ORIGIN: corsOrigin,
        PORT: port,
    };
}