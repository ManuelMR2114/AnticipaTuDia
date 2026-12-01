import { describe, expect, it } from 'vitest';
import type { SessionResponse, UserRole } from '@agenda/shared';
import { destinoTrasLogin } from './destino';

function sesionCon(role: UserRole, id = 'user-1'): SessionResponse {
  return {
    accessToken: 'tok',
    refreshToken: 'refresh',
    user: { id, fullName: 'Persona', role },
  };
}

describe('destinoTrasLogin', () => {
  it('un alumno va a su propia agenda', () => {
    expect(destinoTrasLogin(sesionCon('student', 'alumno-7'))).toBe('/agenda/alumno-7');
  });

  it('admin va a /admin y tutor a /tutor', () => {
    expect(destinoTrasLogin(sesionCon('admin'))).toBe('/admin');
    expect(destinoTrasLogin(sesionCon('tutor'))).toBe('/tutor');
  });

  it('familia, profesor y especialista van a sus alumnos', () => {
    expect(destinoTrasLogin(sesionCon('family'))).toBe('/mis-alumnos');
    expect(destinoTrasLogin(sesionCon('teacher'))).toBe('/mis-alumnos');
    expect(destinoTrasLogin(sesionCon('specialist'))).toBe('/mis-alumnos');
  });

  it('edge: un alumno sin id no tiene destino (nunca a la agenda de otro)', () => {
    const sesion = sesionCon('student', '');
    expect(destinoTrasLogin(sesion)).toBeNull();
  });

  it('edge: un rol desconocido no tiene destino silencioso', () => {
    const sesion = sesionCon('student');
    sesion.user.role = 'inventado' as UserRole;
    expect(destinoTrasLogin(sesion)).toBeNull();
  });
});
