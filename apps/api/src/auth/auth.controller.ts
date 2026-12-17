import {
    Body,
    Controller,
    Headers,
    HttpCode,
    HttpStatus,
    Post,
    UnauthorizedException,
    UseGuards,
} from '@nestjs/common';

import { Throttle } from '@nestjs/throttler';

import { AuthService } from './auth.service.js';
import { LoginDto } from './login.dto.js';
import { SupabaseAuthGuard } from './guards/supabase-auth.guard.js';
import { extraerBearer } from './guards/bearer-token.js';
import { StudentLoginDto } from './students-login.dto.js';
import { RefreshTokenDto } from './refresh-token.dto.js';

import type { SessionResponse } from '@agenda/shared';

@Controller('auth')
export class AuthController {

    constructor(
        private readonly auth: AuthService,
    ) { }

    // Login de personal, familia y administradores. Límites (common/throttlers.ts):
    // 60/min por cuenta y, aquí, 150/min por IP (un aula entera tras la misma IP).
    @Throttle({ default: { limit: 150, ttl: 60_000 } })
    @Post('login')
    @HttpCode(HttpStatus.OK)
    login(
        @Body() dto: LoginDto,
    ): Promise<SessionResponse> {
        return this.auth.loginStaff(
            dto.email,
            dto.password,
        );
    }

    // Este es login para estudiantes, usa un dto distinto porque recibe un id no un email
    @Throttle({ default: { limit: 150, ttl: 60_000 } })
    @Post('student/login')
    @HttpCode(200)
    loginStudent(@Body() dto: StudentLoginDto): Promise<SessionResponse> {
        return this.auth.loginStudent(dto.studentId, dto.password);
    }

    // Renovación de sesión usando el refresh token de Supabase.
    @Throttle({ default: { limit: 30, ttl: 60_000 } })
    @Post('refresh')
    @HttpCode(HttpStatus.OK)
    refresh(
        @Body() dto: RefreshTokenDto,
    ): Promise<SessionResponse> {
        return this.auth.refreshSession(dto.refreshToken);
    }

    // Cierre de sesión.
    @Post('logout')
    @UseGuards(SupabaseAuthGuard)
    @HttpCode(HttpStatus.NO_CONTENT)
    logout(
        @Headers('authorization') authorization?: string,
    ): Promise<void> {

        const token = extraerBearer(authorization);

        if (!token) {
            throw new UnauthorizedException(
                'Token no válido',
            );
        }

        return this.auth.logout(token);
    }
}
