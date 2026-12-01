import { useEffect, useState } from 'react';

/**
 * Espera en cliente tras fallos seguidos de login de alumnado.
 * Es un complemento UX: la contención de verdad es el throttling
 * del backend (60/min por IP en /auth/*), verificado en AuthController.
 * Los dos primeros fallos no esperan (equivocarse es normal); después
 * la espera crece y se topa en 60 s.
 */
export function segundosDeEspera(fallos: number): number {
  if (fallos < 3) return 0;
  return Math.min(60, 10 * 2 ** (fallos - 3));
}

export interface EsperaIntentos {
  /** Segundos que quedan de espera (0 = puede intentarlo ya). */
  segundosRestantes: number;
  bloqueado: boolean;
  registrarFallo: () => void;
  /** El servidor ha dicho 429: espera completa aunque hubiera pocos fallos. */
  registrarBloqueoServidor: () => void;
}

export function useEsperaIntentos(): EsperaIntentos {
  const [fallos, setFallos] = useState(0);
  const [segundosRestantes, setSegundosRestantes] = useState(0);

  // Cuenta atrás de la espera, segundo a segundo.
  const hayEspera = segundosRestantes > 0;
  useEffect(() => {
    if (!hayEspera) return;
    const id = setInterval(
      () => setSegundosRestantes((s) => Math.max(0, s - 1)),
      1000,
    );
    return () => clearInterval(id);
  }, [hayEspera]);

  const registrarFallo = (): void => {
    const nuevos = fallos + 1;
    setFallos(nuevos);
    setSegundosRestantes(segundosDeEspera(nuevos));
  };

  const registrarBloqueoServidor = (): void => {
    setFallos((f) => Math.max(f, 3));
    setSegundosRestantes(segundosDeEspera(3));
  };

  return {
    segundosRestantes,
    bloqueado: segundosRestantes > 0,
    registrarFallo,
    registrarBloqueoServidor,
  };
}
