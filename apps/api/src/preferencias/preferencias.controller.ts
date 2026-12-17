import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Req, UseGuards } from '@nestjs/common';
import type { AccessibilityPreferences } from '@agenda/shared';
import type { AuthedRequest } from '../auth/guards/authed-request.js';
import { Roles } from '../auth/guards/roles.decorator.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { SupabaseAuthGuard } from '../auth/guards/supabase-auth.guard.js';
import { PreferencesService } from './preferencias.service.js';
import { UpdatePreferencesDto } from './update-preferences.dto.js';

@Controller('profiles')
@UseGuards(SupabaseAuthGuard, RolesGuard)
export class PreferencesController {
    constructor(private readonly preferences: PreferencesService) { }

    /** HU-60: el tutor lee las de su alumno; el alumno, las suyas. */
    @Get(':studentId/accessibility-prefs')
    @Roles('tutor', 'student')
    findOne(
        @Req() request: AuthedRequest,
        @Param('studentId', ParseUUIDPipe) studentId: string,
    ): Promise<AccessibilityPreferences> {
        return this.preferences.find(request.user.sub, studentId);
    }

    /** HU-60: solo el tutor del alumno las modifica. */
    @Patch(':studentId/accessibility-prefs')
    @Roles('tutor')
    update(
        @Req() request: AuthedRequest,
        @Param('studentId', ParseUUIDPipe) studentId: string,
        @Body() dto: UpdatePreferencesDto,
    ): Promise<AccessibilityPreferences> {
        return this.preferences.update(request.user.sub, studentId, dto);
    }
}
