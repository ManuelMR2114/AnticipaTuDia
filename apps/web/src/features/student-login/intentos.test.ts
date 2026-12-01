// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { segundosDeEspera, useEsperaIntentos } from './intentos';

afterEach(() => {
  vi.useRealTimers();
});

describe('segundosDeEspera', () => {
  it('los dos primeros fallos no esperan: el alumnado puede equivocarse', () => {
    expect(segundosDeEspera(0)).toBe(0);
    expect(segundosDeEspera(1)).toBe(0);
    expect(segundosDeEspera(2)).toBe(0);
  });

  it('a partir del tercero la espera crece', () => {
    expect(segundosDeEspera(3)).toBe(10);
    expect(segundosDeEspera(4)).toBe(20);
    expect(segundosDeEspera(5)).toBe(40);
  });

  it('edge: la espera nunca pasa de 60 segundos', () => {
    expect(segundosDeEspera(6)).toBe(60);
    expect(segundosDeEspera(20)).toBe(60);
  });
});

describe('useEsperaIntentos', () => {
  it('tras tres fallos bloquea y la cuenta atrás termina', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useEsperaIntentos());

    act(() => result.current.registrarFallo());
    act(() => result.current.registrarFallo());
    expect(result.current.bloqueado).toBe(false);

    act(() => result.current.registrarFallo());
    expect(result.current.bloqueado).toBe(true);
    expect(result.current.segundosRestantes).toBe(10);

    act(() => vi.advanceTimersByTime(10_000));
    expect(result.current.bloqueado).toBe(false);
  });

  it('edge: un 429 del servidor bloquea aunque sea el primer fallo', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useEsperaIntentos());

    act(() => result.current.registrarBloqueoServidor());

    expect(result.current.bloqueado).toBe(true);
    expect(result.current.segundosRestantes).toBe(10);
  });
});
