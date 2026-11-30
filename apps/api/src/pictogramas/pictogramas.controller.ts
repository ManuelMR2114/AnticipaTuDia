import {
    Controller,
    Get,
    Param,
    ParseUUIDPipe,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';

import { PictogramsService } from './pictogramas.service.js';

import { Pictogram} from '@agenda/shared';

@Controller('pictograms')
export class PictogramsController {
    constructor(
        private readonly pictogramsService: PictogramsService,
    ) { }

    // Catálogo genérico: sin datos de menores, puede ser público.
    @Get()
    async findAll() {
        return this.pictogramsService.findAll();
    }

    // Pre-login: devuelve los pictogramas del alumno camuflados con
    // señuelos (ver PictogramsService.findByStudent).
    @Throttle({ default: { limit: 60, ttl: 60_000 } })
    @Get('student/:id')
    async findByStudent(@Param('id', ParseUUIDPipe) id: string) : Promise<Pictogram[]> {
        return this.pictogramsService.findByStudent(id);
    }
}
