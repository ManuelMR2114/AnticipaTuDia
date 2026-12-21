import type { SubtaskInput, TaskTemplate } from '@agenda/shared';
import type { SubtareaDraft } from '../agenda/pages/estadoAgenda';

/** Ruta de la pantalla de tareas guardadas y de sus formularios. */
export const RUTA_TAREAS_GUARDADAS = '/tareas-guardadas';
export const RUTA_NUEVA_TAREA_GUARDADA = `${RUTA_TAREAS_GUARDADAS}/nueva`;
export const rutaEditarTareaGuardada = (id: string) =>
  `${RUTA_TAREAS_GUARDADAS}/${encodeURIComponent(id)}/editar`;

/** Pasos de una tarea guardada -> borradores del formulario (con id local para pintarlos). */
export function borradorDesdePasos(pasos: SubtaskInput[]): SubtareaDraft[] {
  return pasos.map((paso, i) => ({
    id: `guardada-${i}-${Math.random().toString(36).slice(2, 8)}`,
    titulo: paso.title,
    descripcion: paso.description,
    pictogramaId: paso.pictogramId,
    multimediaUrl: paso.mediaUrl,
    multimediaTipo: paso.mediaType,
  }));
}

/** Lee el location.state de la pantalla de editar sin fiarse de su forma. */
export function leerTareaGuardadaDeEstado(estado: unknown): TaskTemplate | undefined {
  if (typeof estado !== 'object' || estado === null) return undefined;
  const candidata = (estado as { tareaGuardada?: unknown }).tareaGuardada;
  if (typeof candidata !== 'object' || candidata === null) return undefined;
  const t = candidata as Record<string, unknown>;
  if (typeof t.id !== 'string' || typeof t.title !== 'string' || !Array.isArray(t.steps)) {
    return undefined;
  }
  return candidata as TaskTemplate;
}
