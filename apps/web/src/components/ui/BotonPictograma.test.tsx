// @vitest-environment jsdom

/// <reference types="node" />
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import BotonPictograma from './BotonPictograma';
import {
  ACCION_POR_DIA_SEMANA,
  PICTOGRAMAS_NAVEGACION,
  rutaPictogramaNavegacion,
  type AccionNavegacion,
} from './pictogramasNavegacion';

describe('BotonPictograma', () => {
  it('muestra el pictograma de la acción y el texto del catálogo como nombre del botón', () => {
    const { container } = render(<BotonPictograma accion="pausar" />);

    const boton = screen.getByRole('button', { name: 'Pausar' });
    expect(boton).toHaveAttribute('type', 'button');
    const img = container.querySelector('img');
    expect(img).toHaveAttribute('src', '/pictogramas/navegacion/28649.png');
    // Decorativa: el lector de pantalla no repite "Pausar" dos veces
    expect(img).toHaveAttribute('alt', '');
  });

  it('permite cambiar el texto y dar un aria-label más concreto', () => {
    render(
      <BotonPictograma accion="iniciar" texto="Iniciar" aria-label="Iniciar tarea Desayunar" />,
    );

    const boton = screen.getByRole('button', { name: 'Iniciar tarea Desayunar' });
    expect(boton).toHaveTextContent('Iniciar');
  });

  it('pasa los eventos y el estado deshabilitado al botón', () => {
    const alPulsar = vi.fn();
    const { rerender } = render(<BotonPictograma accion="siguiente" onClick={alPulsar} />);

    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    expect(alPulsar).toHaveBeenCalledTimes(1);

    rerender(<BotonPictograma accion="siguiente" onClick={alPulsar} disabled />);
    expect(screen.getByRole('button', { name: 'Siguiente' })).toBeDisabled();
  });
});

describe('catálogo de pictogramas de navegación', () => {
  const acciones = Object.keys(PICTOGRAMAS_NAVEGACION) as AccionNavegacion[];

  it('cada acción tiene su PNG copiado en public/ (funciona sin conexión)', () => {
    const publico = resolve(__dirname, '../../../public');
    for (const accion of acciones) {
      expect(existsSync(resolve(publico, `.${rutaPictogramaNavegacion(accion)}`)), accion).toBe(
        true,
      );
    }
  });

  it('edge: dos acciones distintas no comparten pictograma', () => {
    const ids = acciones.map((a) => PICTOGRAMAS_NAVEGACION[a].arasaacId);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('los días siguen el orden de getDay(): 0 es domingo', () => {
    expect(ACCION_POR_DIA_SEMANA).toHaveLength(7);
    expect(ACCION_POR_DIA_SEMANA[0]).toBe('domingo');
    expect(ACCION_POR_DIA_SEMANA[new Date(2026, 11, 21).getDay()]).toBe('lunes');
  });
});
