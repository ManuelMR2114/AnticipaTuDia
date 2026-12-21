import { Link } from 'react-router';
import type { SessionResponse } from '@agenda/shared';
import BotonCerrarSesion from '../../auth/components/BotonCerrarSesion';
import VisualizacionAlumnos from '../../tutor/pages/VisualizacionAlumnos';
import { RUTA_TAREAS_GUARDADAS } from '../../tareas-guardadas/tareasGuardadas';

interface MisAlumnosPageProps {
  sesion: SessionResponse;
}

/**
 * Destino de familia, profesorado y especialistas tras el login:
 * la lista de alumnos que tienen vinculados, con acceso a su agenda.
 * La lista en sí se reutiliza de la del tutor (mismo endpoint HU-10).
 */
export default function MisAlumnosPage({ sesion }: MisAlumnosPageProps) {
  return (
    <main className="mx-auto w-full max-w-3xl p-6">
      <div className="mb-6 flex items-center justify-between gap-4">
        {/* Tareas guardadas: la misma pantalla que tiene el tutor en su menú */}
        <Link
          to={RUTA_TAREAS_GUARDADAS}
          className="anillo-foco inline-flex items-center gap-3 rounded-xl border-[1.5px] border-azul-oscuro bg-azul-oscuro px-5 py-2.5 text-[clamp(14px,1vw,18px)] font-semibold text-white transition-transform hover:-translate-y-0.5"
        >
          <svg className="size-[1.2em]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
          </svg>
          Tareas guardadas
        </Link>
        <BotonCerrarSesion />
      </div>
      <VisualizacionAlumnos sesion={sesion} />
    </main>
  );
}
