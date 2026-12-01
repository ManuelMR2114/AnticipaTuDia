import { useRef, useState, useEffect, useMemo} from 'react';
import type { SessionResponse, UserRole, StudentLoginMethod, CreateUserRequest, StudentAccess, UserCreated,Pictogram } from '@agenda/shared';
import { crearUsuario } from '../../../lib/api/users';
import { listarPictogramas } from '../../../lib/api/pictograms';
import { filtrarPictogramas } from '../../../lib/api/pictograms';

interface AltaUsuarioProps {
  // Sesión del administrador que es el token que exige la API para crear usuarios
  sesion: SessionResponse;
}

// Métodos de acceso del alumnado
type MetodoAcceso = StudentLoginMethod;

// Roles que se pueden dar de alta desde esta pantalla
type RolAlta = Extract<UserRole, 'student' | 'tutor' | 'family' | 'specialist' | 'teacher'>;


// Definimos estas constantes para que si en el futuro a la API se le cambia o añade un nuevo rol o método de acceso, solo tengamos que modificar estas constantes
// Opciones del selector de rol. Donde el valor es el de la base de datos y la etiqueta lo que lee el administrador
const ROLES: { valor: RolAlta; etiqueta: string }[] = [
  { valor: 'student', etiqueta: 'Estudiante' },
  { valor: 'tutor', etiqueta: 'Tutor' },
  { valor: 'family', etiqueta: 'Familiar' },
  { valor: 'specialist', etiqueta: 'Especialista' },
  { valor: 'teacher', etiqueta: 'Profesor' },
];

// Opciones del selector de método de acceso para alumnos
const METODOS: { valor: MetodoAcceso; etiqueta: string }[] = [
  { valor: 'password', etiqueta: 'Contraseña' },
  { valor: 'pin', etiqueta: 'PIN' },
  { valor: 'pattern', etiqueta: 'Patrón' },
  { valor: 'pictogram', etiqueta: 'Pictogramas' },
];

const LIMITES = {
  nombre: 60,       
  correo: 100,
  password: 72,     
  pin: 4,
  patron: 30,       // "0,1,2,3,4,5,6,7,8" son 17
  pictogramas: 150, 
} as const;


// Estilos de los campos, iguales que en el inicio de sesión para mantener la estética
const claseInput = 'h-[clamp(44px,4.6vh,60px)] w-full rounded-xl border-[1.5px] border-borde bg-transparent px-5 text-[clamp(16px,1.1vw,22px)] text-black focus:outline-none focus-visible:ring-2 focus-visible:ring-azul-oscuro disabled:opacity-50 [&>option]:bg-white [&>option]:text-black';
const claseLabel = 'mb-[1.2vh] block text-[clamp(18px,1.5vw,30px)] font-semibold text-black';

export default function AltaUsuario({ sesion }: AltaUsuarioProps) {
  // Datos del formulario

  const [nombre, setNombre] = useState('');
  const [rol, setRol] = useState<RolAlta>('tutor');

  // Datos de tutor. familiar, profesor, especialista
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Datos para alumnos
  const [metodo, setMetodo] = useState<MetodoAcceso>('pin');
  const [pinAlumno, setPinAlumno] = useState('');
  const [patronAlumno, setPatronAlumno] = useState('');
  const [passwordAlumno, setPasswordAlumno] = useState('');
  const [pictogramas, setPictogramas] = useState('');

  // Catálogo completo y estado del buscador/desplegable de pictogramas
  const [catalogoPictogramas, setCatalogoPictogramas] = useState<Pictogram[]>([]);
  const [cargandoCatalogo, setCargandoCatalogo] = useState(false);
  const [errorCatalogo, setErrorCatalogo] = useState('');
  const [busquedaPictograma, setBusquedaPictograma] = useState('');
  const [desplegablePicAbierto, setDesplegablePicAbierto] = useState(false);
  const [seleccionPic, setSeleccionPic] = useState<Pictogram[]>([]);
  // Se usa para referenciar el contenedor del desplegable de pictogramas
  const contenedorPicRef = useRef<HTMLDivElement>(null);

  // Mensajes: error o confirmación de que el usuario se ha creado
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');
  // Para evitar dar de alta dos veces bloqueamos el formulario, valiendo true mientras esperamos a la API
  const [enviando, setEnviando] = useState(false);

  // Cargamos el catálogo de pictogramas solo si el rol es alumno y el método de acceso es pictogramas. Solo lo hacemos una vez, no cada vez que se abre el desplegable
  useEffect(() => {

    if (rol !== 'student' || metodo !== 'pictogram' || catalogoPictogramas.length > 0) {

      return;

    }

    const cargarCatalogo = async () => {

      setErrorCatalogo('');
      setCargandoCatalogo(true);

      try {

        const response = await listarPictogramas();

        // Si la API responde con error, mostramos un mensaje y paramos aquí
        if (!response.ok) {

          setErrorCatalogo('No se pudieron cargar los pictogramas');
          return;

        }

        const data: Pictogram[] = await response.json();
        setCatalogoPictogramas(data);

      } catch {

        setErrorCatalogo('No se pudo conectar con el servidor');

      } finally {

        // Da igual lo que pase, desbloqueamos el estado de carga
        setCargandoCatalogo(false);

      }

    };

    cargarCatalogo();

  }, [rol, metodo, catalogoPictogramas.length]);

 // Cerramos el desplegable si se pulsa fuera del selector de pictogramas
  useEffect(() => {

    if (!desplegablePicAbierto) {

      return;

    }

    const alPulsarFuera = (e: MouseEvent) => {

      if (contenedorPicRef.current && !contenedorPicRef.current.contains(e.target as Node)) {

        setDesplegablePicAbierto(false);

      }

    };

    document.addEventListener('mousedown', alPulsarFuera);

    return () => {

      document.removeEventListener('mousedown', alPulsarFuera);

    };

  }, [desplegablePicAbierto]);

  const pictogramasFiltrados = useMemo(
    () => filtrarPictogramas(catalogoPictogramas, busquedaPictograma),
    [catalogoPictogramas, busquedaPictograma],
  );

  const actualizarSeleccionPic = (nuevaLista: Pictogram[]) => {

    setSeleccionPic(nuevaLista);
    setPictogramas(nuevaLista.map((p) => p.id).join(','));

  };

  const agregarPictograma = (pic: Pictogram) => {

    const siguiente = [...seleccionPic, pic];
    actualizarSeleccionPic(siguiente);
    setBusquedaPictograma('');
    setDesplegablePicAbierto(false);
    setError('');

  };
  // Esta funcion permite quitar un pictograma de la lista de selección
  const quitarPictogramaEn = (indice: number) => {

    const siguiente = seleccionPic.filter((_, i) => i !== indice);
    actualizarSeleccionPic(siguiente);

  };

  const darDeAlta = async (e: React.FormEvent) => {

    e.preventDefault();

    // Comprobamos los campos son obligatorios
    if (!nombre.trim()) {

      setExito('');
      setError('El nombre completo es obligatorio');
      return;

    }

    if (rol === 'student') {

      if (metodo === 'pin' && !pinAlumno.trim()) {
        setError('El PIN es obligatorio para el estudiante');
        return;
      }

      if (metodo === 'password' && !passwordAlumno) {

        setError('La contraseña es obligatoria');
        return;

      }

      if (metodo === 'pictogram' && !pictogramas.trim()) {

        setError('Debes indicar los IDs de los pictogramas');
        return;

      }

      if (metodo === 'pattern' && !patronAlumno.trim()) {

        setError('El patrón de desbloqueo es obligatorio.');
        return;

      }

    } else {

      if (!email.trim() || !password) {

        setError('El correo electrónico y la contraseña son obligatorios');
        return;

      }

    }

    // Limpiamos los mensajes anteriores y bloqueamos el formulario mientras el usuario mete los campos 
    setError('');
    setExito('');
    setEnviando(true);

    let cuerpo_peticion: CreateUserRequest;

    if (rol === 'student') {

      let acceso: StudentAccess;

      switch (metodo) {
        case 'pin':
          acceso = { method: 'pin', pin: pinAlumno.trim() };
          break;
        case 'pattern':
          acceso = { method: 'pattern', pattern: patronAlumno.trim() };
          break;
        case 'password':
          acceso = { method: 'password', password: passwordAlumno };
          break;
        case 'pictogram':
          // Convertimos el texto separado por comas en un array de strings con los IDS. filter(Boolean) es para descartar posibles elementos vacíos.
          acceso = { method: 'pictogram', pictograms: pictogramas.split(',').map((id) => id.trim()).filter(Boolean) };
          break;
      }

      cuerpo_peticion = {
        fullName: nombre.trim(),
        role: 'student',
        access: acceso,
      };

    } else {

      cuerpo_peticion = {
        fullName: nombre.trim(),
        role: rol,
        email: email.trim(),
        password: password,
      };

    }

    try {
      // La API solo deja crear usuarios al administrador, por eso va el token de su sesión
      const response = await crearUsuario(sesion.accessToken, cuerpo_peticion);

      // Si la API responde con error, mostramos un mensaje según el código y paramos aquí
      if (!response.ok) {

        if (response.status === 401) {
          setError('Tu sesión ha caducado. Vuelve a entrar');
        } else if (response.status === 403) {

          setError('No tienes permiso para dar de alta usuarios');

        } else if (response.status === 409) {

          setError('Ya existe un usuario con ese correo');

        } else if (response.status === 400) {

          setError('Revisa los datos: alguno no es válido');

        } else if (response.status === 503) {

          setError('Servicio no disponible');

        } else {

          setError('No se pudo dar de alta al usuario');
        }

        return;

      }

      const creado: UserCreated = await response.json();
      setExito(`Usuario creado correctamente: ${creado.fullName}`);

      // Limpiamos los campos tras el éxito
      setNombre('');
      setEmail('');
      setPassword('');
      setPinAlumno('');
      setPatronAlumno('');
      setPasswordAlumno('');
      setPictogramas('');
      setSeleccionPic([]);
      setBusquedaPictograma('');
      setDesplegablePicAbierto(false);

    } catch {

      setError('No se pudo conectar con el servidor');

    } finally {

      // Da igual lo que pase, desbloqueamos el formulario
      setEnviando(false);

    }
  };

  return (
    <div className="relative">
      {/* Cabecera */}
      <div className="mb-[5.1vh] text-left">
        <h2 className="mb-[1.1vh] text-titulo font-bold leading-tight text-black">Alta de usuario</h2>
        <p className="text-subtitulo font-normal italic text-black">Introduce los datos de la persona que va a usar la aplicación</p>
      </div>

      {/* Error y éxito */}
        <div className="mb-[2vh] flex w-full max-w-[520px] min-h-[clamp(56px,7vh,84px)] items-center">
          {error && (
            <div
              role="alert"
              className="w-full rounded-xl border border-red-400 bg-red-100 px-4 py-3 text-[clamp(16px,1.2vw,24px)] font-semibold leading-snug text-red-700"
            >
              {error}
            </div>
          )}

          {exito && (
            <div
              role="status"
              className="w-full rounded-xl border border-green-400 bg-green-100 px-4 py-3 text-[clamp(16px,1.2vw,24px)] font-semibold leading-snug text-green-700"
            >
              {exito}
            </div>
          )}

        </div>

      {/* Formulario */}
      <form onSubmit={darDeAlta} noValidate aria-busy={enviando} className="grid w-[46vw] min-w-[560px] grid-cols-2 gap-x-[3vw] gap-y-[3.2vh]">
        {/* Nombre */}
        <div>
          <label htmlFor="nombre" className={claseLabel}>
            Nombre completo
          </label>
          <input
            id="nombre"
            type="text"
            maxLength={LIMITES.nombre}
            autoComplete="off"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            className={claseInput}
            disabled={enviando}
          />
        </div>

        {/* Correo es solo para el personal (Staff) y los alumnos entra con su método de acceso */}
        {rol !== 'student' && (
          <div>
            <label htmlFor="correo" className={claseLabel}>
              Correo electrónico
            </label>
            <input
              id="correo"
              type="email"
              maxLength={LIMITES.correo}
              autoComplete="off"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={claseInput}
              disabled={enviando}
            />
          </div>
        )}

        {/* Rol */}
        <div>
          <label htmlFor="rol" className={claseLabel}>
            Rol
          </label>
          <select id="rol" value={rol} onChange={(e) => setRol(e.target.value as RolAlta)} className={claseInput} disabled={enviando}>
            {ROLES.map((r) => (
              <option key={r.valor} value={r.valor}>
                {r.etiqueta}
              </option>
            ))}
          </select>
        </div>

        {/* Método de acceso */}
        {rol === 'student' && (
          <div>
            <label htmlFor="metodo" className={claseLabel}>
              Método de acceso
            </label>
            <select id="metodo" value={metodo} onChange={(e) => setMetodo(e.target.value as MetodoAcceso)} className={claseInput} disabled={enviando}>
              {METODOS.map((m) => (
                <option key={m.valor} value={m.valor}>
                  {m.etiqueta}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Contraseña inicial porque el administrador tiene que poder dársela a la persona. Para alumnos es la credencial de su método */}
        <div>
          <label htmlFor="credencial" className={claseLabel}>
            {rol === 'student' ? 'Credencial inicial' : 'Contraseña inicial'}
          </label>
          {rol !== 'student' ? (
            <input
              id="credencial"
              type="text"
              maxLength={LIMITES.password}
              autoComplete="off"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={claseInput}
              disabled={enviando}
            />
          ) : (
            <>
              {metodo === 'pin' && (
                <input
                  id="credencial"
                  type="text"
                  maxLength={LIMITES.pin}
                  placeholder="Ej: 1234"
                  value={pinAlumno}
                  onChange={(e) => setPinAlumno(e.target.value)}
                  className={claseInput}
                  disabled={enviando}
                />
              )}
              {metodo === 'pattern' && (
                <input
                  id="credencial"
                  type="text"
                  maxLength={LIMITES.patron}
                  placeholder="Ej: 0,1,2,5"
                  value={patronAlumno}
                  onChange={(e) => setPatronAlumno(e.target.value)}
                  className={claseInput}
                  disabled={enviando}
                />
              )}
              {metodo === 'password' && (
                <input
                  id="credencial"
                  type="text"
                  maxLength={LIMITES.password}
                  value={passwordAlumno}
                  onChange={(e) => setPasswordAlumno(e.target.value)}
                  className={claseInput}
                  disabled={enviando}
                />
              )}
              {metodo === 'pictogram' && (
                <div ref={contenedorPicRef} className="relative w-full">
                  <input
                    id="credencial"
                    type="text"
                    autoComplete="off"
                    value={busquedaPictograma}
                    onFocus={() => { if (busquedaPictograma.trim().length > 0) setDesplegablePicAbierto(true); }}
                    onChange={(e) => {
                      const valor = e.target.value;
                      setBusquedaPictograma(valor);
                      setDesplegablePicAbierto(valor.trim().length > 0);
                    }}
                    placeholder="Buscar pictograma por nombre..."
                    className={claseInput}
                    disabled={enviando || cargandoCatalogo}
                  />

                  {errorCatalogo && (
                    <p role="alert" className="mt-1.5 text-sm font-semibold text-red-700">
                      {errorCatalogo}
                    </p>
                  )}

                  {desplegablePicAbierto && busquedaPictograma.trim().length > 0 && !cargandoCatalogo && !errorCatalogo && (
                    <ul
                      role="listbox"
                      aria-label="Pictogramas disponibles"
                      className="absolute left-0 right-0 z-30 mt-1 max-h-60 overflow-y-auto rounded-xl border-[1.5px] border-borde bg-white shadow-lg"
                    >
                      {pictogramasFiltrados.length === 0 ? (
                        <li className="px-4 py-2.5 text-[clamp(14px,0.95vw,18px)] italic text-black/70">
                          // Se usa &ldquo y &rdquo para evitar conflictos con las comillas de los atributos HTML/JSX
                          No hay pictogramas que coincidan con &ldquo;{busquedaPictograma}&rdquo;
                        </li>
                      ) : (
                        pictogramasFiltrados.map((pic) => (
                          <li key={pic.id}>
                            <button
                              type="button"
                              onClick={() => agregarPictograma(pic)}
                              className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-[clamp(15px,1vw,20px)] text-black hover:bg-black/5"
                            >
                              {pic.imageUrl && (
                                <img
                                  src={pic.imageUrl}
                                  alt=""
                                  className="size-9 shrink-0 object-contain"
                                />
                              )}
                              <span className="font-medium">{pic.name}</span>
                            </button>
                          </li>
                        ))
                      )}
                    </ul>
                  )}

                  {cargandoCatalogo && desplegablePicAbierto && (
                    <div className="absolute left-0 right-0 z-30 mt-1 rounded-xl border-[1.5px] border-borde bg-white px-4 py-2.5 text-[clamp(14px,0.95vw,18px)] italic text-black/70 shadow-lg">
                      Cargando pictogramas...
                    </div>
                  )}

                  {seleccionPic.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {seleccionPic.map((pic, idx) => (
                        <span
                          key={`${pic.id}-${idx}`}
                          className="inline-flex items-center gap-2 rounded-lg border border-borde bg-white px-3 py-1 text-sm font-medium text-black"
                        >
                          <span>
                            {idx + 1}. {pic.name}
                          </span>
                          <button
                            type="button"
                            onClick={() => quitarPictogramaEn(idx)}
                            aria-label={`Quitar ${pic.name} de la posición ${idx + 1}`}
                            className="font-bold text-red-700 hover:text-red-900"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* Botón Dar de alta */}
        <div className="col-span-1 self-end">
          <button
            type="submit"
            disabled={enviando}
            className="anillo-foco h-[clamp(44px,4.6vh,60px)] w-full rounded-xl border-[1.5px] border-azul-oscuro bg-azul-oscuro text-[clamp(16px,1.05vw,22px)] font-semibold text-white transition-transform hover:-translate-y-0.5 disabled:opacity-50"
          >
            {enviando ? 'Creando...' : 'Dar de alta'}
          </button>
        </div>
      </form>

    </div>
  );
}