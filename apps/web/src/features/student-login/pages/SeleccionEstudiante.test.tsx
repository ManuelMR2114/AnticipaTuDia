// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import SeleccionEstudiante from './SeleccionEstudiante';
import { listarAlumnosAula } from '../../../lib/api/classrooms';

vi.mock('../../../components/layout/PanelLateral', () => ({
  default: () => <div data-testid="panel-lateral" />,
}));

vi.mock('../../accessibility/BotonAccesibilidad', () => ({
  default: () => <div data-testid="boton-accesibilidad" />,
}));

vi.mock('../../../lib/api/classrooms', () => ({ listarAlumnosAula: vi.fn() }));

const mockListar = vi.mocked(listarAlumnosAula);

const props = {
  aula: { id: 'aula-1', name: 'Aula Sol', groupName: null },
  onVolver: vi.fn(),
  onSeleccionarEstudiante: vi.fn(),
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe('SeleccionEstudiante (pre-login)', () => {
  it('muestra el nombre tal y como lo recorta el servidor, sin pedir más datos', async () => {
    mockListar.mockResolvedValue(
      new Response(
        JSON.stringify([
          { id: 'alumno-1', fullName: 'Lucía M.', loginMethod: 'pin' },
        ]),
        { status: 200 },
      ),
    );

    render(<SeleccionEstudiante {...props} />);

    expect(await screen.findByText('Lucía M.')).toBeInTheDocument();
    expect(mockListar).toHaveBeenCalledWith('aula-1', expect.any(AbortSignal));
    expect(screen.queryByText(/Martín/)).not.toBeInTheDocument();
  });

  it('edge: un aula sin alumnos muestra el estado vacío, no un error', async () => {
    mockListar.mockResolvedValue(new Response('[]', { status: 200 }));

    render(<SeleccionEstudiante {...props} />);

    expect(
      await screen.findByText(/todavía no hay estudiantes en esta clase/i),
    ).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
