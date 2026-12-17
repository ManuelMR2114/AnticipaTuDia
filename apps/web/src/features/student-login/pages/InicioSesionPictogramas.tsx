import PanelLateral from '../../../components/layout/PanelLateral';
import BotonAccesibilidad from '../../accessibility/BotonAccesibilidad';
import { useState, useEffect, useMemo } from 'react';
import type { SessionResponse, Pictogram } from '@agenda/shared';
import { loginAlumno } from '../../../lib/api/auth';
import { listarPictogramasAlumno } from '../../../lib/api/pictograms';
import { filtrarPictogramas } from '../../../lib/api/pictograms';
import { useEsperaIntentos } from '../intentos';
import { MensajeRefuerzo } from '../../../components/ui/MensajeRefuerzo';
import { obtenerMensajeAyudaLogin, type AyudaLoginEstudiante, } from '../mensajesAyudaLogin';

// El maximo de pictogramas que el alumno puede tener configurados. Si tiene más, se bloquea para que no pueda poner más.
const MAX_PICTOGRAMAS = 3;

interface InicioSesionPictogramasProps {
  // Alumno elegido en "¿Quién eres?"
  estudiante: { id: string };
  onVolver: () => void;
  onLoginExitoso: (sessionData: SessionResponse) => void;
}

export default function InicioSesionPictogramas({
  estudiante,
  onVolver,
  onLoginExitoso,
}: InicioSesionPictogramasProps) {

  // Pictogramas que se pintan en pantalla
  const [pictogramas, setPictogramas] = useState<Pictogram[]>([]);
  // Ids en el orden en que el alumno los va seleccionando
  const [seleccion, setSeleccion] = useState<string[]>([]);
  // Texto para filtrar pictogramas en tiempo real
  const [busqueda, setBusqueda] = useState('');
  // Mensaje de error
  const [error, setError] = useState('');
  // Esperamos a la API a que carge los pictogramas, esto es si es toma valor true.
  const [cargando_pictogramas, setCargando_pictogramas] = useState(true);
  // Bloquea los botones para evitar envíos dobles, toma el valor true mientras la API comprueba la contraseña metida de pictogramas.
  const [verificando, setVerificando] = useState(false);
  const espera = useEsperaIntentos();

  const [ayudaLogin, setAyudaLogin] = useState<AyudaLoginEstudiante | null>(null);
  const [fallosSecuencia, setFallosSecuencia] = useState(0);
  
 // Usamos useEffect para que la primera vez que se carga la pantalla, se cargen los pictogramas.

  useEffect(() => {
    const cargarPictogramas = async () => {

      // Mientras se cargan los pictogramas, mostramos el mensaje "Cargando pictogramas..." y bloqueamos los botones.
      setCargando_pictogramas(true);
      setError('');

      try {
          const response = await listarPictogramasAlumno(estudiante.id);

          // Si la API falla, avisamos y salimos
          if (!response.ok) {

            setError('No se pudieron cargar los pictogramas');
            return;

          }
          // Obtenemos los pictogramas de la respuesta
          const data: Pictogram[] = await response.json();

          // Si el alumno no tiene pictogramas no puede entrar
          if (data.length === 0) {

            setError('Este alumno no tiene pictogramas configurados');
            return;
          }
          // La API ya los devuelve ordenados por sort_order
          setPictogramas(data);

        } catch {

          setError('No se pudo conectar con el servidor');

        } finally {
          // Da igual lo que pase, dejamos de mostrar "Cargando" poniendo a false
          setCargando_pictogramas(false);
        }

    };
    cargarPictogramas();
  }, [estudiante.id]);

  const pictogramasFiltrados = useMemo(
    () => filtrarPictogramas(pictogramas, busqueda),
    [pictogramas, busqueda],
  );

  const limiteAlcanzado = seleccion.length >= MAX_PICTOGRAMAS;
  
  const elegirPictograma = async (id: string) => {
    // Si ya está elegido o se está comprobando, lo ignoramos
    if (verificando || espera.bloqueado || seleccion.includes(id) || limiteAlcanzado ) {

      return;

    }

    // Quitamos el error anterior y guardamos el pictograma en el orden en que se toca
    setError('');

    // Usamos este array para gestionar el orden en el que el estudiante va seleccionando los pictogramas.
    // Copia todos los pictogramas que el alumno ya había seleccionado antes y añade al final el id del pictograma que el alumno acaba de seleccionar ahora mismo.
    // Esto es gracias a la funcion concat que realiza el concatenamiento y devuelve un nuevo array.
    const nuevaSeleccion = seleccion.concat(id);
    setSeleccion(nuevaSeleccion);

    // Mientras falten pictogramas, solo guardamos el orden y esperamos al siguiente
    if (nuevaSeleccion.length < MAX_PICTOGRAMAS) {

      return;

    }

    // Convertimos los pictogramas tocados en contraseña. Tocar un pictograma equivale a teclear su id.
    const password = nuevaSeleccion.join('|');
    // Una vez este la contrasena completa (no se sabe si esta bien o mal), se manda a la API para verificar.
    setVerificando(true);
    try {

        const response = await loginAlumno(estudiante.id, password);

      if (!response.ok) {
        if (response.status === 401) {
            const siguienteFallo = fallosSecuencia + 1;
            setFallosSecuencia(siguienteFallo);
            espera.registrarFallo();
            setError('Secuencia incorrecta');
            const ayuda = await obtenerMensajeAyudaLogin('pictogramas', siguienteFallo);
            setAyudaLogin(ayuda);

        } else if (response.status === 429) {
            espera.registrarBloqueoServidor();
            setError('Demasiados intentos. Espera un momento.');

        } else if (response.status === 503){ 
            
            setError('Servicio no disponible');

        } else {

            setError('Error al iniciar sesión');
        }

        // Vaciamos la selección para que pueda volver a intentarlo desde cero
        setSeleccion([]);
        return;
      }

      // Su el login es correcto entonces avisamos a App con la sesión para cambiar de pantalla
      const sessionData: SessionResponse = await response.json();
      onLoginExitoso(sessionData);

    } catch {

      setError('No se pudo conectar con el servidor');
      setSeleccion([]);

    } finally {

      // Da igual lo que pase, desbloqueamos los botones poniendo false
      setVerificando(false);
    }
  };

  // Vaciamos la selección para empezar la secuencia de nuevo
  const borrarSeleccion = () => {
    setSeleccion([]);
    setError('');
  };

  return (
    <div className="flex min-h-screen w-full">
      {/* Panel izquierda */}
      <PanelLateral />

      {/* Zona derecha */}
      <main className="relative flex h-dvh w-[62%] flex-col overflow-hidden bg-crema">
        {/* Botón Volver */}
        <button
          className="anillo-foco absolute top-[6.3vh] left-[4vw] flex size-[clamp(56px,4.5vw,90px)] items-center justify-center rounded-full border-2 border-borde bg-transparent text-borde transition-[transform,background-color] duration-200 ease-[ease] hover:-translate-x-[3px] hover:bg-black/5"
          onClick={onVolver}
          aria-label="Volver a la selección de rol"
        >
          <svg
            className="size-[52%]"
            viewBox="0 0 48 48"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M40 24H8M20 12L8 24l12 12" />
          </svg>
        </button>

        <BotonAccesibilidad />

        {/* Bloque central: pl alinea con el HIFI y pt lo baja un poco respecto al centro, como en el HIFI */}
        <div className="flex h-full min-h-0 flex-col pl-[9.2vw] pt-[8.9vh] pb-[2vh]">
          {/* Cabecera: text-titulo y text-subtitulo escalan con el botón de accesibilidad */}
          <div className="mb-[4.9vh] text-left">
            <h2 className="mb-[1.1vh] text-titulo font-bold leading-tight text-black">
              Confirma que eres tú
            </h2>
            <p className="text-subtitulo font-normal italic text-black">
              Usa el método de acceso que te resulte más cómodo
            </p>
          </div>

           {/* Error y aviso de espera */}
            <div className="mb-[2vh] flex w-full max-w-[560px] shrink-0 flex-col items-center gap-2">
              {/* Con 401 ya se muestra el mensaje de ayuda: no se repite el aviso */}
            {error && !ayudaLogin && (
                <div role="alert" className="w-full rounded-xl border border-red-400 bg-red-100 px-4 py-3 text-[clamp(16px,1.2vw,24px)] font-semibold leading-snug text-red-700">
                  {error}
                </div>
              )}
              {ayudaLogin ? (
                <MensajeRefuerzo
                  variante="ayuda"
                  titulo={ayudaLogin.titulo}
                  descripcion={ayudaLogin.descripcion}
                  pictogramaSrc={ayudaLogin.pictogramaSrc}
                  pictogramaAlt={ayudaLogin.pictogramaAlt}
                  textoBoton={ayudaLogin.textoBoton}
                  onAccion={() => {
                    setAyudaLogin(null);
                    setError('');
                    setSeleccion([]);
                  }}
                />
              ) : espera.bloqueado ? (
                <div
                  role="status"
                  className="w-full rounded-xl border border-amber-500 bg-amber-100 px-4 py-3 text-[clamp(16px,1.2vw,24px)] font-semibold leading-snug text-amber-900"
                >
                  Espera unos segundos antes de volver a intentarlo.
                </div>
              ) : error ? (
                <div
                  role="alert"
                  className="w-full rounded-xl border border-red-400 bg-red-100 px-4 py-3 text-[clamp(16px,1.2vw,24px)] font-semibold leading-snug text-red-700"
                >
                  {error}
                </div>
              ) : null}
            </div>

          {/* Filtro por nombre de pictograma */}
          {!cargando_pictogramas && pictogramas.length > 0 && (
            <div className="flex w-full max-w-[600px] flex-col gap-2">
              <label
                htmlFor="buscar-pictograma"
                className=" block text-[clamp(15px,1vw,20px)] font-semibold text-black"
              >
                Buscar pictograma
              </label>

              <div className="flex gap-2">
                <input
                  id="buscar-pictograma"
                  type="text"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="Ej. Pan..."
                  className="anillo-foco w-full rounded-xl border border-borde bg-white px-4 py-2.5 text-[clamp(15px,1vw,20px)] text-black"
                />
                {busqueda && (
                  <button
                    type="button"
                    onClick={() => setBusqueda('')}
                    className="anillo-foco rounded-xl border border-borde bg-transparent px-4 py-2.5 text-[clamp(14px,0.95vw,18px)] font-semibold text-black hover:bg-black/5"
                  >
                    Limpiar
                  </button>
                )}

                {seleccion.length > 0 && !verificando && (
                  <button
                    type="button"
                    onClick={borrarSeleccion}
                    disabled={seleccion.length === 0 || verificando}
                    className="anillo-foco inline-flex min-h-[48px] items-center gap-3 rounded-xl border-2 border-azul-oscuro bg-transparent px-6 py-3 text-boton font-bold text-azul-oscuro transition-colors hover:bg-azul-oscuro/10 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-[1.3em] shrink-0" aria-hidden="true">
                      <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M10 11v6M14 11v6" />
                    </svg>
                    Borrar selección
                  </button>
                )}
                {verificando && (
                  <p role="status" className="anillo-foco inline-flex min-h-[48px] items-center gap-3 rounded-xl border-2 border-azul-oscuro bg-transparent px-6 py-3 text-boton font-bold text-azul-oscuro transition-colors hover:bg-azul-oscuro/10 disabled:cursor-not-allowed disabled:opacity-40">
                    Comprobando secuencia...
                  </p>
                )}

                
              </div>
              
            </div>
          )}

          {/* Pictogramas */}
          {cargando_pictogramas ? (
            <p className="text-subtitulo italic text-black">Cargando pictogramas...</p>
          ) : pictogramas.length === 0 ? null : pictogramasFiltrados.length === 0 ? (
            <p className="text-subtitulo italic text-black">
              No hay pictogramas que coincidan con &ldquo;{busqueda}&rdquo;.
            </p>
          ) : (

            <div className="mt-[2vh] grid min-h-0 w-full max-w-full flex-1 grid-cols-3 auto-rows-fr gap-x-[2.5vw] gap-y-[1.4vh]">
                {pictogramasFiltrados.map((pic) => {
                  const indice = seleccion.indexOf(pic.id);
                  const orden = indice !== -1 ? indice + 1 : null;
                  const bloqueadoPorLimite = limiteAlcanzado && indice === -1;

                  return (
                    <div key={pic.id} className="flex min-h-0 flex-col items-center justify-end">
                      <div
                        className="mb-[0.4vh] flex h-[3.2vh] items-end text-subtitulo font-normal leading-none text-black"
                        aria-hidden="true"
                      >
                        {orden}
                      </div>

                      <button
                        type="button"
                        onClick={() => elegirPictograma(pic.id)}
                        disabled={verificando || espera.bloqueado || bloqueadoPorLimite}
                        aria-pressed={indice !== -1}
                        aria-label={orden ? `${pic.name}, elegido en posición ${orden}` : pic.name}
                        className="anillo-foco flex aspect-square h-[88%] max-h-full max-w-full items-center justify-center rounded-xl border border-borde bg-white/60 p-[4%] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {pic.imageUrl ? (
                          <img src={pic.imageUrl} alt="" className="size-full object-contain" />
                        ) : (
                          <span className="text-subtitulo font-bold text-black">{pic.name}</span>
                        )}
                      </button>
                    </div>
                  );
                })}
            </div>
          )}

        </div>
      </main>
    </div>
  );
}