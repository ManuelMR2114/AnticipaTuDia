import { useEffect, useRef } from 'react';
import {
  FONTS,
  PALETTES,
  TEXT_SIZES,
  type AccessibilityPreferences,
  type SessionResponse,
} from '@agenda/shared';
import { leerPreferencias } from '../../lib/api/preferences';
import { useAccesibilidad } from './useAccesibilidad';

function esPreferencias(datos: unknown, studentId: string): datos is AccessibilityPreferences {
  if (typeof datos !== 'object' || datos === null) return false;
  const p = datos as AccessibilityPreferences;
  return (
    p.studentId === studentId &&
    TEXT_SIZES.includes(p.textSize) &&
    FONTS.includes(p.font) &&
    PALETTES.includes(p.palette)
  );
}

/**
 * HU-60: mientras haya un alumno con sesión, la app se ve con las preferencias
 * que le ha configurado su tutor (profiles.accessibility_prefs). Sin sesión, o
 * con la de otro rol, se vuelve a las del dispositivo. Si la petición falla, el
 * alumno ve las del dispositivo, nunca las de otro alumno.
 */
export function usePreferenciasPropias(sesion: SessionResponse | null): void {
  const { aplicarPreferencias, restablecerPreferencias } = useAccesibilidad();
  const userId = sesion?.user.id;
  const role = sesion?.user.role;

  // El token se renueva sin cambiar de usuario: no hace falta volver a pedirlas
  const token = useRef(sesion?.accessToken);
  useEffect(() => {
    token.current = sesion?.accessToken;
  });

  useEffect(() => {
    // Cambio de usuario (o cierre de sesión): fuera las del anterior
    restablecerPreferencias();
    if (role !== 'student' || !userId || !token.current) return;

    let cancelada = false;
    leerPreferencias(token.current, userId)
      .then(async (respuesta) => {
        if (cancelada || !respuesta.ok) return;
        const datos: unknown = await respuesta.json();
        if (!cancelada && esPreferencias(datos, userId)) aplicarPreferencias(datos);
      })
      .catch(() => {});
    return () => {
      cancelada = true;
    };
  }, [userId, role, aplicarPreferencias, restablecerPreferencias]);
}
