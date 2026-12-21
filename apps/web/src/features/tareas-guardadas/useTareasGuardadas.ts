import { useCallback, useEffect, useState } from 'react';
import type { SessionResponse, TaskTemplate } from '@agenda/shared';
import { listarTareasGuardadas } from '../../lib/api/templates';

function mensajeErrorCarga(status: number): string {
  if (status === 401) return 'Tu sesión ha caducado. Vuelve a entrar';
  if (status === 403) return 'No tienes permiso para ver las tareas guardadas';
  if (status === 503) return 'Servicio no disponible';
  return 'No se pudieron cargar las tareas guardadas';
}

/**
 * Tareas guardadas de quien tiene la sesión.
 * Con `activo = false` no pide nada (p. ej. el alumno, que no tiene tareas guardadas):
 * así el hook se puede llamar siempre, sin romper las reglas de los hooks.
 */
export function useTareasGuardadas(sesion: SessionResponse, activo = true) {
  const [tareas, setTareas] = useState<TaskTemplate[]>([]);
  const [cargando, setCargando] = useState(activo);
  const [error, setError] = useState('');
  // Se incrementa para volver a pedir la lista (p. ej. tras borrar una)
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!activo) return;
    let cancelada = false;

    listarTareasGuardadas(sesion.accessToken)
      .then(async (response) => {
        if (cancelada) return;
        if (!response.ok) {
          setError(mensajeErrorCarga(response.status));
          setTareas([]);
          return;
        }
        const datos: unknown = await response.json();
        if (cancelada) return;
        if (!Array.isArray(datos)) {
          setError('La API ha devuelto un formato inesperado');
          setTareas([]);
          return;
        }
        setTareas(datos as TaskTemplate[]);
        setError('');
      })
      .catch(() => {
        if (!cancelada) setError('No se pudo conectar con el servidor');
      })
      .finally(() => {
        if (!cancelada) setCargando(false);
      });

    return () => {
      cancelada = true;
    };
  }, [sesion.accessToken, activo, version]);

  const recargar = useCallback(() => setVersion((v) => v + 1), []);

  return { tareas, cargando, error, recargar };
}
