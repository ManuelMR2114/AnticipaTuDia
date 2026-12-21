import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CreateTaskTemplateRequest } from '@agenda/shared';
import { API_URL } from './client';
import {
  crearTareaGuardada,
  eliminarTareaGuardada,
  listarTareasGuardadas,
  modificarTareaGuardada,
} from './templates';

function mockFetch() {
  const fetchFalso = vi.fn(async () => new Response('{}', { status: 200 }));
  vi.stubGlobal('fetch', fetchFalso);
  return fetchFalso;
}

const llamada = (fetchFalso: ReturnType<typeof mockFetch>) =>
  fetchFalso.mock.calls[0] as unknown as [string, RequestInit];

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('API de tareas guardadas', () => {
  it('lista con el token del usuario', async () => {
    const fetchFalso = mockFetch();
    await listarTareasGuardadas('tok');

    const [url, init] = llamada(fetchFalso);
    expect(url).toBe(`${API_URL}/task-templates`);
    expect(init.method).toBeUndefined();
    expect(init.headers).toMatchObject({ Authorization: 'Bearer tok' });
  });

  it('crea enviando el contenido (sin alumno ni fechas)', async () => {
    const fetchFalso = mockFetch();
    const cuerpo: CreateTaskTemplateRequest = { title: 'Dientes', steps: [{ title: 'Poner pasta' }] };
    await crearTareaGuardada('tok', cuerpo);

    const [url, init] = llamada(fetchFalso);
    expect(url).toBe(`${API_URL}/task-templates`);
    expect(init.method).toBe('POST');
    expect(init.body).toBe(JSON.stringify(cuerpo));
  });

  it('modifica y elimina por id (codificado en la URL)', async () => {
    const fetchFalso = mockFetch();
    await modificarTareaGuardada('tok', 'a/b', { description: null });
    await eliminarTareaGuardada('tok', 'id-1');

    const [urlPatch, initPatch] = fetchFalso.mock.calls[0] as unknown as [string, RequestInit];
    expect(urlPatch).toBe(`${API_URL}/task-templates/a%2Fb`);
    expect(initPatch.method).toBe('PATCH');
    expect(initPatch.body).toBe(JSON.stringify({ description: null }));

    const [urlDelete, initDelete] = fetchFalso.mock.calls[1] as unknown as [string, RequestInit];
    expect(urlDelete).toBe(`${API_URL}/task-templates/id-1`);
    expect(initDelete.method).toBe('DELETE');
  });
});
