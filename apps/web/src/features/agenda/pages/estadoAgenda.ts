import type { SubtaskMediaType, Task, TaskStatus } from '@agenda/shared';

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
  /** Enlace a una foto, un vídeo o un audio de apoyo para el paso. */
  multimediaUrl?: string;
  multimediaTipo?: SubtaskMediaType;
  /** Estado en la API (solo en pasos que vienen de ella). */
  estado?: TaskStatus;
}

export type RecurrenciaTarea = 'puntual' | 'diaria' | 'semanal' | 'mensual';

export interface TareaAgenda {
  id: string;
  titulo: string;
  diaTiempo: string; // Ej: "2026-12-01 · 09:00 - 10:00"
  fechaIso: string; // Fecha real (AAAA-MM-DD) con la que se filtra por periodo
  descripcion?: string;
  pictogramaId?: string;
  recurrencia?: RecurrenciaTarea;
  subtareas?: SubtareaDraft[];
  /** Estado en la API (solo en tareas que vienen de ella). */
  estado?: TaskStatus;
  /** Quién la creó (solo en tareas de la API): solo esa persona puede modificarla o borrarla. */
  createdBy?: string;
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

/**
 * Convierte una Task de la API en la tarea que pinta la agenda.
 * dueAt llega en UTC: la fecha y la hora se muestran en la zona del
 * navegador (recortar el texto ISO desplazaba la hora 1-2 h y, cerca de
 * medianoche, también el día).
 */
export function tareaDesdeApi(task: Task, hoy: Date = new Date()): TareaAgenda {
  const limite = task.dueAt ? new Date(task.dueAt) : null;
  const fechaIso = aFechaIso(limite ?? hoy);
  const inicio = limite ? aHora(limite) : '09:00';
  const hora = task.endsAt ? `${inicio} - ${aHora(new Date(task.endsAt))}` : inicio;
  return {
    id: task.id,
    titulo: task.title,
    diaTiempo: `${fechaIso} · ${hora}`,
    fechaIso,
    descripcion: task.description ?? undefined,
    pictogramaId: task.pictogramId ?? undefined,
    subtareas: [...(task.subtasks ?? [])]
      .sort((a, b) => a.position - b.position)
      .map((s) => ({
        id: s.id,
        titulo: s.title,
        descripcion: s.description ?? undefined,
        pictogramaId: s.pictogramId ?? undefined,
        multimediaUrl: s.mediaUrl ?? undefined,
        multimediaTipo: s.mediaType ?? undefined,
        estado: s.status,
      })),
    estado: task.status,
    createdBy: task.createdBy,
  };
}

/** Hora local HH:MM. */
function aHora(fecha: Date): string {
  return `${String(fecha.getHours()).padStart(2, '0')}:${String(fecha.getMinutes()).padStart(2, '0')}`;
}

/** Fecha (AAAA-MM-DD) y hora (HH:MM) locales del formulario -> instante ISO en UTC para la API. */
export function aDueAt(fecha: string, hora: string): string {
  return new Date(`${fecha}T${hora}`).toISOString();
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
  };
}
