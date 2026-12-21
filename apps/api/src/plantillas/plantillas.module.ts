import { Module } from '@nestjs/common';
import { TaskTemplatesController } from './plantillas.controller.js';
import { TaskTemplatesService } from './plantillas.service.js';

@Module({
    controllers: [TaskTemplatesController],
    providers: [TaskTemplatesService],
})
export class TaskTemplatesModule { }
