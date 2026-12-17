import { ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import {
    FONTS,
    PALETTES,
    TEXT_SIZES,
    type AccessibilityPreferences,
} from '@agenda/shared';
import { dbFailure } from '../common/rpc-error.js';
import { SupabaseService } from '../supabase/supabase.service.js';
import type { UpdatePreferencesDto } from './update-preferences.dto.js';

/** Contenido de la columna jsonb profiles.accessibility_prefs. Puede tener más claves. */
type PrefsJson = Record<string, unknown>;

/** Devuelve el valor guardado si es uno de los permitidos; si no, el valor por defecto. */
function valorValido<T extends string>(valor: unknown, permitidos: readonly T[], porDefecto: T): T {
    return permitidos.find((permitido) => permitido === valor) ?? porDefecto;
}

/**
 * HU-60. Las preferencias se guardan en profiles.accessibility_prefs (jsonb).
 *
 * Se usa el cliente admin, que salta la RLS, así que el permiso se comprueba
 * aquí SIEMPRE antes de leer o escribir: el propio alumno (solo lectura, lo
 * limita @Roles en el controlador) o un tutor vinculado a él.
 */
@Injectable()
export class PreferencesService {
    private readonly logger = new Logger(PreferencesService.name);

    constructor(private readonly supabase: SupabaseService) { }

    async find(userId: string, studentId: string): Promise<AccessibilityPreferences> {
        await this.comprobarAcceso(userId, studentId);
        return this.mapear(studentId, await this.leer(studentId));
    }

    /** Solo cambia los campos recibidos; conserva el resto del JSON. */
    async update(
        userId: string,
        studentId: string,
        dto: UpdatePreferencesDto,
    ): Promise<AccessibilityPreferences> {
        await this.comprobarAcceso(userId, studentId);

        const prefs: PrefsJson = { ...(await this.leer(studentId)) };
        if (dto.textSize !== undefined) prefs.text_size = dto.textSize;
        if (dto.font !== undefined) prefs.font = dto.font;
        if (dto.palette !== undefined) prefs.palette = dto.palette;

        const { error } = await this.supabase.admin
            .from('profiles')
            .update({ accessibility_prefs: prefs })
            .eq('id', studentId);

        if (error) throw dbFailure(error, this.logger, 'profiles/update-accessibility-prefs');
        return this.mapear(studentId, prefs);
    }

    private async comprobarAcceso(userId: string, studentId: string): Promise<void> {
        if (userId === studentId) return;

        const { data, error } = await this.supabase.admin
            .from('student_links')
            .select('id')
            .eq('student_id', studentId)
            .eq('linked_user_id', userId)
            .eq('relation', 'tutor')
            .limit(1);

        if (error) throw dbFailure(error, this.logger, 'student_links/select');
        if (!data || data.length === 0) {
            throw new ForbiddenException('No tienes acceso a este alumno');
        }
    }

    private async leer(studentId: string): Promise<PrefsJson> {
        const { data, error } = await this.supabase.admin
            .from('profiles')
            .select('accessibility_prefs')
            .eq('id', studentId)
            .eq('role', 'student')
            .maybeSingle<{ accessibility_prefs: PrefsJson | null }>();

        if (error) throw dbFailure(error, this.logger, 'profiles/select-accessibility-prefs');
        if (!data) throw new NotFoundException('Alumno no encontrado');
        return data.accessibility_prefs ?? {};
    }

    private mapear(studentId: string, prefs: PrefsJson): AccessibilityPreferences {
        return {
            studentId,
            textSize: valorValido(prefs.text_size, TEXT_SIZES, 'normal'),
            font: valorValido(prefs.font, FONTS, 'sansation'),
            palette: valorValido(prefs.palette, PALETTES, 'suave'),
        };
    }
}
