// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import AppRouter from './router';
import Providers from './providers';

function jwtVigente(): string {
  const payload = btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600 }));
  return `cabecera.${payload}.firma`;
}

afterEach(() => {
  sessionStorage.clear();
  vi.unstubAllGlobals();
});

describe('AppRouter', () => {
  // Regresión: el destino de "/" se calculaba al montar el router. Tras recargar
  // con sesión y cerrar sesión, "/" seguía mandando al panel y el panel a "/".
  it('cerrar sesión tras abrir la app con una sesión guardada lleva al inicio', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('[]', { status: 200 })));
    sessionStorage.setItem(
      'agenda.sesion',
      JSON.stringify({
        accessToken: jwtVigente(),
        refreshToken: 'r',
        user: { id: 'tutor-1', fullName: 'Ana', role: 'tutor' },
      }),
    );

    render(
      <MemoryRouter initialEntries={['/']}>
        <Providers>
          <AppRouter />
        </Providers>
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole('button', { name: /cerrar sesión/i }));

    // Selección de rol: el inicio de la app sin sesión.
    expect(await screen.findByRole('button', { name: /estudiante/i })).toBeInTheDocument();
    expect(sessionStorage.getItem('agenda.sesion')).toBeNull();
  });
});
