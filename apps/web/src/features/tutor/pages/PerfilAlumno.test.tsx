// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import type { SessionResponse } from '@agenda/shared';
import PerfilAlumno from './PerfilAlumno';
import VisualizacionAlumnos from './VisualizacionAlumnos';
import { useMisAlumnos } from '../hooks/useMisAlumnos';
import { guardarPreferencias, leerPreferencias } from '../../../lib/api/preferences';

vi.mock('../hooks/useMisAlumnos', () => ({ useMisAlumnos: vi.fn() }));
vi.mock('../../../lib/api/preferences', () => ({
  leerPreferencias: vi.fn(),
  guardarPreferencias: vi.fn(),
}));

const leer = vi.mocked(leerPreferencias);
const guardar = vi.mocked(guardarPreferencias);

const sesion: SessionResponse = {
  accessToken: 'tok',
  refreshToken: 'refresh',
  user: { id: 'tutor-1', fullName: 'Ana', role: 'tutor' },
};

const PREFS = {
  ana: { studentId: 'ana', textSize: 'normal', font: 'sansation', palette: 'suave' },
  leo: { studentId: 'leo', textSize: 'muy-grande', font: 'noto-sans', palette: 'intensa' },
};

const respuesta = (cuerpo: unknown, status = 200) =>
  new Response(JSON.stringify(cuerpo), { status });

function renderEn(ruta: string, s = sesion) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route path="/tutor/alumnos" element={<VisualizacionAlumnos sesion={s} />} />
        <Route path="/tutor/alumnos/:estudianteId/perfil" element={<PerfilAlumno sesion={s} />} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.resetAllMocks();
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
  leer.mockImplementation(async (_token, id) => respuesta(PREFS[id as 'ana' | 'leo']));
});

describe('HU-60: perfil del alumno', () => {
  it('PA-60.1, 60.2 y 60.3: del listado se llega a las preferencias de ese alumno', async () => {
    renderEn('/tutor/alumnos');
    fireEvent.click(screen.getByRole('link', { name: 'Ver el perfil de Leo' }));

    expect(screen.getByRole('heading', { name: 'Perfil de Leo' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Preferencias de accesibilidad' })).toBeInTheDocument();
    expect(await screen.findByRole('radio', { name: 'Muy grande' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Noto Sans' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Colores intensos' })).toBeChecked();
    expect(leer).toHaveBeenCalledWith('tok', 'leo');
  });

  it('PA-60.4: cada cambio se guarda solo, enviando únicamente ese campo', async () => {
    guardar.mockResolvedValue(respuesta({ ...PREFS.ana, textSize: 'grande' }));
    renderEn('/tutor/alumnos/ana/perfil');

    fireEvent.click(await screen.findByRole('radio', { name: 'Grande' }));

    expect(await screen.findByText('Cambios guardados')).toBeInTheDocument();
    expect(guardar).toHaveBeenCalledExactlyOnceWith('tok', 'ana', { textSize: 'grande' });
    expect(screen.getByRole('radio', { name: 'Grande' })).toBeChecked();
  });

  it('si el guardado falla avisa y vuelve al último valor guardado', async () => {
    guardar.mockResolvedValue(respuesta({}, 503));
    renderEn('/tutor/alumnos/ana/perfil');

    fireEvent.click(await screen.findByRole('radio', { name: 'Colores intensos' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Servicio no disponible');
    expect(screen.getByRole('radio', { name: 'Colores suaves' })).toBeChecked();
    expect(screen.queryByText('Cambios guardados')).not.toBeInTheDocument();
  });

  it('dos cambios seguidos se envían en orden, sin solaparse', async () => {
    let terminarPrimero = (_r: Response) => {};
    guardar.mockReturnValueOnce(new Promise((resolve) => (terminarPrimero = resolve)));
    guardar.mockResolvedValueOnce(respuesta({ ...PREFS.ana, textSize: 'muy-grande' }));
    renderEn('/tutor/alumnos/ana/perfil');

    fireEvent.click(await screen.findByRole('radio', { name: 'Grande' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Muy grande' }));
    await waitFor(() => expect(guardar).toHaveBeenCalledTimes(1));

    terminarPrimero(respuesta({ ...PREFS.ana, textSize: 'grande' }));
    expect(await screen.findByText('Cambios guardados')).toBeInTheDocument();
    expect(guardar).toHaveBeenLastCalledWith('tok', 'ana', { textSize: 'muy-grande' });
    expect(screen.getByRole('radio', { name: 'Muy grande' })).toBeChecked();
  });

  it('un alumno que no es suyo muestra el error y ninguna opción', async () => {
    leer.mockResolvedValue(respuesta({}, 403));
    renderEn('/tutor/alumnos/ajeno/perfil');

    expect(await screen.findByRole('alert')).toHaveTextContent('No tienes acceso');
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
  });

  it('familia y profesorado no ven el enlace al perfil', () => {
    renderEn('/tutor/alumnos', { ...sesion, user: { ...sesion.user, role: 'family' } });
    expect(screen.queryByRole('link', { name: /perfil/i })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver la agenda de Leo' })).toBeInTheDocument();
  });
});
