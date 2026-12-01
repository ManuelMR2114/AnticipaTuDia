// @vitest-environment jsdom

import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useParams } from 'react-router';
import type { SessionResponse, UserRole } from '@agenda/shared';
import RutaProtegida from './RutaProtegida';
import RutaAgendaPropia from './RutaAgendaPropia';
import { leerSesion, ROLES_AGENDA } from '../session';

vi.mock('../session', () => ({
  leerSesion: vi.fn(),
  ROLES_AGENDA: ['student', 'tutor', 'teacher', 'specialist', 'family'],
}));

const mockLeerSesion = vi.mocked(leerSesion);

function sesionCon(role: UserRole, id = 'alumno-1'): SessionResponse {
  return {
    accessToken: 'tok',
    refreshToken: 'refresh',
    user: { id, fullName: 'Persona', role },
  };
}

function MarcadorAgenda() {
  const { estudianteId } = useParams();
  return <p>Agenda de {estudianteId}</p>;
}

function renderAgenda(estudianteId: string) {
  return render(
    <MemoryRouter initialEntries={[`/agenda/${estudianteId}`]}>
      <Routes>
        <Route path="/" element={<p>Pantalla de acceso</p>} />
        <Route element={<RutaProtegida roles={[...ROLES_AGENDA]} />}>
          <Route element={<RutaAgendaPropia />}>
            <Route path="/agenda/:estudianteId" element={<p>Agenda visible</p>} />
          </Route>
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe('RutaAgenda (guard de /agenda/*)', () => {
  it('sin sesión no muestra la agenda y lleva al acceso', () => {
    mockLeerSesion.mockReturnValue(null);

    renderAgenda('alumno-1');

    expect(screen.getByText('Pantalla de acceso')).toBeInTheDocument();
    expect(screen.queryByText('Agenda visible')).not.toBeInTheDocument();
  });

  it('un alumno ve su propia agenda', () => {
    mockLeerSesion.mockReturnValue(sesionCon('student', 'alumno-1'));

    renderAgenda('alumno-1');

    expect(screen.getByText('Agenda visible')).toBeInTheDocument();
  });

  it('edge: un alumno que abre la agenda de otro es llevado a la suya', () => {
    mockLeerSesion.mockReturnValue(sesionCon('student', 'alumno-1'));

    render(
      <MemoryRouter initialEntries={['/agenda/alumno-2']}>
        <Routes>
          <Route element={<RutaProtegida roles={[...ROLES_AGENDA]} />}>
            <Route element={<RutaAgendaPropia />}>
              <Route path="/agenda/:estudianteId" element={<MarcadorAgenda />} />
            </Route>
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText('Agenda de alumno-1')).toBeInTheDocument();
    expect(screen.queryByText('Agenda de alumno-2')).not.toBeInTheDocument();
  });

  it('un tutor puede abrir la agenda de un alumno (el vínculo lo valida la API)', () => {
    mockLeerSesion.mockReturnValue(sesionCon('tutor', 'tutor-1'));

    renderAgenda('alumno-9');

    expect(screen.getByText('Agenda visible')).toBeInTheDocument();
  });

  it('edge: un admin no entra en la agenda (la API tampoco se lo permite)', () => {
    mockLeerSesion.mockReturnValue(sesionCon('admin', 'admin-1'));

    renderAgenda('alumno-1');

    expect(screen.getByText('Pantalla de acceso')).toBeInTheDocument();
    expect(screen.queryByText('Agenda visible')).not.toBeInTheDocument();
  });
});
