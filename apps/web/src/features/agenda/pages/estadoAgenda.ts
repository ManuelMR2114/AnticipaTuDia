// Contrato único de navegación de la agenda: todas las pantallas que se
// pasan datos por location.state usan estas claves y esta lectura validada,
// en vez de interfaces locales incompatibles con casts sin comprobar.

// Rutas de la agenda, tal y como están registradas en el router.
// (La grafía es /nueva, no /nueva-tarea: esa ruta no existe.)
export function rutaAgenda(estudianteId: string): string {
  return `/agenda/${estudianteId}`;
}

export function rutaNuevaTarea(estudianteId: string): string {
  return `${rutaAgenda(estudianteId)}/nueva`;
}

export function rutaModificarTarea(estudianteId: string): string {
  return `${rutaAgenda(estudianteId)}/modificar-tarea`;
}

export interface SubtareaDraft {
  id: string;
  titulo: string;
  descripcion?: string;
  pictogramaId?: string;
}

export interface TareaAgenda {
  id: string;
  titulo: string;
  diaTiempo: string; // Ej: "Hoy - 10:00"
  subtareas?: SubtareaDraft[];
}

export interface EstadoAgenda {
  nombreAlumno?: string;
  // Entrada a los formularios: tarea a editar y sus subtareas.
  fechaInicial?: string;
  tareaExistente?: TareaAgenda;
  subtareasExistentes?: SubtareaDraft[];
  // Salida de los formularios hacia la agenda: lo que se acaba de guardar.
  tareaGuardada?: TareaAgenda;
  subtareasGuardadas?: SubtareaDraft[];
}

function esTareaAgenda(valor: unknown): valor is TareaAgenda {
  if (typeof valor !== 'object' || valor === null) return false;
  const tarea = valor as Record<string, unknown>;
  return (
    typeof tarea.id === 'string' &&
    typeof tarea.titulo === 'string' &&
    typeof tarea.diaTiempo === 'string'
  );
}

function esSubtareaDraft(valor: unknown): valor is SubtareaDraft {
  if (typeof valor !== 'object' || valor === null) return false;
  const subtarea = valor as Record<string, unknown>;
  return typeof subtarea.id === 'string' && typeof subtarea.titulo === 'string';
}

function leerSubtareas(valor: unknown): SubtareaDraft[] | undefined {
  if (!Array.isArray(valor)) return undefined;
  return valor.filter(esSubtareaDraft);
}

/** Lee el location.state sin fiarse de su forma: lo malformado se descarta. */
export function leerEstadoAgenda(crudo: unknown): EstadoAgenda {
  if (typeof crudo !== 'object' || crudo === null) return {};
  const datos = crudo as Record<string, unknown>;

  return {
    nombreAlumno:
      typeof datos.nombreAlumno === 'string' ? datos.nombreAlumno : undefined,
    fechaInicial:
      typeof datos.fechaInicial === 'string' ? datos.fechaInicial : undefined,
    tareaExistente: esTareaAgenda(datos.tareaExistente)
      ? datos.tareaExistente
      : undefined,
    subtareasExistentes: leerSubtareas(datos.subtareasExistentes),
    tareaGuardada: esTareaAgenda(datos.tareaGuardada)
      ? datos.tareaGuardada
      : undefined,
    subtareasGuardadas: leerSubtareas(datos.subtareasGuardadas),
  };
}

/**
 * Aplica a la lista lo guardado en un formulario: si la tarea ya existe
 * (mismo id) la sustituye; si es nueva, la pone al principio.
 */
export function aplicarTareaGuardada(
  base: TareaAgenda[],
  tareaGuardada?: TareaAgenda,
  subtareasGuardadas?: SubtareaDraft[],
): TareaAgenda[] {
  if (!tareaGuardada) return base;

  const tarea: TareaAgenda = subtareasGuardadas
    ? { ...tareaGuardada, subtareas: subtareasGuardadas }
    : tareaGuardada;

  if (base.some((t) => t.id === tarea.id)) {
    return base.map((t) => (t.id === tarea.id ? tarea : t));
  }
  return [tarea, ...base];
}
