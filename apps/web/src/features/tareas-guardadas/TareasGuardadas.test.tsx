// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import type { SessionResponse, TaskTemplate } from '@agenda/shared';
import TareasGuardadasPage from './TareasGuardadasPage';
import NuevaTareaPage from '../agenda/pages/NuevaTareaPage';
import {
  crearTareaGuardada,
  eliminarTareaGuardada,
  listarTareasGuardadas,
  modificarTareaGuardada,
} from '../../lib/api/templates';
import { crearTarea } from '../../lib/api/tasks';
import { listarPictogramas } from '../../lib/api/pictograms';

vi.mock('../../lib/api/templates', () => ({
  listarTareasGuardadas: vi.fn(),
  crearTareaGuardada: vi.fn(),
  modificarTareaGuardada: vi.fn(),
  eliminarTareaGuardada: vi.fn(),
}));
vi.mock('../../lib/api/tasks', () => ({
  crearTarea: vi.fn(),
  modificarTarea: vi.fn(),
  fijarSubtareas: vi.fn(),
}));
vi.mock('../../lib/api/pictograms', async (original) => ({
  ...(await original<typeof import('../../lib/api/pictograms')>()),
  listarPictogramas: vi.fn(),
}));

const sesion: SessionResponse = {
  accessToken: 'tok',
  refreshToken: 'refresh',
  user: { id: 'familiar-1', fullName: 'Eva', role: 'family' },
};

const guardada = (n: number, extra: Partial<TaskTemplate> = {}): TaskTemplate => ({
  id: `g-${n}`,
  title: `Tarea ${n}`,
  description: null,
  pictogramId: null,
  steps: [],
  createdAt: '2026-12-01T00:00:00Z',
  updatedAt: '2026-12-01T00:00:00Z',
  ...extra,
});

const ok = (cuerpo: unknown, status = 200) =>
  new Response(status === 204 ? null : JSON.stringify(cuerpo), { status });

function renderEn(ruta: string, state?: unknown) {
  return render(
    <MemoryRouter initialEntries={[{ pathname: ruta, state }]}>
      <Routes>
        <Route path="/tareas-guardadas" element={<TareasGuardadasPage sesion={sesion} />} />
        <Route path="/tareas-guardadas/nueva" element={<NuevaTareaPage sesion={sesion} modo="guardada" />} />
        <Route
          path="/tareas-guardadas/:tareaGuardadaId/editar"
          element={<NuevaTareaPage sesion={sesion} modo="guardada" />}
        />
        <Route path="/agenda/:estudianteId/nueva" element={<NuevaTareaPage sesion={sesion} />} />
        <Route path="/agenda/:estudianteId" element={<p>Agenda del alumno</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(listarPictogramas).mockResolvedValue(ok([]));
});

describe('Pantalla «Tareas guardadas»', () => {
  it('pagina con flechas, sin scroll (5 por página)', async () => {
    vi.mocked(listarTareasGuardadas).mockResolvedValue(
      ok([1, 2, 3, 4, 5, 6].map((n) => guardada(n))),
    );
    renderEn('/tareas-guardadas');

    expect(await screen.findByText('Tarea 1')).toBeInTheDocument();
    expect(screen.queryByText('Tarea 6')).not.toBeInTheDocument();
    expect(screen.getByText('Página 1 de 2')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /siguiente/i }));
    expect(screen.getByText('Tarea 6')).toBeInTheDocument();
    expect(screen.queryByText('Tarea 1')).not.toBeInTheDocument();
  });

  it('borrar pide confirmación en la propia fila y no borra al decir «No»', async () => {
    vi.mocked(listarTareasGuardadas).mockResolvedValue(ok([guardada(1)]));
    renderEn('/tareas-guardadas');

    fireEvent.click(await screen.findByRole('button', { name: 'Borrar Tarea 1' }));
    fireEvent.click(screen.getByRole('button', { name: 'No borrar Tarea 1' }));

    expect(eliminarTareaGuardada).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Borrar Tarea 1' })).toBeInTheDocument();
  });

  it('borrar con «Sí» llama a la API, avisa y recarga la lista', async () => {
    vi.mocked(listarTareasGuardadas)
      .mockResolvedValueOnce(ok([guardada(1)]))
      .mockResolvedValueOnce(ok([]));
    vi.mocked(eliminarTareaGuardada).mockResolvedValue(ok(null, 204));
    renderEn('/tareas-guardadas');

    fireEvent.click(await screen.findByRole('button', { name: 'Borrar Tarea 1' }));
    fireEvent.click(screen.getByRole('button', { name: 'Sí, borrar Tarea 1' }));

    expect(await screen.findByRole('status')).toHaveTextContent(/ya asignaste con ella no cambian/);
    expect(eliminarTareaGuardada).toHaveBeenCalledWith('tok', 'g-1');
    await waitFor(() => expect(listarTareasGuardadas).toHaveBeenCalledTimes(2));
    expect(await screen.findByText(/Todavía no tienes tareas guardadas/)).toBeInTheDocument();
  });
});

describe('Formulario en modo tarea guardada', () => {
  it('no pide fecha ni horas y guarda solo el contenido', async () => {
    vi.mocked(listarTareasGuardadas).mockResolvedValue(ok([]));
    vi.mocked(crearTareaGuardada).mockResolvedValue(ok(guardada(9), 201));
    renderEn('/tareas-guardadas/nueva');

    expect(screen.getByRole('heading', { name: 'Nueva tarea guardada' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Fecha')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Hora inicio')).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Nombre de la tarea'), { target: { value: ' Lavarse ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar tarea' }));

    await screen.findByText(/Se ha guardado «Lavarse»/);
    expect(crearTareaGuardada).toHaveBeenCalledWith('tok', { title: 'Lavarse', steps: [] });
    expect(crearTarea).not.toHaveBeenCalled();
  });

  it('modificar envía un PATCH con el contenido completo', async () => {
    vi.mocked(listarTareasGuardadas).mockResolvedValue(ok([]));
    vi.mocked(modificarTareaGuardada).mockResolvedValue(ok(guardada(1)));
    const original = guardada(1, { description: 'Antes', steps: [{ title: 'Paso A' }] });
    renderEn('/tareas-guardadas/g-1/editar', { tareaGuardada: original });

    expect(screen.getByLabelText('Nombre de la tarea')).toHaveValue('Tarea 1');
    expect(screen.getByText(/Paso A/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await screen.findByText(/Se ha guardado «Tarea 1»/);
    expect(modificarTareaGuardada).toHaveBeenCalledWith('tok', 'g-1', {
      title: 'Tarea 1',
      description: 'Antes',
      pictogramId: null,
      steps: [{ title: 'Paso A' }],
    });
  });

  it('edge: editar sin los datos de la tarea (recarga) vuelve a la lista', async () => {
    vi.mocked(listarTareasGuardadas).mockResolvedValue(ok([]));
    renderEn('/tareas-guardadas/g-1/editar');

    expect(await screen.findByRole('heading', { name: 'Tareas guardadas' })).toBeInTheDocument();
  });
});

describe('Añadir tarea en la agenda con una tarea guardada', () => {
  it('rellena el contenido y la crea con fecha y horas por POST /tasks', async () => {
    vi.mocked(listarTareasGuardadas).mockResolvedValue(
      ok([guardada(1, { title: 'Desayunar', description: 'En casa', steps: [{ title: 'Leche' }] })]),
    );
    vi.mocked(crearTarea).mockResolvedValue(ok({ id: 't-1' }, 201));
    renderEn('/agenda/al-1/nueva', { nombreAlumno: 'Leo', fechaInicial: '2099-01-15' });

    fireEvent.change(await screen.findByLabelText('Usar una tarea guardada'), {
      target: { value: 'g-1' },
    });

    expect(screen.getByLabelText('Nombre de la tarea')).toHaveValue('Desayunar');
    expect(screen.getByText(/Leche/)).toBeInTheDocument();
    expect(screen.getByLabelText('Fecha')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Guardar tarea' }));

    expect(await screen.findByText('Agenda del alumno')).toBeInTheDocument();
    const [, cuerpo] = vi.mocked(crearTarea).mock.calls[0];
    expect(cuerpo).toMatchObject({
      studentId: 'al-1',
      title: 'Desayunar',
      description: 'En casa',
      subtasks: [{ title: 'Leche' }],
    });
    expect(crearTareaGuardada).not.toHaveBeenCalled();
  });
});
