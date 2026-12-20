import { useState } from 'react';
import { useNavigate } from 'react-router';
import CreditoArasaac from '../components/ui/CreditoArasaac';
import type { Classroom, ClassroomStudent, SessionResponse } from '@agenda/shared';
import SeleccionRol from '../features/auth/pages/SeleccionRol';
import InicioSesionTutorFamilia, {
  type RolPersonal,
} from '../features/auth/pages/InicioSesionTutorFamilia';
import { guardarSesion } from '../features/auth/session';
import { destinoTrasLogin } from '../features/auth/destino';
import {
  esMetodoConPantalla,
  guardarAlumnoRecordado,
  leerAlumnoRecordado,
  olvidarAlumnoRecordado,
} from '../features/auth/alumnoRecordado';
import InicioSesionClase from '../features/student-login/pages/InicioSesionClase';
import SeleccionEstudiante from '../features/student-login/pages/SeleccionEstudiante';
import InicioSesionCodigo from '../features/student-login/pages/InicioSesionCodigo';
import InicioSesionPictogramas from '../features/student-login/pages/InicioSesionPictogramas';
import InicioSesionPatron from '../features/student-login/pages/InicioSesionPatron';

type Vista =
  | 'seleccion-rol'
  | 'inicio-clase'
  | 'seleccion-estudiante'
  | 'login-estudiante-codigo'
  | 'login-estudiante-pictograma'
  | 'login-estudiante-patron'
  | 'login-tutor-familia-administrador';

// Lo mínimo que necesitan las pantallas de login del alumno elegido.
type AlumnoElegido = Pick<ClassroomStudent, 'id' | 'fullName' | 'loginMethod'>;

const VISTA_LOGIN_POR_METODO = {
  pin: 'login-estudiante-codigo',
  pictogram: 'login-estudiante-pictograma',
  pattern: 'login-estudiante-patron',
} as const;

/** Flujo de acceso en `/`: selección de rol, clase, alumno y login según el método. */
export default function FlujoAcceso() {
  const navigate = useNavigate();
  // Si en este dispositivo hay un alumno que no ha cerrado sesión (HU-59), se
  // arranca directamente en su pantalla de contraseña. Se calcula una sola vez
  // al montar, para no mostrar un instante la pantalla de selección de rol.
  const [alumnoRecordado] = useState(leerAlumnoRecordado);
  const [vistaActual, setVistaActual] = useState<Vista>(
    alumnoRecordado ? VISTA_LOGIN_POR_METODO[alumnoRecordado.loginMethod] : 'seleccion-rol',
  );
  const [rolSeleccionado, setRolSeleccionado] = useState<RolPersonal>('tutor');
  const [aulaSeleccionada, setAulaSeleccionada] = useState<Classroom | null>(null);
  const [estudianteSeleccionado, setEstudianteSeleccionado] = useState<AlumnoElegido | null>(
    alumnoRecordado,
  );
  const [avisoLogin, setAvisoLogin] = useState<string | null>(null);
  const [avisoAcceso, setAvisoAcceso] = useState<string | null>(null);

  const abrirLogin = (rol: RolPersonal) => {
    setRolSeleccionado(rol);
    setVistaActual('login-tutor-familia-administrador');
  };

  // Con aula elegida se vuelve a la lista de alumnos. Si se llegó directo desde
  // el alumno recordado no hay aula, así que se vuelve al inicio (por si quien
  // usa el dispositivo es otro alumno).
  const volverDeLoginAlumno = () =>
    setVistaActual(aulaSeleccionada ? 'seleccion-estudiante' : 'seleccion-rol');

  const alEntrar = (sessionData: SessionResponse) => {
    guardarSesion(sessionData);

    // HU-59: un alumno queda recordado hasta que cierre sesión; si entra
    // personal, el dispositivo deja de recordar al alumno anterior.
    if (sessionData.user.role === 'student') {
      const loginMethod =
        sessionData.studentProfile?.loginMethod ?? estudianteSeleccionado?.loginMethod;
        if (esMetodoConPantalla(loginMethod)) {
          guardarAlumnoRecordado({
            id: sessionData.user.id,
            fullName: sessionData.user.fullName,
            loginMethod,
          });
        } else {
          // Método sin pantalla propia: no hay nada que recordar.
          olvidarAlumnoRecordado();
        }
    } else {
      olvidarAlumnoRecordado();
    }

    const destino = destinoTrasLogin(sessionData);
    if (!destino) {
      // Rol válido pero sin destino (p. ej. alumno sin id): nunca en silencio.
      setAvisoAcceso(
        'Has iniciado sesión, pero tu cuenta todavía no tiene una pantalla asignada. Pide ayuda a tu tutor o al administrador.',
      );
      setVistaActual('seleccion-rol');
      return;
    }

    setAvisoAcceso(null);
    navigate(destino, {
      replace: true,
      state:
        sessionData.user.role === 'student'
          ? { nombreAlumno: sessionData.user.fullName }
          : undefined,
    });
  };

  return (
    <div>
      {vistaActual === 'seleccion-rol' && avisoAcceso && (
        <p role="alert" className="mx-auto max-w-xl p-4 text-center font-medium text-red-700">
          {avisoAcceso}
        </p>
      )}

      {vistaActual === 'seleccion-rol' && (
        <SeleccionRol
          onSeleccionarEstudiante={() => setVistaActual('inicio-clase')}
          onSeleccionarTutor={() => abrirLogin('tutor')}
          onSeleccionarFamilia={() => abrirLogin('family')}
          onSeleccionarAdmin={() => abrirLogin('admin')}
        />
      )}

      {vistaActual === 'inicio-clase' && (
        <InicioSesionClase
          onVolver={() => setVistaActual('seleccion-rol')}
          onSeleccionarClase={(aula) => {
            setAulaSeleccionada(aula);
            setVistaActual('seleccion-estudiante');
          }}
        />
      )}

      {vistaActual === 'seleccion-estudiante' && aulaSeleccionada && (
        <SeleccionEstudiante
          aula={aulaSeleccionada}
          onVolver={() => setVistaActual('inicio-clase')}
          aviso={avisoLogin}
          onSeleccionarEstudiante={(estudiante: ClassroomStudent) => {
            setAvisoLogin(null);
            setEstudianteSeleccionado(estudiante);
            switch (estudiante.loginMethod) {
              case 'pin':
                setVistaActual('login-estudiante-codigo');
                break;
              case 'pictogram':
                setVistaActual('login-estudiante-pictograma');
                break;
              case 'pattern':
                setVistaActual('login-estudiante-patron');
                break;
              case 'password':
                setAvisoLogin('Este método de acceso aún no está disponible.');
                break;
              case null:
              case undefined:
                setAvisoLogin(
                  `${estudiante.fullName} aún no tiene método de acceso. Pide ayuda a tu tutor.`,
                );
                break;
              default:
                setAvisoLogin('Este método de acceso aún no está disponible.');
            }
          }}
        />
      )}

      {vistaActual === 'login-estudiante-codigo' && estudianteSeleccionado && (
        <InicioSesionCodigo
          estudiante={estudianteSeleccionado}
          onVolver={volverDeLoginAlumno}
          onLoginExitoso={alEntrar}
        />
      )}

      {vistaActual === 'login-estudiante-pictograma' && estudianteSeleccionado && (
        <InicioSesionPictogramas
          estudiante={estudianteSeleccionado}
          onVolver={volverDeLoginAlumno}
          onLoginExitoso={alEntrar}
        />
      )}

      {vistaActual === 'login-estudiante-patron' && estudianteSeleccionado && (
        <InicioSesionPatron
          estudiante={estudianteSeleccionado}
          onVolver={volverDeLoginAlumno}
          onLoginExitoso={alEntrar}
        />
      )}

      {vistaActual === 'login-tutor-familia-administrador' && (
        <InicioSesionTutorFamilia
          rol={rolSeleccionado}
          onVolver={() => setVistaActual('seleccion-rol')}
          onLoginExitoso={alEntrar}
        />
      )}

      <CreditoArasaac />
    </div>
  );
}