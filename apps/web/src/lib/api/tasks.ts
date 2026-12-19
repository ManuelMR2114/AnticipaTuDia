import type {
  AssignTaskRequest,
  CreateTaskRequest,
  SetSubtasksRequest,
  SubtaskInput,
  UpdateTaskRequest,
} from '@agenda/shared';
import { apiFetch } from './client';

export function asignarTarea(token: string, cuerpo: AssignTaskRequest): Promise<Response> {
  return apiFetch('/tasks/assign', { method: 'POST', token, body: cuerpo });
}

export function listarAgenda(
  token: string,
  studentId: string,
  from?: string,
  to?: string,
): Promise<Response> {
  const params = new URLSearchParams({ studentId });
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  return apiFetch(`/tasks?${params.toString()}`, { token });
}

export function crearTarea(token: string, cuerpo: CreateTaskRequest): Promise<Response> {
  return apiFetch('/tasks', { method: 'POST', token, body: cuerpo });
}

export function modificarTarea(token: string, id: string, cambios: UpdateTaskRequest): Promise<Response> {
  return apiFetch(`/tasks/${encodeURIComponent(id)}`, { method: 'PATCH', token, body: cambios });
}

/** Sustituye la secuencia completa de pasos (solo si la tarea no ha empezado). */
export function fijarSubtareas(token: string, id: string, subtasks: SubtaskInput[]): Promise<Response> {
  const cuerpo: SetSubtasksRequest = { subtasks };
  return apiFetch(`/tasks/${encodeURIComponent(id)}/subtasks`, { method: 'PUT', token, body: cuerpo });
}

export function iniciarTarea(token: string, id: string): Promise<Response> {
  return apiFetch(`/tasks/${encodeURIComponent(id)}/start`, { method: 'POST', token });
}

export function completarTarea(token: string, id: string): Promise<Response> {
  return apiFetch(`/tasks/${encodeURIComponent(id)}/complete`, { method: 'POST', token });
}

export function eliminarTarea(token: string, id: string): Promise<Response> {
  return apiFetch(`/tasks/${encodeURIComponent(id)}`, { method: 'DELETE', token });
}
