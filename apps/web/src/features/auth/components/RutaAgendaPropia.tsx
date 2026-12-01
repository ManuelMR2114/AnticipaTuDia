import { Navigate, Outlet, useParams } from 'react-router';
import { leerSesion } from '../session';

/**
 * Segunda capa del guard de /agenda/:estudianteId, tras RutaProtegida
 * (que ya exige sesión válida y rol de ROLES_AGENDA).
 *
 * Un alumno solo puede ver su propia agenda: si la URL pide la de otro,
 * se le lleva a la suya. Para tutor/profesional/familia no se puede saber
 * en cliente qué alumnos tiene vinculados sin pedirlo a la API, así que
 * esa comprobación la hace el backend (la BD rechaza alumnos no vinculados).
 */
export default function RutaAgendaPropia() {
  const { estudianteId } = useParams();
  const sesion = leerSesion();

  if (sesion?.user.role === 'student' && estudianteId !== sesion.user.id) {
    return <Navigate to={`/agenda/${sesion.user.id}`} replace />;
  }

  return <Outlet />;
}
