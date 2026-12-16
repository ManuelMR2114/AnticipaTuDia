import type { StudentLoginMethod } from '@agenda/shared';

/**
 * Mientras el alumno no pulse "Cerrar sesión", al abrir la app de nuevo se le
 * lleva directamente a su pantalla de contraseña (PIN, patron o pictogramas),
 * Solo se guarda quien es y como entra. Nunca tokens ni contraseñas
 */
export interface AlumnoRecordado {
  id: string;
  fullName: string;
  loginMethod: StudentLoginMethod;
}

const CLAVE = 'agenda.alumnoRecordado';

// Métodos que tienen pantalla de login propia en FlujoAcceso.
const METODOS_CON_PANTALLA: StudentLoginMethod[] = ['pin', 'pictogram', 'pattern'];

function almacen(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null; // modo privado / almacenamiento bloqueado
  }
}

export function guardarAlumnoRecordado(alumno: AlumnoRecordado): void {
  try {
    almacen()?.setItem(CLAVE, JSON.stringify(alumno));
  } catch {
    // Cuota llena o almacenamiento bloqueado: la app funciona igual, solo no recuerda.
  }
}

/** Olvida al alumno: se llama al cerrar sesión. */
export function olvidarAlumnoRecordado(): void {
  try {
    almacen()?.removeItem(CLAVE);
  } catch {
    // Nada que hacer si el almacenamiento no está disponible.
  }
}

/** Devuelve el alumno recordado, o null si no hay, está corrupto o su método no tiene pantalla. */
export function leerAlumnoRecordado(): AlumnoRecordado | null {
  const crudo = almacen()?.getItem(CLAVE);
  if (!crudo) return null;

  try {
    const dato = JSON.parse(crudo) as Partial<AlumnoRecordado> | null;
    if (
      typeof dato?.id !== 'string' ||
      dato.id === '' ||
      typeof dato.fullName !== 'string' ||
      !dato.loginMethod ||
      !METODOS_CON_PANTALLA.includes(dato.loginMethod)
    ) {
      olvidarAlumnoRecordado();
      return null;
    }
    return { id: dato.id, fullName: dato.fullName, loginMethod: dato.loginMethod };
  } catch {
    olvidarAlumnoRecordado();
    return null;
  }
}