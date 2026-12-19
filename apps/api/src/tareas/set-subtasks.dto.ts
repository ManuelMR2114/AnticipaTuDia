import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, ValidateNested } from 'class-validator';
import { SubtaskInputDto } from './subtask-input.dto.js';

/** HU-17: la secuencia COMPLETA de pasos (sustituye a la anterior). [] la vacía. */
export class SetSubtasksDto {
    @IsArray()
    @ArrayMaxSize(30)
    @ValidateNested({ each: true })
    @Type(() => SubtaskInputDto)
    subtasks!: SubtaskInputDto[];
}
