import {
    Controller,
    Get,
    Param,
    ParseUUIDPipe,
    UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';

import { Classroom, ClassroomStudent } from '@agenda/shared';
import { Roles } from '../auth/guards/roles.decorator.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { SupabaseAuthGuard } from '../auth/guards/supabase-auth.guard.js';
import { ClassroomsService } from './aulas.service.js';

// Rutas públicas: solo las imprescindibles antes de iniciar sesión
// («Elige tu clase» y «¿Quién eres?» con el nombre recortado).
// El resto exige sesión: son datos de menores.
@Controller('classrooms')
export class ClassroomsController {
    constructor(
        private readonly classroomsService: ClassroomsService,
    ) { }

    @Get()
    async findAll() {
        return this.classroomsService.findAll();
    }

    //esta es la funcion para buscar la clase por estudiante
    @UseGuards(SupabaseAuthGuard, RolesGuard)
    @Roles('student', 'tutor', 'teacher', 'specialist', 'family', 'admin')
    @Get('student/:id')
    async findByStudent(@Param('id', ParseUUIDPipe) id: string): Promise<Classroom> {
        return this.classroomsService.findByStudent(id);
    }

    // Versión pública mínima para el login de alumnado: nombre recortado
    // (nombre + inicial) y método de acceso, nada más.
    @Throttle({ default: { limit: 60, ttl: 60_000 } })
    @Get(':id/login-students')
    async findForLogin(@Param('id', ParseUUIDPipe) id: string): Promise<ClassroomStudent[]> {
        return this.classroomsService.findForLogin(id);
    }

    //esta es la funcion para buscar los estudiantes de una clase (nombre completo)
    @UseGuards(SupabaseAuthGuard, RolesGuard)
    @Roles('tutor', 'teacher', 'specialist', 'admin')
    @Get(':id/students')
    async findByClass(@Param('id', ParseUUIDPipe) id: string): Promise<ClassroomStudent[]> {
        return this.classroomsService.findByClass(id);
    }
}
