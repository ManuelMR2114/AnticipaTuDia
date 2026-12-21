import type { Palette } from '@agenda/shared';

export type NombreTema = Palette;

const CLAVE_TEMA_BASE = 'anticipa_tema';

export const TEMAS_DISPONIBLES: { id: NombreTema; nombre: string }[] = [
  { id: 'suave', nombre: 'Clásico' },
  { id: 'bosque', nombre: 'Bosque' },
  { id: 'oceano', nombre: 'Océano' },
];

function claveAlumno(studentId?: string) {
  return studentId ? `${CLAVE_TEMA_BASE}:${studentId}` : CLAVE_TEMA_BASE;
}

export function aplicarTema(tema: NombreTema, studentId?: string) {
  document.documentElement.dataset.tema = tema;
  if (!studentId) return;
  try {
    localStorage.setItem(claveAlumno(studentId), tema);
  } catch {
    // Ignorar
  }
}

export function leerTemaCacheAlumno(studentId?: string): NombreTema {
  if (!studentId) return 'suave';
  try {
    const valor = localStorage.getItem(claveAlumno(studentId));
    if (TEMAS_DISPONIBLES.some((t) => t.id === valor)) {
      return valor as NombreTema;
    }
  } catch {
    // Ignorar
  }
  return 'suave';
}