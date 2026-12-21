import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import type { SessionResponse, Task } from '@agenda/shared';
import { VistaAgenda } from './VistaAgenda';
import {
  leerEstadoAgenda,
  rutaModificarTarea,
  rutaNuevaTarea,
  tareaDesdeApi,
  type TareaAgenda,
} from './estadoAgenda';
import { mensajeErrorTarea } from './guardarTarea';
import { completarTarea, iniciarTarea, listarAgenda, marcarSubtarea } from '../../../lib/api/tasks';
import { usePreferenciasAlumno } from '../../tutor/hooks/usePreferenciasAlumno';
import { aplicarTema, leerTemaCacheAlumno } from '../../../lib/tema';

interface AgendaEstudiantePageProps {
  sesion: SessionResponse;
}

export default function AgendaEstudiantePage({ sesion }: AgendaEstudiantePageProps) {
  const { estudianteId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const state = leerEstadoAgenda(location.state);
  const esAlumno = sesion.user.role === 'student';

  const { preferencias } = usePreferenciasAlumno(sesion.accessToken, estudianteId ?? '');

  useEffect(() => {
    if (!estudianteId) return;
    aplicarTema(leerTemaCacheAlumno(estudianteId), estudianteId);
  }, [estudianteId]);

  useEffect(() => {
    if (!estudianteId || !preferencias?.palette) return;
    aplicarTema(preferencias.palette, estudianteId);
  }, [estudianteId, preferencias?.palette]);

  const [tareas, setTareas] = useState<TareaAgenda[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  // Error al iniciar o terminar una tarea: se avisa sin tapar la agenda.
  const [aviso, setAviso] = useState('');
  // Se incrementa para volver a pedir la agenda tras un cambio.
  const [version, setVersion] = useState(0);
  // Los pasos y el final esperan a que el inicio esté guardado: la API los rechaza antes.
  const inicioEnCurso = useRef<Promise<unknown>>(Promise.resolve());

  useEffect(() => {
    if (!estudianteId) return;

    let cancelada = false;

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
        setTareas((datos as Task[]).map((t) => tareaDesdeApi(t)));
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
  }, [estudianteId, sesion.accessToken, version]);

  /** Lanza una acción sobre una tarea y, si va bien, recarga la agenda. Devuelve si se guardó. */
  const ejecutar = async (
    peticion: () => Promise<Response>,
    generico: string,
  ): Promise<boolean> => {
    try {
      const respuesta = await peticion();
      if (!respuesta.ok) {
        setAviso(await mensajeErrorTarea(respuesta, generico));
        return false;
      }
      setAviso('');
      setVersion((v) => v + 1);
      return true;
    } catch {
      setAviso('No se pudo conectar con el servidor.');
      return false;
    }
  };

  // HU-18/19: solo el alumno confirma que empieza o termina sus tareas. Para el
  // resto de roles el recorrido de la tarea es una vista previa sin guardar nada.
  const alIniciar = (tareaId: string) => {
    const tarea = tareas.find((t) => t.id === tareaId);
    if (!esAlumno || tarea?.estado !== 'pending') return;
    inicioEnCurso.current = ejecutar(
      () => iniciarTarea(sesion.accessToken, tareaId),
      'No se pudo marcar la tarea como empezada.',
    );
  };

  const alCompletarPaso = (tareaId: string, subtareaId: string) => {
    const tarea = tareas.find((t) => t.id === tareaId);
    if (!esAlumno || tarea?.estado === 'completed') return;
    // Si falla no se interrumpe al alumno: al finalizar se vuelven a enviar los pendientes.
    inicioEnCurso.current
      .then(() => marcarSubtarea(sesion.accessToken, subtareaId, 'completed'))
      .catch(() => {});
  };

  const alCompletar = async (tareaId: string): Promise<boolean> => {
    const tarea = tareas.find((t) => t.id === tareaId);
    if (!esAlumno || !tarea || tarea.estado === 'completed') return true;
    await inicioEnCurso.current;
    return ejecutar(async () => {
      // La API no deja terminar una tarea con pasos pendientes.
      for (const paso of tarea.subtareas ?? []) {
        if (paso.estado === 'completed') continue;
        const respuesta = await marcarSubtarea(sesion.accessToken, paso.id, 'completed');
        if (!respuesta.ok) return respuesta;
      }
      return completarTarea(sesion.accessToken, tareaId);
    }, 'No se pudo marcar la tarea como terminada.');
  };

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
      aviso={aviso}
      onVolver={() => navigate(-1)}
      onAnadirTarea={() =>
        navigate(rutaNuevaTarea(estudianteId ?? ''), {
          state: { nombreAlumno: state.nombreAlumno },
        })
      }
      puedeIniciar={esAlumno}
      onIniciarTarea={alIniciar}
      onCompletarPaso={alCompletarPaso}
      onCompletarTarea={alCompletar}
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