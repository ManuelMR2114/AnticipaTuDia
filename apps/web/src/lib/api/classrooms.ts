import { apiFetch } from './client';

export function listarAulas(signal?: AbortSignal): Promise<Response> {
  return apiFetch('/classrooms', { signal });
}

// Versión pública mínima para la pantalla «¿Quién eres?» (pre-login):
// el backend recorta el nombre a nombre + inicial (más letras solo si hay
// coincidencia) y limita la ruta a 60/min. La ruta /students (nombre
// completo) exige sesión de personal: nunca usarla antes del login.
export function listarAlumnosAula(aulaId: string, signal?: AbortSignal): Promise<Response> {
  return apiFetch(`/classrooms/${encodeURIComponent(aulaId)}/login-students`, { signal });
}
