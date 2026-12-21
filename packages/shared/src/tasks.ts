import type { ISODateString } from './common.js';

export type TaskOrigin = 'assigned' | 'personal';

export type TaskStatus = 'pending' | 'started' | 'completed';

/** Contenido de apoyo de un paso: un enlace a una foto, un vídeo o un audio. */
export const SUBTASK_MEDIA_TYPES = ['image', 'video', 'audio'] as const;
export type SubtaskMediaType = (typeof SUBTASK_MEDIA_TYPES)[number];

export interface Subtask {
  id: string;
  position: number;
  title: string;
  description: string | null;
  pictogramId: string | null;
  /** Enlace https a la foto, el vídeo o el audio del paso. Va siempre junto a mediaType. */
  mediaUrl: string | null;
  mediaType: SubtaskMediaType | null;
  status: TaskStatus;
}

/** Paso de una tarea al crearla o reestructurarla; el orden es el de la lista. */
export interface SubtaskInput {
  title: string;
  description?: string;
  pictogramId?: string;
  /** Opcional, pero si viene uno de los dos tiene que venir el otro. */
  mediaUrl?: string;
  mediaType?: SubtaskMediaType;
}

export interface Task {
  id: string;
  studentId: string;
  /** Quién creó la tarea: solo esa persona puede modificarla o borrarla. */
  createdBy: string;
  title: string;
  description: string | null;
  /** Inicio de la tarea. */
  dueAt: ISODateString | null;
  /** Hora de fin; siempre posterior a dueAt. */
  endsAt: ISODateString | null;
  origin: TaskOrigin;
  status: TaskStatus;
  startedAt: ISODateString | null;
  completedAt: ISODateString | null;
  pictogramId: string | null;
  subtasks: Subtask[];
}

export interface AssignTaskRequest {
  studentIds: string[];
  title: string;
  description?: string;
  dueAt?: ISODateString;
  endsAt?: ISODateString;
  pictogramId?: string;
  subtasks?: SubtaskInput[];
}

/** POST /tasks. Sin studentId: tarea personal del propio alumno. */
export interface CreateTaskRequest {
  title: string;
  description?: string;
  dueAt?: ISODateString;
  endsAt?: ISODateString;
  studentId?: string;
  pictogramId?: string;
  subtasks?: SubtaskInput[];
}

/** PATCH /tasks/:id. Campo ausente: no se toca; null: se borra el valor. */
export interface UpdateTaskRequest {
  title?: string;
  description?: string | null;
  dueAt?: ISODateString | null;
  endsAt?: ISODateString | null;
  pictogramId?: string | null;
}

/** PUT /tasks/:id/subtasks. Secuencia completa: sustituye a la anterior. */
export interface SetSubtasksRequest {
  subtasks: SubtaskInput[];
}

export interface AssignTaskResponse {
  taskIds: string[];
}