import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SessionResponse } from '@agenda/shared';
import { API_URL, apiFetch } from './client';
import { guardarSesion, leerSesion } from '../../features/auth/session';

describe('apiFetch', () => {
  it('usa la URL base por defecto y añade token y JSON', async () => {
    const fetchFalso = vi.fn(async () => new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchFalso);

    await apiFetch('/users', { method: 'POST', token: 'tok', body: { a: 1 } });

    expect(fetchFalso).toHaveBeenCalledTimes(1);
    const [url, init] = fetchFalso.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(`${API_URL}/users`);
    expect(API_URL).toBe('http://localhost:3000/api');
    expect(init.method).toBe('POST');
    expect(init.body).toBe(JSON.stringify({ a: 1 }));
    expect(init.headers).toMatchObject({
      'Content-Type': 'application/json',
      Authorization: 'Bearer tok',
    });
  });

  it('sin token ni body no añade cabeceras', async () => {
    const fetchFalso = vi.fn(async () => new Response('[]', { status: 200 }));
    vi.stubGlobal('fetch', fetchFalso);

    await apiFetch('/classrooms');

    const [, init] = fetchFalso.mock.calls[0] as unknown as [string, RequestInit];
    expect(init.headers).toEqual({});
    expect(init.body).toBeUndefined();
  });
});

describe('apiFetch: renovación de la sesión', () => {
  const alumno: SessionResponse = {
    accessToken: 'viejo',
    refreshToken: 'r1',
    user: { id: 'alumno-1', fullName: 'Leo', role: 'student' },
    studentProfile: { id: 'alumno-1', fullName: 'Leo', loginMethod: 'pin' },
  };

  beforeEach(() => {
    const datos = new Map<string, string>();
    const storage = {
      getItem: (k: string) => datos.get(k) ?? null,
      setItem: (k: string, v: string) => datos.set(k, v),
      removeItem: (k: string) => datos.delete(k),
    };
    vi.stubGlobal('window', { sessionStorage: storage });
    guardarSesion(alumno);
  });

  /** API simulada: acepta solo 'nuevo'; /auth/refresh responde con `refresh`. */
  function api(refresh: Response | (() => Response)) {
    const fetchFalso = vi.fn(async (url: string, init: RequestInit) => {
      if (url.endsWith('/auth/refresh')) return typeof refresh === 'function' ? refresh() : refresh;
      const auth = (init.headers as Record<string, string>).Authorization;
      return new Response('[]', { status: auth === 'Bearer nuevo' ? 200 : 401 });
    });
    vi.stubGlobal('fetch', fetchFalso);
    return fetchFalso;
  }

  const renovada = () =>
    new Response(
      JSON.stringify({ accessToken: 'nuevo', refreshToken: 'r2', user: alumno.user }),
      { status: 200 },
    );

  it('con un 401 renueva una vez y repite la petición con el token nuevo', async () => {
    const fetchFalso = api(renovada());

    const respuesta = await apiFetch('/tasks', { token: 'viejo' });

    expect(respuesta.status).toBe(200);
    const [, initRefresh] = fetchFalso.mock.calls[1] as unknown as [string, RequestInit];
    expect(initRefresh.body).toBe(JSON.stringify({ refreshToken: 'r1' }));
    // Queda guardada la sesión nueva, sin perder el perfil de alumno.
    expect(leerSesion()).toMatchObject({
      accessToken: 'nuevo',
      refreshToken: 'r2',
      studentProfile: alumno.studentProfile,
    });
  });

  it('si la renovación falla, borra la sesión y devuelve el 401 original', async () => {
    api(new Response(null, { status: 401 }));

    const respuesta = await apiFetch('/tasks', { token: 'viejo' });

    expect(respuesta.status).toBe(401);
    expect(leerSesion()).toBeNull();
  });

  // Supabase rota el refresh token: dos renovaciones a la vez con 'r1' harían fallar una.
  it('dos peticiones que dan 401 a la vez comparten una sola renovación', async () => {
    const fetchFalso = api(renovada);

    const [a, b] = await Promise.all([
      apiFetch('/tasks', { token: 'viejo' }),
      apiFetch('/users', { token: 'viejo' }),
    ]);

    expect([a.status, b.status]).toEqual([200, 200]);
    const renovaciones = fetchFalso.mock.calls.filter(([url]) => url.endsWith('/auth/refresh'));
    expect(renovaciones).toHaveLength(1);
  });

  it('edge: con sinRenovar no intenta renovar (logout)', async () => {
    const fetchFalso = api(renovada());

    const respuesta = await apiFetch('/auth/logout', { method: 'POST', token: 'viejo', sinRenovar: true });

    expect(respuesta.status).toBe(401);
    expect(fetchFalso).toHaveBeenCalledTimes(1);
  });
});
