import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, UseGuards } from '@nestjs/common';
import type { AccessibilityPreferences } from '@agenda/shared';
import { AccessToken } from '../auth/guards/access-token.decorator.js';
import { Roles } from '../auth/guards/roles.decorator.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { SupabaseAuthGuard } from '../auth/guards/supabase-auth.guard.js';
import { PreferencesService } from './preferencias.service.js';
import { UpdatePreferencesDto } from './update-preferences.dto.js';

@Controller('accessibility-preferences')
@UseGuards(SupabaseAuthGuard, RolesGuard)
export class PreferencesController {
    constructor(private readonly preferences: PreferencesService) { }

    /** HU-60: el tutor lee las de su alumno; el alumno, las suyas. */
    @Get(':studentId')
    @Roles('tutor', 'student')
    findOne(
        @AccessToken() token: string,
        @Param('studentId', ParseUUIDPipe) studentId: string,
    ): Promise<AccessibilityPreferences> {
        return this.preferences.find(token, studentId);
    }

    /** HU-60: solo el tutor del alumno las modifica. */
    @Patch(':studentId')
    @Roles('tutor')
    update(
        @AccessToken() token: string,
        @Param('studentId', ParseUUIDPipe) studentId: string,
        @Body() dto: UpdatePreferencesDto,
    ): Promise<AccessibilityPreferences> {
        return this.preferences.update(token, studentId, dto);
    }
}
