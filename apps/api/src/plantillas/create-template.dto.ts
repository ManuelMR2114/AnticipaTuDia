import { Type } from 'class-transformer';
import {
    ArrayMaxSize,
    IsArray,
    IsNotEmpty,
    IsOptional,
    IsString,
    IsUUID,
    MaxLength,
    ValidateNested,
} from 'class-validator';
import { SubtaskInputDto } from '../tareas/subtask-input.dto.js';

/**
 * Tarea guardada nueva: el contenido de una tarea sin alumno ni fechas.
 * Mismos límites que TaskContentDto, y los pasos se validan igual que los de
 * una tarea (SubtaskInputDto), porque al asignarla se copian tal cual.
 */
export class CreateTaskTemplateDto {
    @IsString()
    @IsNotEmpty()
    @MaxLength(200)
    title!: string;

    @IsOptional()
    @IsString()
    @MaxLength(2000)
    description?: string;

    @IsOptional()
    @IsUUID()
    pictogramId?: string;

    /** Pasos de la tarea, EN ORDEN. */
    @IsOptional()
    @IsArray()
    @ArrayMaxSize(30)
    @ValidateNested({ each: true })
    @Type(() => SubtaskInputDto)
    steps?: SubtaskInputDto[];
}
