import type { StudentLoginMethod } from '@agenda/shared';

/**
 * Mientras el alumno no pulse "Cerrar sesión", al abrir la app de nuevo se le
 * lleva directamente a su pantalla de contraseña (PIN, patron o pictogramas),
 * Solo se guarda quien es y como entra. Nunca tokens ni contraseñas
 */
// Métodos que tienen pantalla de login propia en FlujoAcceso ('password' aún no).
export type MetodoConPantalla = Extract<StudentLoginMethod, 'pin' | 'pictogram' | 'pattern'>;

export interface AlumnoRecordado {
  id: string;
  fullName: string;
  loginMethod: MetodoConPantalla;
}
const CLAVE = 'agenda.alumnoRecordado';

// Métodos que tienen pantalla de login propia en FlujoAcceso.
const METODOS_CON_PANTALLA: readonly MetodoConPantalla[] = ['pin', 'pictogram', 'pattern'];

/** Comprueba (y estrecha el tipo) que un método de acceso tiene pantalla de login. */
export function esMetodoConPantalla(metodo: unknown): metodo is MetodoConPantalla {
  return METODOS_CON_PANTALLA.some((m) => m === metodo);
}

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
      !esMetodoConPantalla(dato.loginMethod)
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