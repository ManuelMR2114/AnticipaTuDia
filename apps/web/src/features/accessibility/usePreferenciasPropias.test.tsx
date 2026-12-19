// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useNavigate } from 'react-router';
import type { SessionResponse } from '@agenda/shared';
import AccesibilidadProvider from './AccesibilidadProvider';
import PreferenciasSesion from './PreferenciasSesion';
import { usePreferenciasPropias } from './usePreferenciasPropias';

const CLAVE = 'anticipatudia:accesibilidad';

function Pantalla({ sesion }: { sesion: SessionResponse | null }) {
  usePreferenciasPropias(sesion);
  return null;
}

function sesionDe(role: SessionResponse['user']['role'], id = 'alumno-1'): SessionResponse {
  return { accessToken: 'tok', refreshToken: 'r', user: { id, fullName: 'Leo', role } };
}

/** Responde con las preferencias del alumno de la URL; las de alumno-2 fallan. */
function fetchPorAlumno() {
  return vi.fn(async (url: string) => {
    if (String(url).includes('/alumno-2/')) return new Response('', { status: 503 });
    return new Response(
      JSON.stringify({ studentId: 'alumno-1', textSize: 'grande', font: 'noto-sans', palette: 'intensa' }),
      { status: 200 },
    );
  });
}

function html() {
  const { texto, fuente, contraste } = document.documentElement.dataset;
  return { texto, fuente, contraste };
}

const DISPOSITIVO = { texto: 'normal', fuente: 'sansation', contraste: 'normal' };

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
  sessionStorage.clear();
});

describe('usePreferenciasPropias (HU-60)', () => {
  it('el alumno ve la app con las preferencias que le guardó su tutor', async () => {
    const fetchFalso = fetchPorAlumno();
    vi.stubGlobal('fetch', fetchFalso);

    render(
      <AccesibilidadProvider>
        <Pantalla sesion={sesionDe('student')} />
      </AccesibilidadProvider>,
    );

    await waitFor(() => expect(document.documentElement.dataset.fuente).toBe('noto-sans'));
    expect(document.documentElement.dataset.texto).toBe('grande');
    expect(document.documentElement.dataset.contraste).toBe('alto');
    expect(String(fetchFalso.mock.calls[0][0])).toContain('/profiles/alumno-1/accessibility-prefs');
  });

  it('edge: para el personal no pide nada', () => {
    const fetchFalso = vi.fn();
    vi.stubGlobal('fetch', fetchFalso);

    render(
      <AccesibilidadProvider>
        <Pantalla sesion={sesionDe('tutor')} />
      </AccesibilidadProvider>,
    );

    expect(fetchFalso).not.toHaveBeenCalled();
  });

  it('las del alumno no se guardan en el navegador', async () => {
    vi.stubGlobal('fetch', fetchPorAlumno());

    render(
      <AccesibilidadProvider>
        <Pantalla sesion={sesionDe('student')} />
      </AccesibilidadProvider>,
    );

    await waitFor(() => expect(document.documentElement.dataset.fuente).toBe('noto-sans'));
    const guardado = JSON.parse(localStorage.getItem(CLAVE) ?? '{}') as Record<string, unknown>;
    expect(guardado).toMatchObject({ tamanoTexto: 'normal', fuente: 'sansation', altoContraste: false });
  });

  it('al cerrar la sesión del alumno se vuelve a las del dispositivo', async () => {
    vi.stubGlobal('fetch', fetchPorAlumno());

    const { rerender } = render(
      <AccesibilidadProvider>
        <Pantalla sesion={sesionDe('student')} />
      </AccesibilidadProvider>,
    );
    await waitFor(() => expect(document.documentElement.dataset.fuente).toBe('noto-sans'));

    rerender(
      <AccesibilidadProvider>
        <Pantalla sesion={null} />
      </AccesibilidadProvider>,
    );
    await waitFor(() => expect(html()).toEqual(DISPOSITIVO));
  });

  it('edge: el tutor que entra después no hereda las del alumno', async () => {
    vi.stubGlobal('fetch', fetchPorAlumno());

    const { rerender } = render(
      <AccesibilidadProvider>
        <Pantalla sesion={sesionDe('student')} />
      </AccesibilidadProvider>,
    );
    await waitFor(() => expect(document.documentElement.dataset.fuente).toBe('noto-sans'));

    rerender(
      <AccesibilidadProvider>
        <Pantalla sesion={sesionDe('tutor', 'tutor-1')} />
      </AccesibilidadProvider>,
    );
    await waitFor(() => expect(html()).toEqual(DISPOSITIVO));
  });

  it('edge: si fallan las del siguiente alumno, ve las del dispositivo y no las del anterior', async () => {
    vi.stubGlobal('fetch', fetchPorAlumno());

    const { rerender } = render(
      <AccesibilidadProvider>
        <Pantalla sesion={sesionDe('student')} />
      </AccesibilidadProvider>,
    );
    await waitFor(() => expect(document.documentElement.dataset.fuente).toBe('noto-sans'));

    rerender(
      <AccesibilidadProvider>
        <Pantalla sesion={sesionDe('student', 'alumno-2')} />
      </AccesibilidadProvider>,
    );
    await waitFor(() => expect(html()).toEqual(DISPOSITIVO));
  });
});

describe('PreferenciasSesion (HU-60)', () => {
  function jwtVigente(): string {
    const payload = btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600 }));
    return `cabecera.${payload}.firma`;
  }

  function CerrarSesion() {
    const navigate = useNavigate();
    return (
      <button
        type="button"
        onClick={() => {
          sessionStorage.removeItem('agenda.sesion');
          navigate('/');
        }}
      >
        Salir
      </button>
    );
  }

  it('sigue la sesión guardada: aplica las del alumno y las quita al salir', async () => {
    vi.stubGlobal('fetch', fetchPorAlumno());
    sessionStorage.setItem(
      'agenda.sesion',
      JSON.stringify({ ...sesionDe('student'), accessToken: jwtVigente() }),
    );

    render(
      <MemoryRouter initialEntries={['/agenda/alumno-1']}>
        <AccesibilidadProvider>
          <PreferenciasSesion />
          <CerrarSesion />
        </AccesibilidadProvider>
      </MemoryRouter>,
    );
    await waitFor(() => expect(document.documentElement.dataset.fuente).toBe('noto-sans'));

    fireEvent.click(screen.getByRole('button', { name: 'Salir' }));
    await waitFor(() => expect(html()).toEqual(DISPOSITIVO));
  });
});
