// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import type { SessionResponse } from '@agenda/shared';
import BorrarTareaPage from './BorrarTareaPage';
import { eliminarTarea } from '../../../lib/api/tasks';

vi.mock('../../../lib/api/tasks', () => ({ eliminarTarea: vi.fn() }));
vi.mock('../../../lib/api/pictograms', () => ({ listarPictogramas: vi.fn() }));

const mockEliminarTarea = vi.mocked(eliminarTarea);

const sesion: SessionResponse = {
  accessToken: 'tok',
  refreshToken: 'refresh',
  user: { id: 'tutor-1', fullName: 'Tutor', role: 'tutor' },
};

const tarea = {
  id: 'tarea-1',
  titulo: 'Desayunar',
  diaTiempo: '2026-12-01 · 09:00',
  fechaIso: '2026-12-01',
};

function renderBorrar() {
  return render(
    <MemoryRouter
      initialEntries={[
        { pathname: '/agenda/alumno-1/borrar-tarea', state: { nombreAlumno: 'Leo', tareaExistente: tarea } },
      ]}
    >
      <Routes>
        <Route path="/agenda/:estudianteId" element={<p>Agenda destino</p>} />
        <Route path="/agenda/:estudianteId/modificar-tarea" element={<p>Modificar destino</p>} />
        <Route path="/agenda/:estudianteId/borrar-tarea" element={<BorrarTareaPage sesion={sesion} />} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('BorrarTareaPage', () => {
  it('al confirmar borra en la API y vuelve a la agenda', async () => {
    mockEliminarTarea.mockResolvedValue(new Response(null, { status: 204 }));
    renderBorrar();

    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Sí, borrar' }));

    await waitFor(() => expect(mockEliminarTarea).toHaveBeenCalledWith('tok', 'tarea-1'));
    expect(await screen.findByText('Agenda destino')).toBeInTheDocument();
  });

  it('edge: «No, volver» no llama a la API y vuelve a la tarea', () => {
    renderBorrar();

    fireEvent.click(screen.getByRole('button', { name: 'No, volver' }));

    expect(mockEliminarTarea).not.toHaveBeenCalled();
    expect(screen.getByText('Modificar destino')).toBeInTheDocument();
  });

  it('edge: si la API rechaza el borrado se muestra el error y no se navega', async () => {
    mockEliminarTarea.mockResolvedValue(new Response(null, { status: 403 }));
    renderBorrar();

    fireEvent.click(screen.getByRole('button', { name: 'Sí, borrar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/permiso/i);
    expect(screen.queryByText('Agenda destino')).not.toBeInTheDocument();
  });
});
