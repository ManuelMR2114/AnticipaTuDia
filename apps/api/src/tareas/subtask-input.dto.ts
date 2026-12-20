import {
    IsIn,
    IsNotEmpty,
    IsOptional,
    IsString,
    IsUrl,
    IsUUID,
    MaxLength,
    ValidateIf,
} from 'class-validator';
import { SUBTASK_MEDIA_TYPES, type SubtaskMediaType } from '@agenda/shared';

/** Hay contenido multimedia si viene el enlace o el tipo: entonces se exigen los dos. */
const tieneMultimedia = (paso: SubtaskInputDto) =>
    paso.mediaUrl !== undefined || paso.mediaType !== undefined;

/** HU-17: un paso de la tarea, tal como se crea o se sustituye. */
export class SubtaskInputDto {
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

    /** Enlace a la foto, el vídeo o el audio del paso. Solo https. */
    @ValidateIf(tieneMultimedia)
    @IsUrl({ protocols: ['https'], require_protocol: true })
    @MaxLength(2048)
    mediaUrl?: string;

    @ValidateIf(tieneMultimedia)
    @IsIn(SUBTASK_MEDIA_TYPES)
    mediaType?: SubtaskMediaType;
}
