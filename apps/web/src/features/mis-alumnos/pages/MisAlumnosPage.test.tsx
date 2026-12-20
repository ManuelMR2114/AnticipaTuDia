// @vitest-environment jsdom

import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import type { SessionResponse } from '@agenda/shared';
import MisAlumnosPage from './MisAlumnosPage';
import { useMisAlumnos } from '../../tutor/hooks/useMisAlumnos';

vi.mock('../../tutor/hooks/useMisAlumnos', () => ({ useMisAlumnos: vi.fn() }));

const mockUseMisAlumnos = vi.mocked(useMisAlumnos);

const sesion: SessionResponse = {
  accessToken: 'tok',
  refreshToken: 'refresh',
  user: { id: 'familia-1', fullName: 'Madre', role: 'family' },
};

function renderPagina() {
  return render(
    <MemoryRouter>
      <MisAlumnosPage sesion={sesion} />
    </MemoryRouter>,
  );
}

describe('MisAlumnosPage', () => {
  it('muestra los alumnos vinculados con enlace a su agenda', () => {
    mockUseMisAlumnos.mockReturnValue({
      alumnos: [
        { studentId: 'alumno-1', fullName: 'Leo', relation: 'family', pending: 1, started: 0, completed: 2 },
      ],
      cargando: false,
      error: '',
    });

    renderPagina();

    expect(screen.getByText('Leo')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver la agenda de Leo' })).toHaveAttribute(
      'href',
      '/agenda/alumno-1',
    );
    expect(screen.getByRole('button', { name: /cerrar sesión/i })).toBeInTheDocument();
  });

  it('HU-67: cada alumno de la lista lleva su avatar', () => {
    mockUseMisAlumnos.mockReturnValue({
      alumnos: [
        { studentId: 'alumno-1', fullName: 'Leo', relation: 'family', pending: 0, started: 0, completed: 0 },
        { studentId: 'alumno-2', fullName: 'Ana', relation: 'family', pending: 0, started: 0, completed: 0 },
      ],
      cargando: false,
      error: '',
    });

    const { container } = renderPagina();

    const avatares = [...container.querySelectorAll('li img')];
    expect(avatares).toHaveLength(2);
    for (const img of avatares) {
      expect(img.getAttribute('src')).toMatch(/^\/avatares\/\d+\.png$/);
      // El nombre ya está escrito al lado: la imagen no lo repite al lector de pantalla
      expect(img).toHaveAttribute('alt', '');
    }
  });

  it('edge: sin alumnos vinculados muestra el estado vacío, no un error', () => {
    mockUseMisAlumnos.mockReturnValue({ alumnos: [], cargando: false, error: '' });

    renderPagina();

    expect(screen.getByText(/todavía no tienes alumnos asignados/i)).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('edge: si la carga falla muestra el error', () => {
    mockUseMisAlumnos.mockReturnValue({
      alumnos: [],
      cargando: false,
      error: 'No se pudo cargar la lista de alumnos',
    });

    renderPagina();

    expect(screen.getByRole('alert')).toHaveTextContent(
      'No se pudo cargar la lista de alumnos',
    );
  });
});
