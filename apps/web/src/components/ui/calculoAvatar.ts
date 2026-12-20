// HU-67: imagen representativa de cada alumno, calculada a partir de su id.
// No se guarda nada en la base de datos: el mismo id da siempre el mismo
// animal y el mismo color, en cualquier pantalla y dispositivo.
// Pictogramas de ARASAAC copiados en public/avatares/ (funcionan sin conexión).

interface AnimalAvatar {
  /** Id del pictograma en ARASAAC. */
  arasaacId: number;
  nombre: string;
}

export const ANIMALES_AVATAR: readonly AnimalAvatar[] = [
  { arasaacId: 2517, nombre: 'perro' },
  { arasaacId: 2406, nombre: 'gato' },
  { arasaacId: 2351, nombre: 'conejo' },
  { arasaacId: 2449, nombre: 'león' },
  { arasaacId: 2372, nombre: 'elefante' },
  { arasaacId: 2437, nombre: 'jirafa' },
  { arasaacId: 2477, nombre: 'mono' },
  { arasaacId: 2488, nombre: 'oso' },
  { arasaacId: 2596, nombre: 'tortuga' },
  { arasaacId: 2490, nombre: 'pájaro' },
  { arasaacId: 2294, nombre: 'caballo' },
  { arasaacId: 2609, nombre: 'vaca' },
  { arasaacId: 2327, nombre: 'cerdito' },
  { arasaacId: 2543, nombre: 'rana' },
  { arasaacId: 2671, nombre: 'búho' },
  { arasaacId: 3243, nombre: 'pingüino' },
];

/** Fondos de la paleta de la app; clases completas para que Tailwind las genere. */
export const FONDOS_AVATAR: readonly string[] = [
  'bg-azul-claro',
  'bg-verde-agua',
  'bg-salmon',
  'bg-amarillo-pastel',
  'bg-rosa-palo',
  'bg-azul-principal',
];

export interface AvatarCalculado {
  src: string;
  animal: string;
  fondo: string;
}

/** FNV-1a de 32 bits: rápido, estable y bien repartido para ids tipo UUID. */
function hashTexto(texto: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < texto.length; i++) {
    hash ^= texto.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function avatarDeAlumno(studentId: string): AvatarCalculado {
  const hash = hashTexto(studentId);
  const animal = ANIMALES_AVATAR[hash % ANIMALES_AVATAR.length];
  const fondo = FONDOS_AVATAR[Math.floor(hash / ANIMALES_AVATAR.length) % FONDOS_AVATAR.length];
  return { src: `/avatares/${animal.arasaacId}.png`, animal: animal.nombre, fondo };
}
