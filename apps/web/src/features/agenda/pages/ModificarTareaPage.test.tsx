// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import type { SessionResponse } from '@agenda/shared';
import ModificarTareaPage from './ModificarTareaPage';
import { eliminarTarea } from '../../../lib/api/tasks';

vi.mock('../../accessibility/BotonAccesibilidad', () => ({
  default: () => <div data-testid="boton-accesibilidad" />,
}));

vi.mock('../../../lib/api/tasks', () => ({ eliminarTarea: vi.fn() }));

const mockEliminarTarea = vi.mocked(eliminarTarea);

const sesion: SessionResponse = {
  accessToken: 'tok',
  refreshToken: 'refresh',
  user: { id: 'tutor-1', fullName: 'Tutor', role: 'tutor' },
};

const tarea = {
  id: 'tarea-1',
  titulo: 'Desayunar',
  diaTiempo: '2026-12-01 · 09:00 - 10:00',
  fechaIso: '2026-12-01',
};

function renderModificar() {
  return render(
    <MemoryRouter
      initialEntries={[
        {
          pathname: '/agenda/alumno-1/modificar-tarea',
          state: { nombreAlumno: 'Leo', tareaExistente: tarea, subtareasExistentes: [] },
        },
      ]}
    >
      <Routes>
        <Route path="/agenda/:estudianteId" element={<p>Agenda destino</p>} />
        <Route
          path="/agenda/:estudianteId/modificar-tarea"
          element={<ModificarTareaPage sesion={sesion} />}
        />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('ModificarTareaPage: borrar tarea', () => {
  it('pedir confirmación antes de llamar a la API y borrar al confirmar', async () => {
    mockEliminarTarea.mockResolvedValue(new Response(null, { status: 204 }));
    renderModificar();

    fireEvent.click(screen.getByRole('button', { name: 'Borrar' }));
    expect(mockEliminarTarea).not.toHaveBeenCalled();
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /confirmar/i }));

    await waitFor(() => expect(mockEliminarTarea).toHaveBeenCalledWith('tok', 'tarea-1'));
    expect(await screen.findByText('Agenda destino')).toBeInTheDocument();
  });

  it('edge: cancelar la confirmación no llama a la API', async () => {
    renderModificar();

    fireEvent.click(screen.getByRole('button', { name: 'Borrar' }));
    fireEvent.click(screen.getByRole('button', { name: /cancelar borrado/i }));

    expect(mockEliminarTarea).not.toHaveBeenCalled();
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('edge: si la API rechaza el borrado se muestra el error y no se navega', async () => {
    mockEliminarTarea.mockResolvedValue(new Response(null, { status: 403 }));
    renderModificar();

    fireEvent.click(screen.getByRole('button', { name: 'Borrar' }));
    fireEvent.click(screen.getByRole('button', { name: /confirmar/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/permiso/i);
    expect(screen.queryByText('Agenda destino')).not.toBeInTheDocument();
  });
});
