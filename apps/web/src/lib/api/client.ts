// Cliente HTTP único de la web: base URL, token y cabeceras en un solo sitio.
// Las pantallas siguen traduciendo cada código HTTP a su mensaje, por eso
// devolvemos la Response tal cual en lugar de lanzar errores aquí.
// Si una petición con token da 401, se renueva la sesión una vez con el
// refresh token (POST /auth/refresh) y se repite la petición.

import type { SessionResponse } from '@agenda/shared';
import { borrarSesion, guardarSesion, leerSesion } from '../../features/auth/session';

export const API_URL: string =
  import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api';

export interface ApiOptions extends Omit<RequestInit, 'body'> {
  token?: string;
  body?: unknown;
  /** No intentar renovar la sesión si responde 401 (p. ej. en el logout). */
  sinRenovar?: boolean;
}

function peticion(path: string, options: ApiOptions, token?: string): Promise<Response> {
  const { body, headers, token: _token, sinRenovar: _sinRenovar, ...init } = options;
  return fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
}

// Una sola renovación a la vez: Supabase rota el refresh token, así que dos
// renovaciones en paralelo con el mismo token harían fallar la segunda.
let renovacionEnCurso: Promise<string | null> | null = null;

async function renovarSesion(): Promise<string | null> {
  const actual = leerSesion();
  if (!actual?.refreshToken) return null;

  try {
    const respuesta = await peticion('/auth/refresh', {
      method: 'POST',
      body: { refreshToken: actual.refreshToken },
    });
    if (!respuesta.ok) {
      borrarSesion();
      return null;
    }
    const nueva = (await respuesta.json()) as SessionResponse;
    // El refresh no devuelve el perfil de alumno: se conserva el que había.
    guardarSesion({ ...nueva, studentProfile: nueva.studentProfile ?? actual.studentProfile });
    return nueva.accessToken;
  } catch {
    // Sin conexión: no se borra la sesión, puede reintentarse luego.
    return null;
  }
}

function renovarUnaVez(): Promise<string | null> {
  renovacionEnCurso ??= renovarSesion().finally(() => {
    renovacionEnCurso = null;
  });
  return renovacionEnCurso;
}

export async function apiFetch(path: string, options: ApiOptions = {}): Promise<Response> {
  if (!options.token) return peticion(path, options);

  // El token guardado es el más reciente (las pantallas reciben el de cuando se montaron).
  const token = leerSesion()?.accessToken ?? options.token;
  const respuesta = await peticion(path, options, token);
  if (respuesta.status !== 401 || options.sinRenovar) return respuesta;

  const nuevoToken = await renovarUnaVez();
  return nuevoToken ? peticion(path, options, nuevoToken) : respuesta;
}
