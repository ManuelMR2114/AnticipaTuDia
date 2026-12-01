import type { SessionResponse } from '@agenda/shared';

/**
 * A dónde va cada rol tras iniciar sesión. Es la única fuente de verdad:
 * la usan tanto FlujoAcceso (al entrar) como el router (al abrir `/`
 * con una sesión ya guardada), para que no vuelvan a divergir.
 *
 * Devuelve null si el rol no tiene destino: quien llama debe avisar
 * al usuario, nunca dejarlo en silencio en el formulario de login.
 */
export function destinoTrasLogin(sesion: SessionResponse): string | null {
  switch (sesion.user.role) {
    case 'student':
      // Solo a su propia agenda; sin id no hay destino seguro.
      return sesion.user.id ? `/agenda/${sesion.user.id}` : null;
    case 'admin':
      return '/admin';
    case 'tutor':
      return '/tutor';
    case 'family':
    case 'teacher':
    case 'specialist':
      return '/mis-alumnos';
    default:
      return null;
  }
}
