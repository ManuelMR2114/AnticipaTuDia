import type { Task } from '@agenda/shared';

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

export function rutaBorrarTarea(estudianteId: string): string {
  return `${rutaAgenda(estudianteId)}/borrar-tarea`;
}



export interface SubtareaDraft {
  id: string;
  titulo: string;
  descripcion?: string;
  pictogramaId?: string;
}

export type RecurrenciaTarea = 'puntual' | 'diaria' | 'semanal' | 'mensual';

export interface TareaAgenda {
  id: string;
  titulo: string;
  diaTiempo: string; // Ej: "Hoy - 10:00" (solo para mostrar)
  fechaIso: string; // Fecha real (AAAA-MM-DD) con la que se filtra por periodo
  descripcion?: string;
  pictogramaId?: string;
  recurrencia?: RecurrenciaTarea;
  subtareas?: SubtareaDraft[];
}

export interface DatosTareaFormulario {
  titulo: string;
  fecha: string;
  horaInicio: string;
  horaFin: string;
}

/** Validación del formulario de tarea. Devuelve el mensaje o null si vale. */
export function validarTarea(datos: DatosTareaFormulario, hoyIso: string): string | null {
  if (!datos.titulo.trim()) return 'Escribe un nombre para la tarea.';
  if (!datos.fecha) return 'Elige una fecha para la tarea.';
  if (datos.fecha < hoyIso) return 'La fecha no puede ser anterior a hoy.';
  if (!datos.horaInicio || !datos.horaFin || datos.horaInicio >= datos.horaFin) {
    return 'La hora de fin debe ser posterior a la de inicio.';
  }
  return null;
}

export type PeriodoAgenda = 'hoy' | 'semana' | 'mes';

/** Convierte una Task de la API en la tarea que pinta la agenda. */
export function tareaDesdeApi(task: Task, hoy: Date = new Date()): TareaAgenda {
  const fechaIso = task.dueAt ? task.dueAt.slice(0, 10) : aFechaIso(hoy);
  const hora = task.dueAt ? task.dueAt.slice(11, 16) : '09:00';
  return {
    id: task.id,
    titulo: task.title,
    diaTiempo: `${fechaIso} - ${hora}`,
    fechaIso,
    descripcion: task.description ?? undefined,
    subtareas: (task.subtasks ?? []).map((s) => ({ id: s.id, titulo: s.title })),
  };
}

/** Fecha local en formato AAAA-MM-DD (sin pasar por UTC). */
export function aFechaIso(fecha: Date): string {
  const y = fecha.getFullYear();
  const m = String(fecha.getMonth() + 1).padStart(2, '0');
  const d = String(fecha.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function coincideConDia(t: TareaAgenda, objetivoIso: string): boolean {
  if (t.fechaIso === objetivoIso) return true;
  if (t.recurrencia === 'diaria') return t.fechaIso <= objetivoIso;
  if (t.recurrencia === 'semanal') {
    const dTarea = new Date(`${t.fechaIso}T00:00:00`);
    const dObj = new Date(`${objetivoIso}T00:00:00`);
    return t.fechaIso <= objetivoIso && dTarea.getDay() === dObj.getDay();
  }
  if (t.recurrencia === 'mensual') {
    return t.fechaIso <= objetivoIso && t.fechaIso.slice(8, 10) === objetivoIso.slice(8, 10);
  }
  return false;
}

/**
 * Filtra por periodo usando fechaIso (y recurrencia cuando aplica).
 * Si hay un día concreto elegido, manda ese día sobre el periodo.
 * La semana va de lunes a domingo.
 */
export function filtrarTareasPorPeriodo(
  tareas: TareaAgenda[],
  periodo: PeriodoAgenda,
  hoy: Date,
  diaIso?: string | null,
): TareaAgenda[] {
  if (diaIso) {
    return tareas.filter((t) => coincideConDia(t, diaIso));
  }

  const hoyIso = aFechaIso(hoy);
  if (periodo === 'hoy') {
    return tareas.filter((t) => coincideConDia(t, hoyIso));
  }

  if (periodo === 'mes') {
    const mes = hoyIso.slice(0, 7);
    const ultimoDiaMes = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0).getDate();
    const finMesIso = `${mes}-${String(ultimoDiaMes).padStart(2, '0')}`;
    return tareas.filter(
      (t) =>
        t.fechaIso.slice(0, 7) === mes ||
        (t.recurrencia === 'diaria' && t.fechaIso <= finMesIso) ||
        ((t.recurrencia === 'semanal' || t.recurrencia === 'mensual') && t.fechaIso <= finMesIso),
    );
  }

  // Semana lunes-domingo que contiene a hoy.
  const lunes = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  const desplazamiento = (lunes.getDay() + 6) % 7; // domingo getDay=0 -> 6
  lunes.setDate(lunes.getDate() - desplazamiento);
  const domingo = new Date(lunes);
  domingo.setDate(domingo.getDate() + 6);
  const desde = aFechaIso(lunes);
  const hasta = aFechaIso(domingo);

  return tareas.filter(
    (t) =>
      (t.fechaIso >= desde && t.fechaIso <= hasta) ||
      (t.recurrencia === 'diaria' && t.fechaIso <= hasta) ||
      (t.recurrencia === 'semanal' && t.fechaIso <= hasta),
  );
}

export interface EstadoAgenda {
  nombreAlumno?: string;
  // Entrada a los formularios: tarea a editar/ver y sus subtareas.
  fechaInicial?: string;
  tareaExistente?: TareaAgenda;
  subtareasExistentes?: SubtareaDraft[];
  soloLectura?: boolean;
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
    typeof tarea.diaTiempo === 'string' &&
    typeof tarea.fechaIso === 'string'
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
    soloLectura:
      typeof datos.soloLectura === 'boolean' ? datos.soloLectura : undefined,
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