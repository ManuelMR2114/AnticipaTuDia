import { lazy, Suspense, type ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import type { SessionResponse } from '@agenda/shared';
import FlujoAcceso from './FlujoAcceso';
import PreferenciasSesion from '../features/accessibility/PreferenciasSesion';
import RutaProtegida from '../features/auth/components/RutaProtegida';
import RutaAgendaPropia from '../features/auth/components/RutaAgendaPropia';
import { leerSesion, ROLES_AGENDA } from '../features/auth/session';
import { destinoTrasLogin } from '../features/auth/destino';
import MisAlumnosPage from '../features/mis-alumnos/pages/MisAlumnosPage';
import AgendaEstudiantePage from '../features/agenda/pages/AgendaEstudiantePage';
import NuevaTareaPage from '../features/agenda/pages/NuevaTareaPage';
import ModificarTareaPage from '../features/agenda/pages/ModificarTareaPage';
import BorrarTareaPage from '../features/agenda/pages/BorrarTareaPage';

// El panel de administración se carga solo cuando un admin entra en /admin.
const PanelAdmin = lazy(() => import('../features/admin/pages/PanelAdmin'));
const AltaUsuarioAdmin = lazy(() => import('../features/admin/pages/AltaUsuarioAdmin'));
const BajaUsuarioAdmin = lazy(() => import('../features/admin/pages/BajaUsuarioAdmin'));
const AsociacionesAdmin = lazy(() => import('../features/admin/pages/AsociacionesAdmin'));
const GestionRolesAdmin = lazy(
  () => import('../features/admin/pages/GestionRolesAdmin'),
);

// Igual con el panel del tutor: solo se descarga cuando entra en /tutor.
const PanelTutor = lazy(() => import('../features/tutor/pages/PanelTutor'));
const CrearTareasTutor = lazy(() => import('../features/tutor/pages/CrearTareasTutor'));
const AsignarTareasTutor = lazy(() => import('../features/tutor/pages/AsignarTareasTutor'));
const EliminarTareasTutor = lazy(() => import('../features/tutor/pages/EliminarTareasTutor'));
const VisualizaAlumnosTutor = lazy(() => import('../features/tutor/pages/VisualizacionAlumnos'));
const PerfilAlumnoTutor = lazy(() => import('../features/tutor/pages/PerfilAlumno'));

// Tareas guardadas: la biblioteca de tareas de cada adulto (no del alumno ni del admin).
const TareasGuardadasPage = lazy(() => import('../features/tareas-guardadas/TareasGuardadasPage'));
const ROLES_TAREAS_GUARDADAS = ['tutor', 'teacher', 'specialist', 'family'] as const;


function ConSesion({ children }: { children: (sesion: SessionResponse) => ReactNode }) {
  const sesion = leerSesion();
  if (!sesion) return <Navigate to="/" replace />;
  return <>{children(sesion)}</>;
}

// Si ya hay sesión, "/" lleva directamente al destino de ese rol.
// Se lee la sesión en cada render de "/", no al montar el router: el router
// no se vuelve a renderizar al navegar, y un destino calculado al arrancar
// seguía apuntando al panel tras cerrar sesión (bucle "/" <-> panel).
function Inicio() {
  const sesion = leerSesion();
  const panel = sesion ? destinoTrasLogin(sesion) : null;
  return panel ? <Navigate to={panel} replace /> : <FlujoAcceso />;
}

export default function AppRouter() {

  return (
    <>
    {/* Fuera del Suspense: también mientras carga un panel perezoso */}
    <PreferenciasSesion />
    <Suspense
      fallback={
        <p role="status" className="p-8 text-subtitulo italic text-black">
          Cargando…
        </p>
      }
    >
      <Routes>
        <Route path="/admin" element={<RutaProtegida roles={['admin']} />}>
          <Route element={<PanelAdmin />}>
            <Route index element={<Navigate to="usuarios/alta" replace />} />
            <Route
              path="usuarios/alta"
              element={
                <ConSesion>{(sesion) => <AltaUsuarioAdmin sesion={sesion} />}</ConSesion>
              }
            />
            <Route
              path="usuarios/baja"
              element={
                <ConSesion>{(sesion) => <BajaUsuarioAdmin sesion={sesion} />}</ConSesion>
              }
            />
            <Route
              path="usuarios/roles"
              element={
                <ConSesion>
                  {(sesion) => <GestionRolesAdmin sesion={sesion} />}
                </ConSesion>
              }
            />
            <Route
              path="asociaciones"
              element={
                <ConSesion>{(sesion) => <AsociacionesAdmin sesion={sesion} />}</ConSesion>
              }
            />
          </Route>
        </Route>

        <Route path="/tutor" element={<RutaProtegida roles={['tutor']} />}>
          <Route element={<PanelTutor />}>
            <Route index element={<Navigate to="tareas/asignar" replace />} />
            <Route
              path="tareas/crear"
              element={
                <ConSesion>{(sesion) => <CrearTareasTutor sesion={sesion} />}</ConSesion>
              }
            />
            <Route
              path="tareas/asignar"
              element={
                <ConSesion>{(sesion) => <AsignarTareasTutor sesion={sesion} />}</ConSesion>
              }
            />

            <Route
              path="tareas/eliminar"
              element={
                <ConSesion>{(sesion) => <EliminarTareasTutor sesion={sesion} />}</ConSesion>
              }
            />
            
            <Route index element={<Navigate to="alumnos" replace />} />
            <Route
              path="alumnos"
              element={
                <ConSesion>{(sesion) => <VisualizaAlumnosTutor sesion={sesion} />}</ConSesion>
              }
            />
            <Route
              path="alumnos/:estudianteId/perfil"
              element={
                <ConSesion>{(sesion) => <PerfilAlumnoTutor sesion={sesion} />}</ConSesion>
              }
            />

          </Route>

          {/* HU-65: mismo formulario que la agenda, a pantalla completa (fuera del layout del panel). */}
          <Route
            path="tareas/crear/:estudianteId"
            element={
              <ConSesion>
                {(sesion) => <NuevaTareaPage sesion={sesion} volverA="/tutor/tareas/crear" />}
              </ConSesion>
            }
          />
        </Route>

        <Route
          path="/tareas-guardadas"
          element={<RutaProtegida roles={[...ROLES_TAREAS_GUARDADAS]} />}
        >
          <Route
            index
            element={<ConSesion>{(sesion) => <TareasGuardadasPage sesion={sesion} />}</ConSesion>}
          />
          <Route
            path="nueva"
            element={<ConSesion>{(sesion) => <NuevaTareaPage sesion={sesion} modo="guardada" />}</ConSesion>}
          />
          <Route
            path=":tareaGuardadaId/editar"
            element={<ConSesion>{(sesion) => <NuevaTareaPage sesion={sesion} modo="guardada" />}</ConSesion>}
          />
        </Route>

        <Route
          path="/mis-alumnos"
          element={
            <RutaProtegida roles={['family', 'teacher', 'specialist']} />
          }
        >
          <Route
            index
            element={
              <ConSesion>{(sesion) => <MisAlumnosPage sesion={sesion} />}</ConSesion>
            }
          />
        </Route>

        <Route element={<RutaProtegida roles={[...ROLES_AGENDA]} />}>
          <Route element={<RutaAgendaPropia />}>
            <Route
              path="/agenda/:estudianteId/nueva"
              element={
                <ConSesion>{(sesion) => <NuevaTareaPage sesion={sesion} />}</ConSesion>
              }
            />
            <Route
              path="/agenda/:estudianteId"
              element={
                <ConSesion>
                  {(sesion) => <AgendaEstudiantePage sesion={sesion} />}
                </ConSesion>
              }
            />
            <Route
              path="/agenda/:estudianteId/modificar-tarea"
              element={
                <ConSesion>
                  {(sesion) => <ModificarTareaPage sesion={sesion} />}
                </ConSesion>
              }
            />
            <Route
              path="/agenda/:estudianteId/borrar-tarea"
              element={
                <ConSesion>
                  {(sesion) => <BorrarTareaPage sesion={sesion} />}
                </ConSesion>
              }
            />
          </Route>
        </Route>

        <Route path="/" element={<Inicio />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
    </>
  );
}