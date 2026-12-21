import type { ISODateString } from './common.js';
import type { SubtaskInput } from './tasks.js';

/**
 * "Tareas guardadas": el contenido de una tarea (qué es), sin alumno ni fechas.
 * Cada adulto solo ve las suyas. Al asignarla, su contenido se copia a una tarea
 * normal (POST /tasks o POST /tasks/assign): editarla después no cambia las ya asignadas.
 */
export interface TaskTemplate {
  id: string;
  title: string;
  description: string | null;
  pictogramId: string | null;
  /** Pasos en orden, en el mismo formato con el que se crean las tareas. */
  steps: SubtaskInput[];
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

/** POST /task-templates */
export interface CreateTaskTemplateRequest {
  title: string;
  description?: string;
  pictogramId?: string;
  steps?: SubtaskInput[];
}

/** PATCH /task-templates/:id. Campo ausente: no se toca; null: se borra el valor. steps: lista completa ([] la vacía). */
export interface UpdateTaskTemplateRequest {
  title?: string;
  description?: string | null;
  pictogramId?: string | null;
  steps?: SubtaskInput[];
}
