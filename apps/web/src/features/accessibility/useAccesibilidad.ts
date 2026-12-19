import { createContext, useContext } from 'react';
import type { AccessibilityPreferences, Font } from '@agenda/shared';


//niveles posibles de tamaño (escala 1, 1.15 y 1.3)
export type TamanoTexto = 'normal' | 'grande' | 'muy-grande';


//expone el contexto a a cualquier componente de la app
export interface AccesibilidadContexto {

  tamanoTexto: TamanoTexto;
  altoContraste: boolean;
  fuente: Font;

  /*pasa de normal a grande a muy grande a normal */
  alternarTamanoTexto: () => void;
  alternarContraste: () => void;
  /**
   * Aplica las preferencias del alumno guardadas en la API (HU-60). Solo duran
   * en memoria; no sustituyen a las del dispositivo.
   */
  aplicarPreferencias: (preferencias: AccessibilityPreferences) => void;
  /** Quita las del alumno y vuelve a las del dispositivo (al cerrar su sesión). */
  restablecerPreferencias: () => void;
}

//context compartido 
export const ContextoAccesibilidad = createContext<AccesibilidadContexto | null>(null);

//para poder leer y cambiar las preferencias desde cualquier componente 
export function useAccesibilidad(): AccesibilidadContexto {
  const contexto = useContext(ContextoAccesibilidad);

  //si se usa fuera del provider avisamos para facilitar ver el error 
  if (!contexto) {
    throw new Error('useAccesibilidad debe usarse dentro de <AccesibilidadProvider>');
  }
  return contexto;
}