import { useEffect } from 'react';
import {
  FONTS,
  PALETTES,
  TEXT_SIZES,
  type AccessibilityPreferences,
  type SessionResponse,
} from '@agenda/shared';
import { leerPreferencias } from '../../lib/api/preferences';
import { useAccesibilidad } from './useAccesibilidad';

function esPreferencias(datos: unknown): datos is AccessibilityPreferences {
  if (typeof datos !== 'object' || datos === null) return false;
  const p = datos as AccessibilityPreferences;
  return TEXT_SIZES.includes(p.textSize) && FONTS.includes(p.font) && PALETTES.includes(p.palette);
}

/**
 * HU-60: al entrar, el alumno ve la app con las preferencias que le ha
 * configurado su tutor. Si la petición falla, se queda con las locales.
 * Para el resto de roles no hace nada.
 */
export function usePreferenciasPropias(sesion: SessionResponse): void {
  const { aplicarPreferencias } = useAccesibilidad();
  const { accessToken, user } = sesion;

  useEffect(() => {
    if (user.role !== 'student') return;

    let cancelada = false;
    leerPreferencias(accessToken, user.id)
      .then(async (respuesta) => {
        if (cancelada || !respuesta.ok) return;
        const datos: unknown = await respuesta.json();
        if (!cancelada && esPreferencias(datos)) aplicarPreferencias(datos);
      })
      .catch(() => {});
    return () => {
      cancelada = true;
    };
  }, [accessToken, user.id, user.role, aplicarPreferencias]);
}
