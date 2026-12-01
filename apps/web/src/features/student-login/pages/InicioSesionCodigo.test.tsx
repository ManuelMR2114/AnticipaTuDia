// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import InicioSesionCodigo from './InicioSesionCodigo';
import { loginAlumno } from '../../../lib/api/auth';

vi.mock('../../../components/layout/PanelLateral', () => ({
  default: () => <div data-testid="panel-lateral" />,
}));

vi.mock('../../accessibility/BotonAccesibilidad', () => ({
  default: () => <div data-testid="boton-accesibilidad" />,
}));

vi.mock('../../../lib/api/auth', () => ({ loginAlumno: vi.fn() }));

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
  fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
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
    await screen.findByText(/código incorrecto/i);
    await enviarCodigo('0000');
    await screen.findByText(/código incorrecto/i);
    await enviarCodigo('0000');
    await screen.findByText(/código incorrecto/i);

    expect(screen.getByRole('button', { name: /espera \d+s/i })).toBeDisabled();
    expect(mockLoginAlumno).toHaveBeenCalledTimes(3);
  });
});
