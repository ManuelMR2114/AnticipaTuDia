import type { FocusEvent, KeyboardEvent, MouseEvent } from 'react';

/**
 * Props para el contenedor de un buscador con desplegable: lo cierra cuando el
 * foco sale del buscador (al pulsar o tabular a otro campo) y con la tecla Escape.
 */
export function cerrarAlSalir(cerrar: () => void) {
  return {
    onBlur: (e: FocusEvent<HTMLElement>) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) cerrar();
    },
    onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
      if (e.key === 'Escape') cerrar();
    },
  };
}

/**
 * Para la lista del desplegable: al pulsar una opción el foco se queda en el
 * buscador, así el desplegable no se cierra antes de que la opción reciba el clic
 * (en Safari los botones no toman el foco al pulsarlos).
 */
export const mantenerFocoEnBuscador = {
  onMouseDown: (e: MouseEvent<HTMLElement>) => e.preventDefault(),
};
