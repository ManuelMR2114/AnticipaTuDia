import { useLocation, useNavigate } from 'react-router';
import AvatarAlumno from '../../../components/ui/AvatarAlumno';
import { Bloque, EsqueletoCarga } from '../../../components/ui/Esqueleto';
import { ANCHOS_TEXTO } from '../../../components/ui/anchosEsqueleto';
import type { SessionResponse } from '@agenda/shared';
import { useMisAlumnos } from '../hooks/useMisAlumnos';

interface CrearTareasTutorProps {
  sesion: SessionResponse;
}

/** Ruta del formulario de creación (el mismo de la agenda) abierto desde el panel del tutor. */
function rutaCrearTareaTutor(estudianteId: string): string {
  return `/tutor/tareas/crear/${estudianteId}`;
}

/**
 * HU-65: el tutor elige a uno de sus alumnos y abre el mismo formulario de
 * creación de tareas que existe en la agenda del alumno. Al guardar vuelve aquí.
 */
export default function CrearTareasTutor({ sesion }: CrearTareasTutorProps) {
  const { alumnos, cargando, error } = useMisAlumnos(sesion);
  const navigate = useNavigate();
  const location = useLocation();

  const estado = location.state as { tareaCreadaPara?: unknown } | null;
  const tareaCreadaPara =
    typeof estado?.tareaCreadaPara === 'string' ? estado.tareaCreadaPara : null;

  return (
    <div>
      <div className="mb-[5.1vh] text-left">
        <h2 className="mb-[1.1vh] text-titulo font-bold leading-tight text-black">Crear tareas</h2>
        <p className="text-subtitulo font-normal italic text-black">
          Elige un alumno para crearle una tarea nueva
        </p>
      </div>

      {tareaCreadaPara && (
        <div
          role="status"
          className="mb-[2vh] rounded-xl border border-verde-agua bg-verde-agua/40 p-3 text-sm font-medium text-black"
        >
          Tarea creada correctamente para {tareaCreadaPara}
        </div>
      )}

      {cargando ? (
        // Esqueleto con la forma de la rejilla real: avatar, nombre y botón «Crear tarea»
        <EsqueletoCarga texto="Cargando alumnos...">
          <ul className="grid max-w-[900px] grid-cols-1 gap-[1.4vh] sm:grid-cols-2">
            {[...ANCHOS_TEXTO, ...ANCHOS_TEXTO].slice(0, 6).map((ancho, i) => (
              <li
                key={i}
                className="flex items-center justify-between gap-3 rounded-xl border-[1.5px] border-black/10 px-5 py-3"
              >
                <span className="flex min-w-0 flex-1 items-center gap-3 text-[clamp(16px,1.2vw,24px)] font-semibold">
                  <Bloque className="size-[clamp(40px,3vw,52px)] shrink-0 rounded-xl" />
                  <Bloque className={`inline-block h-[0.9em] ${ancho}`} />
                </span>
                <Bloque className="h-[calc(clamp(14px,1vw,20px)*1.5+1rem+3px)] w-[clamp(100px,8vw,130px)] shrink-0 rounded-xl" />
              </li>
            ))}
          </ul>
        </EsqueletoCarga>
      ) : error ? (
        <div role="alert" className="rounded-xl border border-red-400 bg-red-100 p-3 text-sm font-medium text-red-700">
          {error}
        </div>
      ) : alumnos.length === 0 ? (
        <p className="text-subtitulo italic text-black">Todavía no tienes alumnos asignados</p>
      ) : (
        <ul className="grid max-w-[900px] grid-cols-1 gap-[1.4vh] sm:grid-cols-2">
          {alumnos.map((alumno) => (
            <li
              key={alumno.studentId}
              className="flex items-center justify-between gap-3 rounded-xl border-[1.5px] border-borde px-5 py-3"
            >
              <span className="flex min-w-0 items-center gap-3 text-[clamp(16px,1.2vw,24px)] font-semibold text-black">
                <AvatarAlumno studentId={alumno.studentId} nombre={alumno.fullName} tamano="pequeno" decorativo />
                {alumno.fullName}
              </span>
              <button
                type="button"
                onClick={() =>
                  navigate(rutaCrearTareaTutor(alumno.studentId), {
                    state: { nombreAlumno: alumno.fullName },
                  })
                }
                aria-label={`Crear tarea para ${alumno.fullName}`}
                className="anillo-foco shrink-0 rounded-xl border-[1.5px] border-azul-oscuro bg-azul-oscuro px-4 py-2 text-[clamp(14px,1vw,20px)] font-semibold text-white transition-transform hover:-translate-y-0.5"
              >
                + Crear tarea
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
