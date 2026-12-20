// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import type { SessionResponse, Task, TaskStatus } from '@agenda/shared';
import AgendaEstudiantePage from './AgendaEstudiantePage';
import {
  completarTarea,
  iniciarTarea,
  listarAgenda,
  marcarSubtarea,
} from '../../../lib/api/tasks';

vi.mock('../../../lib/api/tasks', () => ({
  listarAgenda: vi.fn(),
  iniciarTarea: vi.fn(),
  completarTarea: vi.fn(),
  marcarSubtarea: vi.fn(),
}));

const ok = () => new Response('{}', { status: 200 });

function tareaApi(status: TaskStatus): Task {
  return {
    id: 't-1',
    studentId: 'al',
    title: 'Desayunar',
    description: null,
    dueAt: new Date().toISOString(),
    endsAt: null,
    origin: 'assigned',
    status,
    startedAt: null,
    completedAt: null,
    pictogramId: null,
    subtasks: ['Servir', 'Recoger'].map((title, position) => ({
      id: `s-${position}`,
      position,
      title,
      description: null,
      pictogramId: null,
      mediaUrl: null,
      mediaType: null,
      status: 'pending',
    })),
  };
}

function renderAgenda(role: SessionResponse['user']['role'], status: TaskStatus = 'pending') {
  vi.mocked(listarAgenda).mockImplementation(
    async () => new Response(JSON.stringify([tareaApi(status)]), { status: 200 }),
  );
  const sesion: SessionResponse = {
    accessToken: 'tok',
    refreshToken: 'r',
    user: { id: 'al', fullName: 'Leo', role },
  };
  render(
    <MemoryRouter initialEntries={['/agenda/al']}>
      <Routes>
        <Route path="/agenda/:estudianteId" element={<AgendaEstudiantePage sesion={sesion} />} />
      </Routes>
    </MemoryRouter>,
  );
}

async function recorrerTarea() {
  fireEvent.click(await screen.findByRole('button', { name: 'Iniciar tarea Desayunar' }));
  fireEvent.click(screen.getByRole('button', { name: 'Empezar' }));
  fireEvent.click(screen.getByRole('button', { name: /Siguiente/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Finalizar' }));
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal('fetch', vi.fn(async () => new Response('[]', { status: 200 })));
  vi.mocked(iniciarTarea).mockImplementation(async () => ok());
  vi.mocked(marcarSubtarea).mockImplementation(async () => ok());
  vi.mocked(completarTarea).mockImplementation(async () => ok());
});

describe('AgendaEstudiantePage: terminar una tarea con pasos', () => {
  it('marca todos los pasos, después de empezar y antes de terminar, y felicita', async () => {
    renderAgenda('student');
    await recorrerTarea();

    expect(await screen.findByText(/Has completado "Desayunar"/)).toBeInTheDocument();
    const orden = (f: unknown) => vi.mocked(f as typeof marcarSubtarea).mock.invocationCallOrder;
    const marcados = vi.mocked(marcarSubtarea).mock.calls.map(([, id, estado]) => `${id} ${estado}`);
    expect(new Set(marcados)).toEqual(new Set(['s-0 completed', 's-1 completed']));
    expect(orden(iniciarTarea)[0]).toBeLessThan(Math.min(...orden(marcarSubtarea)));
    expect(orden(completarTarea)[0]).toBeGreaterThan(Math.max(...orden(marcarSubtarea)));
  });

  it('una tarea que se quedó empezada se puede terminar sin volver a iniciarla', async () => {
    renderAgenda('student', 'started');
    await recorrerTarea();

    await waitFor(() => expect(completarTarea).toHaveBeenCalledExactlyOnceWith('tok', 't-1'));
    expect(iniciarTarea).not.toHaveBeenCalled();
  });

  it('si la API lo rechaza, no felicita y muestra el aviso en la agenda', async () => {
    vi.mocked(completarTarea).mockImplementation(
      async () =>
        new Response(JSON.stringify({ message: 'Quedan subtareas sin completar' }), { status: 400 }),
    );
    renderAgenda('student');
    await recorrerTarea();

    expect(await screen.findByText('Quedan subtareas sin completar')).toBeInTheDocument();
    expect(screen.queryByText(/Has completado/)).not.toBeInTheDocument();
  });

  it('para un profesional es una vista previa: no guarda nada', async () => {
    renderAgenda('tutor');
    await recorrerTarea();

    expect(await screen.findByText(/Has completado "Desayunar"/)).toBeInTheDocument();
    expect(iniciarTarea).not.toHaveBeenCalled();
    expect(marcarSubtarea).not.toHaveBeenCalled();
    expect(completarTarea).not.toHaveBeenCalled();
  });
});
