import { useLocation } from 'react-router';
import { leerSesion } from '../auth/session';
import { usePreferenciasPropias } from './usePreferenciasPropias';

/**
 * Sigue la sesión guardada y aplica o quita las preferencias del alumno (HU-60).
 * La sesión vive en sessionStorage, que no avisa de cambios: se vuelve a leer en
 * cada navegación (login, cierre de sesión...), por eso usa useLocation.
 */
export default function PreferenciasSesion() {
  useLocation();
  usePreferenciasPropias(leerSesion());
  return null;
}
