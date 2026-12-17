// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, waitFor } from '@testing-library/react';
import type { SessionResponse } from '@agenda/shared';
import AccesibilidadProvider from './AccesibilidadProvider';
import { usePreferenciasPropias } from './usePreferenciasPropias';

function Pantalla({ sesion }: { sesion: SessionResponse }) {
  usePreferenciasPropias(sesion);
  return null;
}

function sesionDe(role: SessionResponse['user']['role']): SessionResponse {
  return { accessToken: 'tok', refreshToken: 'r', user: { id: 'alumno-1', fullName: 'Leo', role } };
}

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe('usePreferenciasPropias (HU-60)', () => {
  it('el alumno ve la app con las preferencias que le guardó su tutor', async () => {
    const fetchFalso = vi.fn(async (_url: string) =>
      new Response(
        JSON.stringify({ studentId: 'alumno-1', textSize: 'grande', font: 'noto-sans', palette: 'intensa' }),
        { status: 200 },
      ),
    );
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
});
