import { Module } from '@nestjs/common';
import { StudentLinksController } from './vinculos.controller.js';
import { StudentLinksService } from './vinculos.service.js';

@Module({
    controllers: [StudentLinksController],
    providers: [StudentLinksService],
})
export class StudentLinksModule { }
