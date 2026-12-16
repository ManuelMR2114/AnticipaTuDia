import { Module } from '@nestjs/common';
import { PreferencesController } from './preferencias.controller.js';
import { PreferencesService } from './preferencias.service.js';

@Module({
    controllers: [PreferencesController],
    providers: [PreferencesService],
})
export class PreferencesModule { }
