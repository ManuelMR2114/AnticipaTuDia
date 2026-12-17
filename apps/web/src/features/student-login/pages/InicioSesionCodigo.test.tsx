// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import InicioSesionCodigo from './InicioSesionCodigo';
import { loginAlumno } from '../../../lib/api/auth';

vi.mock('../../../components/layout/PanelLateral', () => ({
  default: () => <div data-testid="panel-lateral" />,
}));

vi.mock('../../accessibility/BotonAccesibilidad', () => ({
  default: () => <div data-testid="boton-accesibilidad" />,
}));

vi.mock('../../../lib/api/auth', () => ({ loginAlumno: vi.fn() }));
// El mensaje de ayuda busca su pictograma: sin API, usa el de respaldo.
vi.mock('../../../lib/api/pictograms', () => ({
  listarPictogramas: vi.fn().mockRejectedValue(new Error('sin red')),
  filtrarPictogramas: vi.fn(() => []),
}));

const mockLoginAlumno = vi.mocked(loginAlumno);

const props = {
  estudiante: { id: 'alumno-1' },
  onVolver: vi.fn(),
  onLoginExitoso: vi.fn(),
};

beforeEach(() => {
  vi.clearAllMocks();
});

async function enviarCodigo(codigo: string) {
  fireEvent.change(screen.getByLabelText('Código'), { target: { value: codigo } });
  fireEvent.click(await screen.findByRole('button', { name: 'Entrar' }));
}

describe('InicioSesionCodigo: demasiados intentos', () => {
  it('un 429 muestra el aviso de espera (antes caía en el genérico)', async () => {
    mockLoginAlumno.mockResolvedValue(new Response(null, { status: 429 }));
    render(<InicioSesionCodigo {...props} />);

    await enviarCodigo('1234');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Demasiados intentos. Espera un momento.',
    );
  });

  it('edge: tras tres 401 el botón queda bloqueado con la cuenta atrás', async () => {
    mockLoginAlumno.mockResolvedValue(new Response(null, { status: 401 }));
    render(<InicioSesionCodigo {...props} />);

    await enviarCodigo('0000');
    await screen.findByText('Casi lo tienes');
    await enviarCodigo('0000');
    await waitFor(() => expect(mockLoginAlumno).toHaveBeenCalledTimes(2));
    await enviarCodigo('0000');
    await screen.findByText('Vamos paso a paso');

    expect(screen.getByRole('button', { name: /espera \d+s/i })).toBeDisabled();
    expect(mockLoginAlumno).toHaveBeenCalledTimes(3);
  });
});
