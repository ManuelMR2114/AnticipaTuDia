// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import type { SessionResponse } from '@agenda/shared';
import CrearTareasTutor from './CrearTareasTutor';
import NuevaTareaPage from '../../agenda/pages/NuevaTareaPage';
import { useMisAlumnos } from '../hooks/useMisAlumnos';
import { crearTarea } from '../../../lib/api/tasks';
import { listarPictogramas } from '../../../lib/api/pictograms';

vi.mock('../hooks/useMisAlumnos', () => ({ useMisAlumnos: vi.fn() }));
vi.mock('../../../lib/api/tasks', () => ({
  crearTarea: vi.fn(),
  modificarTarea: vi.fn(),
  fijarSubtareas: vi.fn(),
}));
vi.mock('../../../lib/api/pictograms', async (original) => ({
  ...(await original<typeof import('../../../lib/api/pictograms')>()),
  listarPictogramas: vi.fn(),
}));

const crear = vi.mocked(crearTarea);

const sesion: SessionResponse = {
  accessToken: 'tok',
  refreshToken: 'refresh',
  user: { id: 'tutor-1', fullName: 'Ana', role: 'tutor' },
};

function renderEn(ruta: string) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route path="/tutor/tareas/crear" element={<CrearTareasTutor sesion={sesion} />} />
        <Route
          path="/tutor/tareas/crear/:estudianteId"
          element={<NuevaTareaPage sesion={sesion} volverA="/tutor/tareas/crear" />}
        />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(listarPictogramas).mockResolvedValue(new Response('[]', { status: 200 }));
  vi.mocked(useMisAlumnos).mockReturnValue({
    alumnos: ['Ana', 'Leo'].map((fullName) => ({
      studentId: fullName.toLowerCase(),
      fullName,
      relation: 'tutor' as const,
      pending: 0,
      started: 0,
      completed: 0,
    })),
    cargando: false,
    error: '',
  });
});

describe('HU-65: el tutor crea tareas desde su panel', () => {
  it('elige un alumno, abre el formulario de creación y la tarea se crea para ese alumno', async () => {
    crear.mockResolvedValue(new Response('{}', { status: 201 }));
    renderEn('/tutor/tareas/crear');

    fireEvent.click(screen.getByRole('button', { name: 'Crear tarea para Leo' }));
    expect(screen.getByRole('heading', { name: 'Nueva tarea para Leo' })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/nombre de la tarea/i), {
      target: { value: 'Ir al parque' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar tarea' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Tarea creada correctamente para Leo',
    );
    expect(crear).toHaveBeenCalledExactlyOnceWith(
      'tok',
      expect.objectContaining({ title: 'Ir al parque', studentId: 'leo' }),
    );
  });

  it('si la API falla, se queda en el formulario y muestra el error', async () => {
    crear.mockResolvedValue(new Response('{}', { status: 403 }));
    renderEn('/tutor/tareas/crear');

    fireEvent.click(screen.getByRole('button', { name: 'Crear tarea para Ana' }));
    fireEvent.change(screen.getByLabelText(/nombre de la tarea/i), {
      target: { value: 'Leer' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar tarea' }));

    expect(await screen.findByText('No tienes permiso para cambiar esta tarea.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Nueva tarea para Ana' })).toBeInTheDocument();
  });

  it('sin alumnos asignados lo indica', () => {
    vi.mocked(useMisAlumnos).mockReturnValue({ alumnos: [], cargando: false, error: '' });
    renderEn('/tutor/tareas/crear');
    expect(screen.getByText('Todavía no tienes alumnos asignados')).toBeInTheDocument();
  });
});
