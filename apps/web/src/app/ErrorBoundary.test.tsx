// @vitest-environment jsdom

import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import ErrorBoundary from './ErrorBoundary';

let debeExplotar = true;

function Bomba() {
  if (debeExplotar) throw new Error('boom de prueba');
  return <p>Contenido sano</p>;
}

describe('ErrorBoundary', () => {
  it('sin errores muestra el contenido tal cual', () => {
    debeExplotar = false;
    render(
      <ErrorBoundary>
        <Bomba />
      </ErrorBoundary>,
    );

    expect(screen.getByText('Contenido sano')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('si un hijo explota muestra el aviso con opciones, no pantalla en blanco', () => {
    debeExplotar = true;
    vi.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <ErrorBoundary>
        <Bomba />
      </ErrorBoundary>,
    );

    expect(screen.getByRole('heading')).toHaveTextContent(/algo no ha salido bien/i);
    expect(screen.getByRole('alert')).toHaveTextContent(/ha ocurrido un error/i);
    expect(screen.getByRole('button', { name: /reintentar/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /recargar/i })).toBeInTheDocument();
  });

  it('edge: al reintentar vuelve a mostrar el contenido si ya no explota', () => {
    debeExplotar = true;
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <ErrorBoundary>
        <Bomba />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toBeInTheDocument();

    debeExplotar = false;
    fireEvent.click(screen.getByRole('button', { name: /reintentar/i }));

    expect(screen.getByText('Contenido sano')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
