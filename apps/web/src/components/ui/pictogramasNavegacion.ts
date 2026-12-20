// HU-69: pictogramas para moverse por la app sin depender de la lectura.
// Cada acción tiene un único pictograma de ARASAAC en toda la app (ver
// docs/hu69-pictogramas-navegacion.md). Los PNG están copiados en
// public/pictogramas/navegacion/ para que funcionen sin conexión.

export type AccionNavegacion =
  // Acceso
  | 'estudiante'
  | 'tutor'
  | 'familia'
  | 'administrador'
  | 'clase'
  | 'volver'
  | 'anterior'
  | 'siguiente'
  | 'borrar'
  | 'entrar'
  // Agenda
  | 'agenda'
  | 'salir'
  | 'hoy'
  | 'semana'
  | 'mes'
  | 'lunes'
  | 'martes'
  | 'miercoles'
  | 'jueves'
  | 'viernes'
  | 'sabado'
  | 'domingo'
  | 'ver'
  | 'editar'
  | 'anadir'
  // Recorrido de una tarea
  | 'iniciar'
  | 'masTarde'
  | 'pausar'
  | 'continuar'
  | 'cancelar'
  | 'terminar'
  | 'si'
  | 'no'
  // Accesibilidad
  | 'textoGrande';

interface PictogramaNavegacion {
  /** Id del pictograma en ARASAAC (https://arasaac.org/pictograms/es/<id>). */
  arasaacId: number;
  /** Palabra corta que acompaña al pictograma, como apoyo para quien lee. */
  texto: string;
}

export const PICTOGRAMAS_NAVEGACION: Record<AccionNavegacion, PictogramaNavegacion> = {
  estudiante: { arasaacId: 32666, texto: 'Estudiante' },
  tutor: { arasaacId: 2457, texto: 'Tutor' },
  familia: { arasaacId: 2392, texto: 'Familia' },
  administrador: { arasaacId: 7190, texto: 'Administrador' },
  clase: { arasaacId: 32446, texto: 'Clase' },
  volver: { arasaacId: 31748, texto: 'Volver' },
  anterior: { arasaacId: 27319, texto: 'Anterior' },
  siguiente: { arasaacId: 27331, texto: 'Siguiente' },
  borrar: { arasaacId: 2286, texto: 'Borrar' },
  entrar: { arasaacId: 2742, texto: 'Entrar' },

  agenda: { arasaacId: 5898, texto: 'Tareas' },
  salir: { arasaacId: 2806, texto: 'Salir' },
  hoy: { arasaacId: 7131, texto: 'Hoy' },
  semana: { arasaacId: 24601, texto: 'Semana' },
  mes: { arasaacId: 37724, texto: 'Mes' },
  lunes: { arasaacId: 6554, texto: 'Lunes' },
  martes: { arasaacId: 6557, texto: 'Martes' },
  miercoles: { arasaacId: 6563, texto: 'Miércoles' },
  jueves: { arasaacId: 6536, texto: 'Jueves' },
  viernes: { arasaacId: 6629, texto: 'Viernes' },
  sabado: { arasaacId: 6605, texto: 'Sábado' },
  domingo: { arasaacId: 6478, texto: 'Domingo' },
  ver: { arasaacId: 2474, texto: 'Ver' },
  editar: { arasaacId: 2380, texto: 'Editar' },
  anadir: { arasaacId: 3220, texto: 'Añadir' },

  iniciar: { arasaacId: 5431, texto: 'Empezar' },
  masTarde: { arasaacId: 32749, texto: 'Más tarde' },
  pausar: { arasaacId: 28649, texto: 'Pausar' },
  continuar: { arasaacId: 24998, texto: 'Continuar' },
  cancelar: { arasaacId: 27393, texto: 'Cancelar' },
  terminar: { arasaacId: 5358, texto: 'Terminar' },
  si: { arasaacId: 5584, texto: 'Sí' },
  no: { arasaacId: 5526, texto: 'No' },

  textoGrande: { arasaacId: 4658, texto: 'Letra grande' },
};

/** Días en el orden de getDay() (0 = domingo), para elegir el pictograma de una fecha. */
export const ACCION_POR_DIA_SEMANA: readonly AccionNavegacion[] = [
  'domingo',
  'lunes',
  'martes',
  'miercoles',
  'jueves',
  'viernes',
  'sabado',
];

export function rutaPictogramaNavegacion(accion: AccionNavegacion): string {
  return `/pictogramas/navegacion/${PICTOGRAMAS_NAVEGACION[accion].arasaacId}.png`;
}
