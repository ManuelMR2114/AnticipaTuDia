import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { VistaAgenda } from './VistaAgenda';
import {
  aplicarTareaGuardada,
  leerEstadoAgenda,
  type TareaAgenda,
  rutaNuevaTarea,
} from './estadoAgenda';

export default function AgendaEstudiantePage() {
  const { estudianteId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const state = leerEstadoAgenda(location.state);

  const [tareas, setTareas] = useState<TareaAgenda[]>([]);
  const [periodo, setPeriodo] = useState<'hoy' | 'semana' | 'mes'>('hoy');
  const [diaSeleccionado, setDiaSeleccionado] = useState<string | number | null>(null);

  useEffect(() => {
    if (!estudianteId) return;

    const baseTareas: TareaAgenda[] = [
      {
        id: `${estudianteId}-1`,
        titulo: 'Preparar materiales',
        diaTiempo: 'Hoy - 09:00',
      },
      {
        id: `${estudianteId}-2`,
        titulo: 'Desayuno saludable',
        diaTiempo: 'Hoy - 10:30',
      },
      {
        id: `${estudianteId}-3`,
        titulo: 'Taller de autonomía',
        diaTiempo: 'Hoy - 12:00',
      },
      {
        id: `${estudianteId}-4`,
        titulo: 'Taller de autonomía 2',
        diaTiempo: 'Hoy - 14:00',
      }
    ];

    setTareas(
      aplicarTareaGuardada(baseTareas, state.tareaGuardada, state.subtareasGuardadas),
    );
  }, [estudianteId, periodo, diaSeleccionado, state.tareaGuardada, state.subtareasGuardadas]);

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
      onCambiarPeriodo={(nuevoPeriodo) => {
        setPeriodo(nuevoPeriodo);
        setDiaSeleccionado(null);
      }}
      onSeleccionarDia={(valorDia) => {
        setDiaSeleccionado(valorDia);
      }}
      onIniciarTarea={(tareaId) => {
        console.log('Iniciar tarea:', tareaId, 'estudiante:', estudianteId);
      }}
      onVerDetalleTarea={(tareaId) => {
        console.log('Ver detalle tarea:', tareaId, 'estudiante:', estudianteId);
      }}
    />
  );
}