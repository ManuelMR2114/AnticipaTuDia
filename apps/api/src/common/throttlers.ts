import type { ExecutionContext } from '@nestjs/common';
import type { ThrottlerOptions } from '@nestjs/throttler';
import { rastrearPorCuenta } from '../auth/login-tracker.js';

const RUTA_LOGIN = /\/auth\/(student\/)?login\/?(\?.*)?$/;

function noEsLogin(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<{ originalUrl?: string; url?: string }>();
    return !RUTA_LOGIN.test(req.originalUrl ?? req.url ?? '');
}

/**
 * Límites de peticiones de la API (los usan AppModule y los tests).
 *  - default: techo global por IP. Generoso: endurecer antes de producción.
 *  - cuenta: solo en los login, por cuenta (ver login-tracker.ts). Así un aula
 *    que comparte IP no se bloquea entre sí, y una cuenta concreta sigue
 *    protegida aunque el atacante cambie de IP.
 * Los login llevan además su propio techo por IP (@Throttle en AuthController)
 * para que no se puedan probar credenciales contra muchas cuentas a la vez.
 */
export const THROTTLERS: ThrottlerOptions[] = [
    { name: 'default', ttl: 60_000, limit: 300 },
    { name: 'cuenta', ttl: 60_000, limit: 60, getTracker: rastrearPorCuenta, skipIf: noEsLogin },
];
