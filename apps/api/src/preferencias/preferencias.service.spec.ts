import { ForbiddenException, ValidationPipe } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { SupabaseService } from '../supabase/supabase.service.js';
import { PreferencesService } from './preferencias.service.js';
import { UpdatePreferencesDto } from './update-preferences.dto.js';

const FILA = { student_id: 'alumno-1', text_size: 'grande', font: 'noto-sans', palette: 'suave' };

function preparar(respuesta: { data?: unknown; error?: unknown }) {
    const rpc = vi.fn().mockResolvedValue({ data: null, error: null, ...respuesta });
    const createUserClient = vi.fn().mockReturnValue({ rpc });
    const supabase = { createUserClient } as unknown as SupabaseService;
    return { service: new PreferencesService(supabase), rpc, createUserClient };
}

describe('PreferencesService', () => {
    it('find lee en nombre del usuario y mapea la fila', async () => {
        const { service, rpc, createUserClient } = preparar({ data: FILA });

        await expect(service.find('tok', 'alumno-1')).resolves.toEqual({
            studentId: 'alumno-1',
            textSize: 'grande',
            font: 'noto-sans',
            palette: 'suave',
        });
        expect(createUserClient).toHaveBeenCalledWith('tok');
        expect(rpc).toHaveBeenCalledWith('get_accessibility_preferences', { p_student_id: 'alumno-1' });
    });

    it('update manda null en los campos que no se modifican', async () => {
        const { service, rpc } = preparar({ data: FILA });
        await service.update('tok', 'alumno-1', { textSize: 'grande' });
        expect(rpc).toHaveBeenCalledWith('set_accessibility_preferences', {
            p_student_id: 'alumno-1',
            p_text_size: 'grande',
            p_font: null,
            p_palette: null,
        });
    });

    it('un alumno ajeno se traduce a 403', async () => {
        const error = { code: 'P0001', message: 'No tienes acceso a este alumno' };
        const { service } = preparar({ error });
        await expect(service.find('tok', 'ajeno')).rejects.toThrow(ForbiddenException);
        await expect(service.update('tok', 'ajeno', {})).rejects.toThrow(ForbiddenException);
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
