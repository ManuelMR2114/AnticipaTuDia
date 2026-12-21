import type { SessionResponse, SubtaskInput } from '@agenda/shared';
import { crearTarea, fijarSubtareas, modificarTarea } from '../../../lib/api/tasks';
import { aDueAt, type SubtareaDraft, type TareaAgenda } from './estadoAgenda';

/** Lo que el formulario de tarea guarda en la API. */
export interface DatosTareaGuardar {
  titulo: string;
  descripcion: string;
  pictogramaId: string | null;
  fecha: string;
  horaInicio: string;
  horaFin: string;
  subtareas: SubtareaDraft[];
}

/** Mensaje para el formulario a partir de una respuesta de error de la API. */
export async function mensajeErrorTarea(response: Response, generico: string): Promise<string> {
  if (response.status === 401) return 'Tu sesión ha caducado. Vuelve a entrar.';
  if (response.status === 403) return 'No tienes permiso para cambiar esta tarea.';
  if (response.status === 503) return 'Servicio no disponible. Inténtalo de nuevo.';
  if (response.status === 400) {
    // Las reglas de la base de datos (p. ej. «la tarea ya ha empezado») llegan como texto.
    try {
      const cuerpo = (await response.json()) as { message?: unknown };
      if (typeof cuerpo.message === 'string') return cuerpo.message;
    } catch {
      // Sin cuerpo JSON: mensaje genérico.
    }
  }
  return generico;
}

/** Pasos del formulario -> contrato de la API. Los pasos sin título se descartan. */
export function aPasos(subtareas: SubtareaDraft[]): SubtaskInput[] {
  return subtareas
    .filter((s) => s.titulo.trim() !== '')
    .map((s) => {
      const descripcion = s.descripcion?.trim();
      const enlace = s.multimediaUrl?.trim();
      return {
        title: s.titulo.trim(),
        ...(descripcion ? { description: descripcion } : {}),
        ...(s.pictogramaId ? { pictogramId: s.pictogramaId } : {}),
        // El enlace y su tipo van siempre juntos (la API rechaza uno sin el otro)
        ...(enlace && s.multimediaTipo ? { mediaUrl: enlace, mediaType: s.multimediaTipo } : {}),
      };
    });
}

function mismosPasos(a: SubtaskInput[], b: SubtaskInput[]): boolean {
  return (
    a.length === b.length &&
    a.every(
      (paso, i) =>
        paso.title === b[i].title &&
        paso.description === b[i].description &&
        paso.pictogramId === b[i].pictogramId &&
        paso.mediaUrl === b[i].mediaUrl &&
        paso.mediaType === b[i].mediaType,
    )
  );
}

/**
 * Crea la tarea (sin `original`) o la modifica. Devuelve null si se ha
 * guardado o el mensaje de error que debe ver el usuario.
 */
export async function guardarTarea(
  sesion: SessionResponse,
  estudianteId: string,
  original: TareaAgenda | undefined,
  datos: DatosTareaGuardar,
): Promise<string | null> {
  const token = sesion.accessToken;
  const titulo = datos.titulo.trim();
  const descripcion = datos.descripcion.trim();
  const dueAt = aDueAt(datos.fecha, datos.horaInicio);
  const endsAt = aDueAt(datos.fecha, datos.horaFin);
  const pasos = aPasos(datos.subtareas);

  try {
    if (!original) {
      const respuesta = await crearTarea(token, {
        title: titulo,
        dueAt,
        endsAt,
        ...(descripcion ? { description: descripcion } : {}),
        ...(datos.pictogramaId ? { pictogramId: datos.pictogramaId } : {}),
        ...(pasos.length > 0 ? { subtasks: pasos } : {}),
        // El alumno crea tareas para sí mismo; un profesional, para el alumno de la agenda.
        ...(sesion.user.role !== 'student' ? { studentId: estudianteId } : {}),
      });
      return respuesta.ok ? null : mensajeErrorTarea(respuesta, 'No se pudo guardar la tarea.');
    }

    const respuesta = await modificarTarea(token, original.id, {
      title: titulo,
      description: descripcion || null,
      dueAt,
      endsAt,
      pictogramId: datos.pictogramaId,
    });
    if (!respuesta.ok) return mensajeErrorTarea(respuesta, 'No se pudo guardar la tarea.');

    // Los pasos se sustituyen solo si han cambiado: la API lo rechaza en tareas ya empezadas.
    if (!mismosPasos(aPasos(original.subtareas ?? []), pasos)) {
      const respuestaPasos = await fijarSubtareas(token, original.id, pasos);
      if (!respuestaPasos.ok) {
        return mensajeErrorTarea(
          respuestaPasos,
          'La tarea se ha guardado, pero no se han podido cambiar los pasos.',
        );
      }
    }
    return null;
  } catch {
    return 'No se pudo conectar con el servidor.';
  }
}
