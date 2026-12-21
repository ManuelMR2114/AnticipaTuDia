import { Type } from 'class-transformer';
import {
    ArrayMaxSize,
    IsArray,
    IsNotEmpty,
    IsString,
    IsUUID,
    MaxLength,
    ValidateIf,
    ValidateNested,
} from 'class-validator';
import { SubtaskInputDto } from '../tareas/subtask-input.dto.js';

/**
 * Parche de una tarea guardada. Misma semántica que UpdateTaskDto:
 *  - campo ausente      -> no se toca
 *  - description: null  -> se borra la descripción
 *  - pictogramId: null  -> se quita el pictograma
 *  - title: null        -> error (el título es obligatorio)
 *  - steps              -> lista COMPLETA de pasos ([] la vacía; null es error)
 */
export class UpdateTaskTemplateDto {
    @ValidateIf((_objeto, valor) => valor !== undefined)
    @IsString()
    @IsNotEmpty()
    @MaxLength(200)
    title?: string;

    @ValidateIf((_objeto, valor) => valor !== undefined && valor !== null)
    @IsString()
    @MaxLength(2000)
    description?: string | null;

    @ValidateIf((_objeto, valor) => valor !== undefined && valor !== null)
    @IsUUID()
    pictogramId?: string | null;

    @ValidateIf((_objeto, valor) => valor !== undefined)
    @IsArray()
    @ArrayMaxSize(30)
    @ValidateNested({ each: true })
    @Type(() => SubtaskInputDto)
    steps?: SubtaskInputDto[];
}
