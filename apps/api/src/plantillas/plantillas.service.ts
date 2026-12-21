import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import type { SubtaskInput, SubtaskMediaType, TaskTemplate } from '@agenda/shared';
import { dbFailure } from '../common/rpc-error.js';
import { SupabaseService } from '../supabase/supabase.service.js';
import type { CreateTaskTemplateDto } from './create-template.dto.js';
import type { UpdateTaskTemplateDto } from './update-template.dto.js';

/** Un paso tal como se guarda en task_templates.steps (mismo formato que p_subtasks de create_task). */
interface StepJson {
    title: string;
    description: string | null;
    pictogram_id: string | null;
    media_url: string | null;
    media_type: SubtaskMediaType | null;
}

/** Fila de task_templates tal como la devuelve Supabase (snake_case). */
interface TemplateRow {
    id: string;
    title: string;
    description: string | null;
    pictogram_id: string | null;
    steps: StepJson[] | null;
    created_at: string;
    updated_at: string;
}

const COLUMNAS = 'id, title, description, pictogram_id, steps, created_at, updated_at';

const MENSAJE_NO_EXISTE = 'La tarea guardada no existe o no es tuya';

/** Paso del contrato -> formato guardado. Igual que toSubtaskParam de TasksService. */
const aStepJson = (paso: SubtaskInput): StepJson => ({
    title: paso.title.trim(),
    description: paso.description?.trim() || null,
    pictogram_id: paso.pictogramId ?? null,
    media_url: paso.mediaUrl ?? null,
    media_type: paso.mediaType ?? null,
});

/** Formato guardado -> paso del contrato, listo para reenviarlo al crear o asignar la tarea. */
const aPaso = (paso: StepJson): SubtaskInput => ({
    title: paso.title,
    ...(paso.description ? { description: paso.description } : {}),
    ...(paso.pictogram_id ? { pictogramId: paso.pictogram_id } : {}),
    // El enlace y su tipo van siempre juntos (la API de tareas rechaza uno sin el otro).
    ...(paso.media_url && paso.media_type
        ? { mediaUrl: paso.media_url, mediaType: paso.media_type }
        : {}),
});

const aPlantilla = (fila: TemplateRow): TaskTemplate => ({
    id: fila.id,
    title: fila.title,
    description: fila.description,
    pictogramId: fila.pictogram_id,
    steps: (fila.steps ?? []).map(aPaso),
    createdAt: fila.created_at,
    updatedAt: fila.updated_at,
});

/**
 * Tareas guardadas (plantillas) de cada adulto.
 *
 * Usa el cliente "en nombre del usuario": la RLS de task_templates
 * (task_templates_owner) limita cada operación a las plantillas del propio
 * usuario, y created_by lo pone la base de datos (default auth.uid()).
 * Una plantilla de otro adulto se comporta como si no existiera (404).
 *
 * Asignar una plantilla NO pasa por aquí: el frontend copia su contenido a
 * POST /tasks o POST /tasks/assign, como cualquier tarea.
 */
@Injectable()
export class TaskTemplatesService {
    private readonly logger = new Logger(TaskTemplatesService.name);

    constructor(private readonly supabase: SupabaseService) { }

    private db(token: string) {
        return this.supabase.createUserClient(token);
    }

    /** Las tareas guardadas del usuario, la última modificada primero. */
    async list(token: string): Promise<TaskTemplate[]> {
        const { data, error } = await this.db(token)
            .from('task_templates')
            .select(COLUMNAS)
            .order('updated_at', { ascending: false });
        if (error) throw dbFailure(error, this.logger, 'task_templates/select');

        return (await this.sinPictogramasBorrados((data ?? []) as TemplateRow[])).map(aPlantilla);
    }

    async findOne(token: string, id: string): Promise<TaskTemplate> {
        const { data, error } = await this.db(token)
            .from('task_templates')
            .select(COLUMNAS)
            .eq('id', id)
            .maybeSingle<TemplateRow>();
        if (error) throw dbFailure(error, this.logger, 'task_templates/select-one');
        if (!data) throw new NotFoundException(MENSAJE_NO_EXISTE);

        const [fila] = await this.sinPictogramasBorrados([data]);
        return aPlantilla(fila);
    }

    /**
     * Los pictogramas de los pasos van dentro del JSON steps, sin clave foránea:
     * si se borra uno del catálogo, la plantilla se quedaría apuntando a él y al
     * asignarla create_task fallaría. Se quitan al leerla (el paso se queda sin
     * pictograma), igual que hace on delete set null con el de la tarea.
     */
    private async sinPictogramasBorrados(filas: TemplateRow[]): Promise<TemplateRow[]> {
        const ids = [
            ...new Set(filas.flatMap((f) => (f.steps ?? []).map((s) => s.pictogram_id).filter((id): id is string => !!id))),
        ];
        if (ids.length === 0) return filas;

        // Con el cliente admin: solo se comprueba qué ids existen en el catálogo
        const { data, error } = await this.supabase.admin.from('pictograms').select('id').in('id', ids);
        if (error) throw dbFailure(error, this.logger, 'pictograms/exists');

        const existen = new Set(((data ?? []) as { id: string }[]).map((p) => p.id));
        if (existen.size === ids.length) return filas;
        return filas.map((f) => ({
            ...f,
            steps: (f.steps ?? []).map((s) =>
                s.pictogram_id && !existen.has(s.pictogram_id) ? { ...s, pictogram_id: null } : s,
            ),
        }));
    }

    async create(token: string, dto: CreateTaskTemplateDto): Promise<TaskTemplate> {
        const { data, error } = await this.db(token)
            .from('task_templates')
            .insert({
                title: dto.title.trim(),
                description: dto.description?.trim() || null,
                pictogram_id: dto.pictogramId ?? null,
                steps: (dto.steps ?? []).map(aStepJson),
            })
            .select(COLUMNAS)
            .single<TemplateRow>();
        if (error) throw dbFailure(error, this.logger, 'task_templates/insert');

        return aPlantilla(data);
    }

    /** Solo cambia los campos recibidos; null borra descripción o pictograma. */
    async update(token: string, id: string, dto: UpdateTaskTemplateDto): Promise<TaskTemplate> {
        const parche: Record<string, unknown> = {};
        if (dto.title !== undefined) parche.title = dto.title.trim();
        if (dto.description !== undefined) parche.description = dto.description?.trim() || null;
        if (dto.pictogramId !== undefined) parche.pictogram_id = dto.pictogramId;
        if (dto.steps !== undefined) parche.steps = dto.steps.map(aStepJson);

        if (Object.keys(parche).length === 0) {
            throw new BadRequestException('No hay nada que modificar');
        }

        const { data, error } = await this.db(token)
            .from('task_templates')
            .update(parche)
            .eq('id', id)
            .select(COLUMNAS)
            .maybeSingle<TemplateRow>();
        if (error) throw dbFailure(error, this.logger, 'task_templates/update');
        // La RLS oculta las de otros: 0 filas actualizadas = no existe o no es tuya.
        if (!data) throw new NotFoundException(MENSAJE_NO_EXISTE);

        return aPlantilla(data);
    }

    /** Borrar una tarea guardada no afecta a las tareas que ya se asignaron con ella. */
    async remove(token: string, id: string): Promise<void> {
        const { data, error } = await this.db(token)
            .from('task_templates')
            .delete()
            .eq('id', id)
            .select('id');
        if (error) throw dbFailure(error, this.logger, 'task_templates/delete');
        if (!data || data.length === 0) throw new NotFoundException(MENSAJE_NO_EXISTE);
    }
}
