import { ForbiddenException, ServiceUnavailableException, ValidationPipe } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { SupabaseService } from '../supabase/supabase.service.js';
import { PreferencesService } from './preferencias.service.js';
import { UpdatePreferencesDto } from './update-preferences.dto.js';

/** Cliente admin simulado: apunta los filtros y lo que se escribe en profiles. */
function preparar(opciones: { vinculos?: unknown[]; perfil?: unknown; errorUpdate?: unknown } = {}) {
    const { vinculos = [{ id: 'link-1' }], perfil = { accessibility_prefs: {} }, errorUpdate = null } = opciones;
    const filtros: unknown[][] = [];
    const update = vi.fn();
    const from = vi.fn((tabla: string) => {
        const query = {
            select: () => query,
            eq: (columna: string, valor: unknown) => {
                filtros.push([tabla, columna, valor]);
                return query;
            },
            limit: () => Promise.resolve({ data: vinculos, error: null }),
            maybeSingle: () => Promise.resolve({ data: perfil, error: null }),
            update: (fila: unknown) => {
                update(fila);
                return {
                    eq: (columna: string, valor: unknown) => {
                        filtros.push([`${tabla}/update`, columna, valor]);
                        return Promise.resolve({ error: errorUpdate });
                    },
                };
            },
        };
        return query;
    });
    const supabase = { admin: { from } } as unknown as SupabaseService;
    return { service: new PreferencesService(supabase), from, update, filtros };
}

describe('PreferencesService', () => {
    it('find lee profiles.accessibility_prefs y comprueba que es su tutor', async () => {
        const { service, filtros } = preparar({
            perfil: { accessibility_prefs: { text_size: 'grande', font: 'noto-sans', palette: 'intensa' } },
        });
        await expect(service.find('tutor-1', 'alumno-1')).resolves.toEqual({
            studentId: 'alumno-1',
            textSize: 'grande',
            font: 'noto-sans',
            palette: 'intensa',
        });
        expect(filtros).toEqual(
            expect.arrayContaining([
                ['student_links', 'student_id', 'alumno-1'],
                ['student_links', 'linked_user_id', 'tutor-1'],
                ['student_links', 'relation', 'tutor'],
                ['profiles', 'id', 'alumno-1'],
            ]),
        );
    });

    it.each([{}, null, { text_size: 'enorme', font: 3 }])(
        'con el JSON %j devuelve los valores por defecto',
        async (accessibility_prefs) => {
            const { service } = preparar({ perfil: { accessibility_prefs } });
            await expect(service.find('tutor-1', 'alumno-1')).resolves.toEqual({
                studentId: 'alumno-1',
                textSize: 'normal',
                font: 'sansation',
                palette: 'suave',
            });
        },
    );

    it('update cambia solo lo recibido y conserva el resto del JSON', async () => {
        const { service, update, filtros } = preparar({
            perfil: { accessibility_prefs: { audio: true, font: 'noto-sans' } },
        });
        await expect(service.update('tutor-1', 'alumno-1', { textSize: 'grande' })).resolves.toMatchObject({
            textSize: 'grande',
            font: 'noto-sans',
        });
        expect(update).toHaveBeenCalledExactlyOnceWith({
            accessibility_prefs: { audio: true, font: 'noto-sans', text_size: 'grande' },
        });
        expect(filtros).toContainEqual(['profiles/update', 'id', 'alumno-1']);
    });

    it('un alumno ajeno da 403 y no se toca profiles', async () => {
        const { service, from } = preparar({ vinculos: [] });
        await expect(service.find('tutor-1', 'ajeno')).rejects.toThrow(ForbiddenException);
        await expect(service.update('tutor-1', 'ajeno', { font: 'noto-sans' })).rejects.toThrow(
            ForbiddenException,
        );
        expect(from).not.toHaveBeenCalledWith('profiles');
    });

    it('el alumno lee las suyas sin necesitar vínculo', async () => {
        const { service, from } = preparar({ vinculos: [] });
        await expect(service.find('alumno-1', 'alumno-1')).resolves.toMatchObject({ textSize: 'normal' });
        expect(from).not.toHaveBeenCalledWith('student_links');
    });

    it('si falla el guardado devuelve 503', async () => {
        const { service } = preparar({ errorUpdate: { code: 'XX000', message: 'fallo' } });
        await expect(service.update('tutor-1', 'alumno-1', { palette: 'intensa' })).rejects.toThrow(
            ServiceUnavailableException,
        );
    });
    /*HU 62: Hacemos el test para el correcto cambio del tipo de letra */
    it('update guarda la fuente y conserva el resto del JSON', async () => {
        const { service, update } = preparar({
            perfil: { accessibility_prefs: { audio: true, text_size: 'grande' } },
        });
        await expect(service.update('tutor-1', 'alumno-1', { font: 'noto-sans' })).resolves.toMatchObject({
            font: 'noto-sans',
            textSize: 'grande',
        });
        expect(update).toHaveBeenCalledExactlyOnceWith({
            accessibility_prefs: { audio: true, text_size: 'grande', font: 'noto-sans' },
        });
    });
});

describe('UpdatePreferencesDto', () => {
    const pipe = new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true });
    const validar = (cuerpo: unknown) =>
        pipe.transform(cuerpo, { type: 'body', metatype: UpdatePreferencesDto });

    it('acepta un cambio parcial', async () => {
        await expect(validar({ palette: 'intensa' })).resolves.toEqual({ palette: 'intensa' });
    });

    it.each([{ textSize: 'enorme' }, { font: null }, { palette: '' }, { studentId: 'otro' }])(
        'rechaza %j',
        async (cuerpo) => {
            await expect(validar(cuerpo)).rejects.toThrow();
        },
    );
});
