import {
    BadRequestException,
    ConflictException,
    ForbiddenException,
    NotFoundException,
    ServiceUnavailableException,
    type Logger,
} from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { dbFailure, serviceFailure } from './rpc-error.js';

function loggerFalso() {
    const errorMock = vi.fn();
    const logger = { error: errorMock } as unknown as Logger;
    return { logger, errorMock };
}

describe('dbFailure', () => {
    it('traduce un duplicado (23505) a 409 sin filtrar el mensaje de BD', () => {
        const err = dbFailure(
            { code: '23505', message: 'duplicate key value violates unique constraint "profiles_pkey"' },
            loggerFalso().logger,
            'profiles/upsert',
        );
        expect(err).toBeInstanceOf(ConflictException);
        expect(err.message).toBe('El registro ya existe');
    });

    it('traduce FK/check (23503) a 400 y no-encontrado (P0002) a 404', () => {
        expect(dbFailure({ code: '23503', message: 'fk' }, loggerFalso().logger, 'x')).toBeInstanceOf(BadRequestException);
        expect(dbFailure({ code: 'P0002', message: 'no' }, loggerFalso().logger, 'x')).toBeInstanceOf(NotFoundException);
    });

    it('un P0001 de permisos es 403 y uno de negocio es 400, con su mensaje', () => {
        expect(
            dbFailure({ code: 'P0001', message: 'No tienes permiso para esto' }, loggerFalso().logger, 'x'),
        ).toBeInstanceOf(ForbiddenException);
        const negocio = dbFailure({ code: 'P0001', message: 'La tarea ya está completada' }, loggerFalso().logger, 'x');
        expect(negocio).toBeInstanceOf(BadRequestException);
        expect(negocio.message).toBe('La tarea ya está completada');
    });

    it('un error desconocido es 503 genérico, se registra y no filtra detalle', () => {
        const { logger, errorMock } = loggerFalso();
        const err = dbFailure({ code: 'XX000', message: 'detalle interno de postgres' }, logger, 'op/secreta');
        expect(err).toBeInstanceOf(ServiceUnavailableException);
        expect(err.message).toBe('Servicio no disponible');
        expect(errorMock).toHaveBeenCalledWith(expect.stringContaining('detalle interno de postgres'));
    });
});

describe('serviceFailure', () => {
    it('siempre es 503 genérico y registra el detalle', () => {
        const { logger, errorMock } = loggerFalso();
        const err = serviceFailure(new Error('Auth caído: timeout interno'), logger, 'auth/sign-in');
        expect(err).toBeInstanceOf(ServiceUnavailableException);
        expect(err.message).toBe('Servicio no disponible');
        expect(errorMock).toHaveBeenCalledWith(expect.stringContaining('timeout interno'));
    });

    it('acepta errores con forma de objeto (Supabase Auth) y valores raros', () => {
        expect(serviceFailure({ message: 'boom' }, loggerFalso().logger, 'x').message).toBe('Servicio no disponible');
        expect(serviceFailure(undefined, loggerFalso().logger, 'x')).toBeInstanceOf(ServiceUnavailableException);
        expect(serviceFailure('texto plano', loggerFalso().logger, 'x')).toBeInstanceOf(ServiceUnavailableException);
    });
});
