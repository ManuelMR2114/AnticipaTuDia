import {
    Body,
    Controller,
    Get,
    HttpCode,
    Param,
    ParseUUIDPipe,
    Patch,
    Post,
    Req,
    UseGuards,
} from '@nestjs/common';
import type { SessionResponse, UserSummary } from '@agenda/shared';
import { Roles } from '../auth/guards/roles.decorator.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { SupabaseAuthGuard } from '../auth/guards/supabase-auth.guard.js';
import type { SupabaseUser } from '../auth/guards/supabase-user.js';
import { CreateUserDto } from './create-user.dto.js';
import { CreateUserService } from './create-user.service.js';
import { SetRoleDto } from './set-role.dto.js';
import { UsersAdminService } from './users-admin.service.js';
import { UsersService } from './users.service.js';

interface AuthedRequest {
    user: SupabaseUser;
}

/**
 * RolesGuard es fail-closed: un método sin @Roles (de método o de clase)
 * se deniega con 403, no queda abierto a cualquier usuario autenticado.
 */
@Controller('users')
@UseGuards(SupabaseAuthGuard, RolesGuard)
export class UsersController {
    constructor(
        private readonly users: UsersService,
        private readonly createUser: CreateUserService,
        private readonly admin: UsersAdminService,
    ) { }

    /** alta de usuarios. */
    @Post()
    @Roles('admin')
    create(@Body() dto: CreateUserDto): Promise<SessionResponse['user']> {
        return this.createUser.create(dto);
    }

    /** baja */
    @Patch(':id/deactivate')
    @Roles('admin')
    @HttpCode(204)
    deactivate(
        @Param('id', ParseUUIDPipe) id: string,
        @Req() req: AuthedRequest,
    ): Promise<void> {
        return this.admin.deactivate(id, req.user.sub);
    }

    /** asignar o cambiar el rol. */
    @Patch(':id/role')
    @Roles('admin')
    setRole(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: SetRoleDto,
        @Req() req: AuthedRequest,
    ): Promise<{ id: string; role: string }> {
        return this.admin.setRole(id, dto.role, req.user.sub);
    }

    /** listado de usuarios para el panel de administración. */
    @Get()
    @Roles('admin')
    findAll(): Promise<UserSummary[]> {
        return this.users.findAll();
    }


}
