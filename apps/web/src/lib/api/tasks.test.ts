import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AssignTaskRequest } from '@agenda/shared';
import { API_URL } from './client';
import { asignarTarea, eliminarTarea, listarAgenda } from './tasks';

function mockFetch() {
  const fetchFalso = vi.fn(async () => new Response('{}', { status: 200 }));
  vi.stubGlobal('fetch', fetchFalso);
  return fetchFalso;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('asignarTarea', () => {
  it('envía el cuerpo AssignTaskRequest con token a /tasks/assign', async () => {
    const fetchFalso = mockFetch();
    const cuerpo: AssignTaskRequest = {
      studentIds: ['alumno-1'],
      title: 'Desayunar',
      subtasks: [{ title: 'Servir la leche' }],
    };

    await asignarTarea('tok', cuerpo);

    const [url, init] = fetchFalso.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(`${API_URL}/tasks/assign`);
    expect(init.method).toBe('POST');
    expect(init.body).toBe(JSON.stringify(cuerpo));
    expect(init.headers).toMatchObject({ Authorization: 'Bearer tok' });
  });

  it('edge: propaga el rechazo de red en vez de tragarlo', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('sin conexión');
      }),
    );

    await expect(asignarTarea('tok', { studentIds: [], title: 'X' })).rejects.toThrow(
      'sin conexión',
    );
  });
});

describe('listarAgenda', () => {
  it('construye la query con studentId y rango de fechas', async () => {
    const fetchFalso = mockFetch();

    await listarAgenda('tok', 'alumno-1', '2026-12-01', '2026-12-07');

    const [url] = fetchFalso.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(
      `${API_URL}/tasks?studentId=alumno-1&from=2026-12-01&to=2026-12-07`,
    );
  });

  it('edge: sin fechas no añade from/to a la query', async () => {
    const fetchFalso = mockFetch();

    await listarAgenda('tok', 'alumno-1');

    const [url] = fetchFalso.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(`${API_URL}/tasks?studentId=alumno-1`);
  });
});

describe('eliminarTarea', () => {
  it('hace DELETE sobre /tasks/:id con token', async () => {
    const fetchFalso = mockFetch();

    await eliminarTarea('tok', 'tarea-9');

    const [url, init] = fetchFalso.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(`${API_URL}/tasks/tarea-9`);
    expect(init.method).toBe('DELETE');
  });
});
