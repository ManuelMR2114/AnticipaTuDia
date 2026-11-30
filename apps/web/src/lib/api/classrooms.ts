import { apiFetch } from './client';

export function listarAulas(signal?: AbortSignal): Promise<Response> {
  return apiFetch('/classrooms', { signal });
}

// Versión pública mínima para la pantalla «¿Quién eres?» (pre-login):
// nombre recortado a nombre + inicial. La ruta /students (nombre
// completo) exige sesión de personal.
export function listarAlumnosAula(aulaId: string, signal?: AbortSignal): Promise<Response> {
  return apiFetch(`/classrooms/${aulaId}/login-students`, { signal });
}
