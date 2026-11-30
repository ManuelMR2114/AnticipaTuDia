import { Module } from '@nestjs/common';
import { CreateUserService } from './create-user.service.js';
import { UserProfilesService } from './user-profiles.service.js';
import { UsersAdminService } from './users-admin.service.js';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';

@Module({
    controllers: [UsersController],
    providers: [UsersService, CreateUserService, UsersAdminService, UserProfilesService],
})
export class UsersModule { }
