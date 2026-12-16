import type { UpdateAccessibilityPreferencesRequest } from '@agenda/shared';
import { apiFetch } from './client';

const ruta = (studentId: string) =>
  `/accessibility-preferences/${encodeURIComponent(studentId)}`;

export function leerPreferencias(token: string, studentId: string): Promise<Response> {
  return apiFetch(ruta(studentId), { token });
}

export function guardarPreferencias(
  token: string,
  studentId: string,
  cambios: UpdateAccessibilityPreferencesRequest,
): Promise<Response> {
  return apiFetch(ruta(studentId), { method: 'PATCH', token, body: cambios });
}
