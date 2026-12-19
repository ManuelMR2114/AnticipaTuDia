import { Type } from 'class-transformer';
import {
    ArrayMaxSize,
    IsArray,
    IsISO8601,
    IsNotEmpty,
    IsOptional,
    IsString,
    IsUUID,
    MaxLength,
    ValidateNested,
} from 'class-validator';
import { SubtaskInputDto } from './subtask-input.dto.js';

/**
 * Contenido común de una tarea nueva. Los límites de longitud son del API (la base de
 * datos no los impone): ajústalos si el frontend necesita otros.
 */
export class TaskContentDto {
    @IsString()
    @IsNotEmpty()
    @MaxLength(200)
    title!: string;

    @IsOptional()
    @IsString()
    @MaxLength(2000)
    description?: string;

    /** Fecha y hora límite, ISO 8601 (p. ej. 2026-11-12T10:00:00Z). */
    @IsOptional()
    @IsISO8601()
    dueAt?: string;

    /** Hora de fin, ISO 8601. La base de datos exige que sea posterior a dueAt. */
    @IsOptional()
    @IsISO8601()
    endsAt?: string;

    @IsOptional()
    @IsUUID()
    pictogramId?: string;

    /** HU-17: pasos de la tarea, EN ORDEN. */
    @IsOptional()
    @IsArray()
    @ArrayMaxSize(30)
    @ValidateNested({ each: true })
    @Type(() => SubtaskInputDto)
    subtasks?: SubtaskInputDto[];
}
