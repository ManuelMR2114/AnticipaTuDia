import { Injectable, Logger } from '@nestjs/common';
import type { AccessibilityPreferences, Font, Palette, TextSize } from '@agenda/shared';
import { dbFailure } from '../common/rpc-error.js';
import { SupabaseService } from '../supabase/supabase.service.js';
import type { UpdatePreferencesDto } from './update-preferences.dto.js';

// Lo que devuelven las dos funciones SQL
interface PreferencesRow {
    student_id: string;
    text_size: TextSize;
    font: Font;
    palette: Palette;
}

/**
 * HU-60. Las funciones SQL comprueban que quien llama es el tutor del alumno
 * (o el propio alumno, solo para leer). Aquí no se repite esa regla.
 */
@Injectable()
export class PreferencesService {
    private readonly logger = new Logger(PreferencesService.name);

    constructor(private readonly supabase: SupabaseService) { }

    /** Si el alumno no tiene nada guardado, la función devuelve los valores por defecto. */
    async find(token: string, studentId: string): Promise<AccessibilityPreferences> {
        const { data, error } = await this.supabase
            .createUserClient(token)
            .rpc('get_accessibility_preferences', { p_student_id: studentId });

        if (error) throw dbFailure(error, this.logger, 'get_accessibility_preferences');
        return this.mapear(data as PreferencesRow);
    }

    async update(
        token: string,
        studentId: string,
        dto: UpdatePreferencesDto,
    ): Promise<AccessibilityPreferences> {
        const { data, error } = await this.supabase
            .createUserClient(token)
            .rpc('set_accessibility_preferences', {
                p_student_id: studentId,
                // null = no modificar ese campo
                p_text_size: dto.textSize ?? null,
                p_font: dto.font ?? null,
                p_palette: dto.palette ?? null,
            });

        if (error) throw dbFailure(error, this.logger, 'set_accessibility_preferences');
        return this.mapear(data as PreferencesRow);
    }

    private mapear(fila: PreferencesRow): AccessibilityPreferences {
        return {
            studentId: fila.student_id,
            textSize: fila.text_size,
            font: fila.font,
            palette: fila.palette,
        };
    }
}
