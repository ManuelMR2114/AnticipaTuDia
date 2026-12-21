import {
    Body,
    Controller,
    Delete,
    Get,
    HttpCode,
    Param,
    ParseUUIDPipe,
    Patch,
    Post,
    UseGuards,
} from '@nestjs/common';
import type { TaskTemplate } from '@agenda/shared';
import { AccessToken } from '../auth/guards/access-token.decorator.js';
import { Roles } from '../auth/guards/roles.decorator.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { SupabaseAuthGuard } from '../auth/guards/supabase-auth.guard.js';
import { CreateTaskTemplateDto } from './create-template.dto.js';
import { TaskTemplatesService } from './plantillas.service.js';
import { UpdateTaskTemplateDto } from './update-template.dto.js';

/**
 * "Tareas guardadas": las tienen todos los adultos que crean tareas, no el
 * alumno ni el administrador. @Roles va en la clase y vale para todos los
 * métodos; la regla de "solo las tuyas" la aplica la RLS de task_templates.
 */
@Controller('task-templates')
@UseGuards(SupabaseAuthGuard, RolesGuard)
@Roles('tutor', 'teacher', 'specialist', 'family')
export class TaskTemplatesController {
    constructor(private readonly templates: TaskTemplatesService) { }

    @Get()
    list(@AccessToken() token: string): Promise<TaskTemplate[]> {
        return this.templates.list(token);
    }

    @Get(':id')
    findOne(
        @AccessToken() token: string,
        @Param('id', ParseUUIDPipe) id: string,
    ): Promise<TaskTemplate> {
        return this.templates.findOne(token, id);
    }

    @Post()
    create(
        @AccessToken() token: string,
        @Body() dto: CreateTaskTemplateDto,
    ): Promise<TaskTemplate> {
        return this.templates.create(token, dto);
    }

    @Patch(':id')
    update(
        @AccessToken() token: string,
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: UpdateTaskTemplateDto,
    ): Promise<TaskTemplate> {
        return this.templates.update(token, id, dto);
    }

    @Delete(':id')
    @HttpCode(204)
    remove(
        @AccessToken() token: string,
        @Param('id', ParseUUIDPipe) id: string,
    ): Promise<void> {
        return this.templates.remove(token, id);
    }
}
