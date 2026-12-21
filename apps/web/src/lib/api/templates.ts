import type { CreateTaskTemplateRequest, UpdateTaskTemplateRequest } from '@agenda/shared';
import { apiFetch } from './client';

// "Tareas guardadas": cada adulto solo ve las suyas (la API devuelve 404 con las de otro).
// Asignar una no tiene endpoint propio: su contenido se envía a POST /tasks o /tasks/assign.

export function listarTareasGuardadas(token: string): Promise<Response> {
  return apiFetch('/task-templates', { token });
}

export function crearTareaGuardada(token: string, cuerpo: CreateTaskTemplateRequest): Promise<Response> {
  return apiFetch('/task-templates', { method: 'POST', token, body: cuerpo });
}

export function modificarTareaGuardada(
  token: string,
  id: string,
  cambios: UpdateTaskTemplateRequest,
): Promise<Response> {
  return apiFetch(`/task-templates/${encodeURIComponent(id)}`, { method: 'PATCH', token, body: cambios });
}

export function eliminarTareaGuardada(token: string, id: string): Promise<Response> {
  return apiFetch(`/task-templates/${encodeURIComponent(id)}`, { method: 'DELETE', token });
}
