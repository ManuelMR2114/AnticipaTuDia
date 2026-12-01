import type { SessionResponse } from '@agenda/shared';
import BotonCerrarSesion from '../../auth/components/BotonCerrarSesion';
import VisualizacionAlumnos from '../../tutor/pages/VisualizacionAlumnos';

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
      <div className="mb-6 flex justify-end">
        <BotonCerrarSesion />
      </div>
      <VisualizacionAlumnos sesion={sesion} />
    </main>
  );
}
