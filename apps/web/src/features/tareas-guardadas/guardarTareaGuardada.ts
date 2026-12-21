import type { SessionResponse, TaskTemplate } from '@agenda/shared';
import { crearTareaGuardada, modificarTareaGuardada } from '../../lib/api/templates';
import { aPasos, mensajeErrorTarea } from '../agenda/pages/guardarTarea';
import type { SubtareaDraft } from '../agenda/pages/estadoAgenda';

/** Lo que el formulario guarda como tarea guardada: el contenido, sin alumno ni fechas. */
export interface DatosTareaGuardada {
  titulo: string;
  descripcion: string;
  pictogramaId: string | null;
  subtareas: SubtareaDraft[];
}

/**
 * Crea la tarea guardada (sin `original`) o la modifica. Devuelve null si se ha
 * guardado o el mensaje de error que debe ver el usuario (mismo criterio que guardarTarea).
 */
export async function guardarTareaGuardada(
  sesion: SessionResponse,
  original: TaskTemplate | undefined,
  datos: DatosTareaGuardada,
): Promise<string | null> {
  const titulo = datos.titulo.trim();
  const descripcion = datos.descripcion.trim();
  const steps = aPasos(datos.subtareas);

  try {
    const respuesta = original
      ? await modificarTareaGuardada(sesion.accessToken, original.id, {
          title: titulo,
          description: descripcion || null,
          pictogramId: datos.pictogramaId,
          steps,
        })
      : await crearTareaGuardada(sesion.accessToken, {
          title: titulo,
          ...(descripcion ? { description: descripcion } : {}),
          ...(datos.pictogramaId ? { pictogramId: datos.pictogramaId } : {}),
          steps,
        });
    return respuesta.ok ? null : mensajeErrorTarea(respuesta, 'No se pudo guardar la tarea.');
  } catch {
    return 'No se pudo conectar con el servidor.';
  }
}
