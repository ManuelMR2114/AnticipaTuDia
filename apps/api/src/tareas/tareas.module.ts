import { Module } from '@nestjs/common';
import { TasksController } from './tareas.controller.js';
import { TasksService } from './tareas.service.js';

@Module({
    controllers: [TasksController],
    providers: [TasksService],
})
export class TasksModule { }
