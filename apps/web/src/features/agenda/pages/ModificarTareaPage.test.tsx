// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import type { SessionResponse } from '@agenda/shared';
import ModificarTareaPage from './ModificarTareaPage';
import { eliminarTarea, fijarSubtareas, modificarTarea } from '../../../lib/api/tasks';

vi.mock('../../accessibility/BotonAccesibilidad', () => ({
  default: () => <div data-testid="boton-accesibilidad" />,
}));

vi.mock('../../../lib/api/tasks', () => ({
  eliminarTarea: vi.fn(),
  modificarTarea: vi.fn(),
  fijarSubtareas: vi.fn(),
  crearTarea: vi.fn(),
}));

const sesion: SessionResponse = {
  accessToken: 'tok',
  refreshToken: 'refresh',
  user: { id: 'tutor-1', fullName: 'Tutor', role: 'tutor' },
};

const tarea = {
  id: 'tarea-1',
  titulo: 'Desayunar',
  diaTiempo: '2099-12-01 · 09:00 - 11:30',
  fechaIso: '2099-12-01',
  subtareas: [{ id: 's-1', titulo: 'Servir la leche' }],
  createdBy: 'tutor-1',
};

// Tarea que creó otra persona (p. ej. el familiar): el tutor solo puede verla.
const tareaAjena = { ...tarea, createdBy: 'familiar-1' };

function renderModificar(opciones: { tarea?: typeof tarea; soloLectura?: boolean } = {}) {
  const { tarea: tareaMostrada = tarea, soloLectura } = opciones;
  return render(
    <MemoryRouter
      initialEntries={[
        {
          pathname: '/agenda/alumno-1/modificar-tarea',
          state: {
            nombreAlumno: 'Leo',
            tareaExistente: tareaMostrada,
            subtareasExistentes: tareaMostrada.subtareas,
            ...(soloLectura ? { soloLectura } : {}),
          },
        },
      ]}
    >
      <Routes>
        <Route path="/agenda/:estudianteId" element={<p>Agenda destino</p>} />
        <Route path="/agenda/:estudianteId/borrar-tarea" element={<p>Confirmar borrado</p>} />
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
  vi.stubGlobal('fetch', vi.fn(async () => new Response('[]', { status: 200 })));
});

describe('ModificarTareaPage', () => {
  it('«Borrar» no llama a la API: lleva a la pantalla de confirmación', () => {
    renderModificar();

    // El último «Borrar» es el de la tarea (el otro es el de los pasos).
    const botones = screen.getAllByRole('button', { name: 'Borrar' });
    fireEvent.click(botones[botones.length - 1]);

    expect(vi.mocked(eliminarTarea)).not.toHaveBeenCalled();
    expect(screen.getByText('Confirmar borrado')).toBeInTheDocument();
  });

  it('guardar persiste los cambios en la API y vuelve a la agenda', async () => {
    vi.mocked(modificarTarea).mockResolvedValue(new Response('{}', { status: 200 }));
    renderModificar();

    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() =>
      expect(vi.mocked(modificarTarea)).toHaveBeenCalledWith('tok', 'tarea-1', {
        title: 'Desayunar',
        description: null,
        dueAt: new Date('2099-12-01T09:00').toISOString(),
        endsAt: new Date('2099-12-01T11:30').toISOString(),
        pictogramId: null,
      }),
    );
    // Los pasos no han cambiado: no se sustituyen.
    expect(vi.mocked(fijarSubtareas)).not.toHaveBeenCalled();
    expect(await screen.findByText('Agenda destino')).toBeInTheDocument();
  });

  it('edge: si la API rechaza el cambio se muestra su mensaje y no se navega', async () => {
    vi.mocked(modificarTarea).mockResolvedValue(
      new Response(JSON.stringify({ message: 'La tarea ya está completada' }), { status: 400 }),
    );
    renderModificar();

    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(await screen.findByText('La tarea ya está completada')).toBeInTheDocument();
    expect(screen.queryByText('Agenda destino')).not.toBeInTheDocument();
  });

  describe('cada uno solo modifica lo que creó él', () => {
    it('tarea propia en lectura: «Editar» activa la edición en la misma pantalla', () => {
      renderModificar({ soloLectura: true });

      // En lectura no hay guardar ni borrar.
      expect(screen.queryByRole('button', { name: 'Guardar cambios' })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Borrar' })).not.toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Editar tarea' }));

      expect(screen.getByRole('button', { name: 'Guardar cambios' })).toBeInTheDocument();
      expect(screen.getAllByRole('button', { name: 'Borrar' }).length).toBeGreaterThan(0);
      expect(screen.queryByRole('button', { name: 'Editar tarea' })).not.toBeInTheDocument();
    });

    it('tarea ajena: se puede ver pero no hay «Editar», guardar ni borrar, y se explica por qué', () => {
      renderModificar({ tarea: tareaAjena, soloLectura: true });

      expect(screen.queryByRole('button', { name: 'Editar tarea' })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Guardar cambios' })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Borrar' })).not.toBeInTheDocument();
      expect(screen.getByText(/la creó otra persona/)).toBeInTheDocument();
    });

    it('edge: una tarea ajena abierta sin modo lectura se fuerza a solo lectura', () => {
      renderModificar({ tarea: tareaAjena });

      expect(screen.queryByRole('button', { name: 'Guardar cambios' })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Borrar' })).not.toBeInTheDocument();
    });
  });
});
