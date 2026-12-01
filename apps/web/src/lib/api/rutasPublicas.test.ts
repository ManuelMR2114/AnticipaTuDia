import { afterEach, describe, expect, it, vi } from 'vitest';
import { API_URL } from './client';
import { listarAlumnosAula, listarAulas } from './classrooms';
import { listarPictogramasAlumno } from './pictograms';

function mockFetch() {
  const fetchFalso = vi.fn(async () => new Response('[]', { status: 200 }));
  vi.stubGlobal('fetch', fetchFalso);
  return fetchFalso;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('rutas públicas pre-login', () => {
  it('¿Quién eres? usa la ruta mínima login-students, nunca la de nombre completo', async () => {
    const fetchFalso = mockFetch();

    await listarAlumnosAula('aula-1');

    const [url] = fetchFalso.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(`${API_URL}/classrooms/aula-1/login-students`);
    expect(url).not.toContain('/students?');
    expect(url.endsWith('/students')).toBe(false);
  });

  it('los pictogramas pre-login se piden por alumno (vienen camuflados con señuelos)', async () => {
    const fetchFalso = mockFetch();

    await listarPictogramasAlumno('alumno-1');

    const [url] = fetchFalso.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(`${API_URL}/pictograms/student/alumno-1`);
  });

  it('las aulas se piden sin token: es el paso «Elige tu clase»', async () => {
    const fetchFalso = mockFetch();

    await listarAulas();

    const [url, init] = fetchFalso.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(`${API_URL}/classrooms`);
    expect(init.headers).toEqual({});
  });

  it('edge: un id con caracteres de URL se codifica y no altera la ruta', async () => {
    const fetchFalso = mockFetch();

    await listarAlumnosAula('aula/1?admin=true');
    await listarPictogramasAlumno('alumno#1');

    const [url1] = fetchFalso.mock.calls[0] as unknown as [string, RequestInit];
    const [url2] = fetchFalso.mock.calls[1] as unknown as [string, RequestInit];
    expect(url1).toBe(`${API_URL}/classrooms/aula%2F1%3Fadmin%3Dtrue/login-students`);
    expect(url2).toBe(`${API_URL}/pictograms/student/alumno%231`);
  });
});
