import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import type { SessionResponse, Task } from '@agenda/shared';
import { VistaAgenda } from './VistaAgenda';
import {
  aplicarTareaGuardada,
  leerEstadoAgenda,
  rutaModificarTarea,
  rutaNuevaTarea,
  tareaDesdeApi,
  type TareaAgenda,
} from './estadoAgenda';
import { listarAgenda } from '../../../lib/api/tasks';

interface AgendaEstudiantePageProps {
  sesion: SessionResponse;
}

export default function AgendaEstudiantePage({ sesion }: AgendaEstudiantePageProps) {
  const { estudianteId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const state = leerEstadoAgenda(location.state);

  const [tareas, setTareas] = useState<TareaAgenda[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!estudianteId) return;

    let cancelada = false;
    setCargando((prevCargando) => (tareas.length === 0 ? true : prevCargando));

    listarAgenda(sesion.accessToken, estudianteId)
      .then(async (response) => {
        if (cancelada) return;
        if (!response.ok) {
          setError(
            response.status === 401 || response.status === 403
              ? 'No tienes permiso para ver esta agenda.'
              : 'No se pudo cargar la agenda.',
          );
          return;
        }
        const datos: unknown = await response.json();
        if (cancelada) return;
        if (!Array.isArray(datos)) {
          setError('La API ha devuelto un formato inesperado.');
          return;
        }
        const base = (datos as Task[]).map((t) => tareaDesdeApi(t));
        setTareas(
          aplicarTareaGuardada(base, state.tareaGuardada, state.subtareasGuardadas),
        );
        setError('');
      })
      .catch(() => {
        if (!cancelada) setError('No se pudo conectar con el servidor.');
      })
      .finally(() => {
        if (!cancelada) setCargando(false);
      });

    return () => {
      cancelada = true;
    };
  }, [estudianteId, sesion.accessToken, state.tareaGuardada, state.subtareasGuardadas, tareas.length]);

  if (cargando && tareas.length === 0) {
    return (
      <p role="status" className="p-8 text-subtitulo italic text-black">
        Cargando agenda…
      </p>
    );
  }

  if (error && tareas.length === 0) {
    return (
      <div className="p-8">
        <p role="alert" className="font-medium text-red-700">
          {error}
        </p>
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="anillo-foco mt-4 rounded-xl border-[1.5px] border-azul-oscuro px-5 py-2.5 font-semibold text-azul-oscuro"
        >
          Volver
        </button>
      </div>
    );
  }

  return (
    <VistaAgenda
      nombreAlumno={state.nombreAlumno}
      tareas={tareas}
      onVolver={() => navigate(-1)}
      onAnadirTarea={() =>
        navigate(rutaNuevaTarea(estudianteId ?? ''), {
          state: { nombreAlumno: state.nombreAlumno },
        })
      }
      onIniciarTarea={(tareaId) => {
        console.log('Iniciar tarea:', tareaId, 'estudiante:', estudianteId);
      }}
      onVerDetalleTarea={(tarea) => {
        navigate(rutaModificarTarea(estudianteId ?? ''), {
          state: {
            nombreAlumno: state.nombreAlumno,
            tareaExistente: tarea,
            subtareasExistentes: tarea.subtareas ?? [],
            soloLectura: true,
          },
        });
      }}
    />
  );
}