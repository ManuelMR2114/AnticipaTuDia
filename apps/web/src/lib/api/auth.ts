import { apiFetch } from './client';

export function loginPersonal(email: string, password: string): Promise<Response> {
  return apiFetch('/auth/login', { method: 'POST', body: { email, password } });
}

/** Revoca la sesión en el servidor. No renueva: si ya caducó, no hay nada que cerrar. */
export function cerrarSesionApi(token: string): Promise<Response> {
  return apiFetch('/auth/logout', { method: 'POST', token, sinRenovar: true });
}

export function loginAlumno(studentId: string, password: string): Promise<Response> {
  return apiFetch('/auth/student/login', {
    method: 'POST',
    body: { studentId, password },
  });
}
