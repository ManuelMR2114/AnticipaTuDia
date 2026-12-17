import type { ISODateString } from './common.js';

export type TaskOrigin = 'assigned' | 'personal';

export type TaskStatus = 'pending' | 'started' | 'completed';

export interface Subtask {
  id: string;
  position: number;
  title: string;
  status: TaskStatus;
}

export interface Task {
  id: string;
  studentId: string;
  title: string;
  description: string | null;
  dueAt: ISODateString | null;
  origin: TaskOrigin;
  status: TaskStatus;
  startedAt: ISODateString | null;
  completedAt: ISODateString | null;
  subtasks: Subtask[];
}

export interface AssignTaskRequest {
  studentIds: string[];
  title: string;
  description?: string;
  dueAt?: ISODateString;
  subtasks?: string[];
}

/** POST /tasks. Sin studentId: tarea personal del propio alumno. */
export interface CreateTaskRequest {
  title: string;
  description?: string;
  dueAt?: ISODateString;
  studentId?: string;
  subtasks?: string[];
}

/** PATCH /tasks/:id. Campo ausente: no se toca; null: se borra el valor. */
export interface UpdateTaskRequest {
  title?: string;
  description?: string | null;
  dueAt?: ISODateString | null;
}

export interface AssignTaskResponse {
  taskIds: string[];
}