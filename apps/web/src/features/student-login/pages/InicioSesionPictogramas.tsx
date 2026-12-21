import PanelLateral from '../../../components/layout/PanelLateral';
import { PictogramaNavegacion } from '../../../components/ui/BotonPictograma';
import BotonAccesibilidad from '../../accessibility/BotonAccesibilidad';
import { useState, useEffect } from 'react';
import type { SessionResponse, Pictogram } from '@agenda/shared';
import { loginAlumno } from '../../../lib/api/auth';
import { listarPictogramasAlumno } from '../../../lib/api/pictograms';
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
            const ayuda = await obtenerMensajeAyudaLogin('pictogramas', siguienteFallo);
            // El aviso y el mensaje de ayuda se muestran a la vez: antes el aviso rojo
            // asomaba un instante mientras se cargaba la ayuda.
            setError('Secuencia incorrecta');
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
      <main className="relative flex min-h-dvh w-[62%] flex-col overflow-y-auto bg-crema">
        {/* Botón Volver */}
        <button
          className="anillo-foco absolute top-[6.3vh] left-[4vw] flex size-[clamp(72px,6vw,112px)] items-center justify-center rounded-full border-2 border-borde bg-transparent text-borde transition-[transform,background-color] duration-200 ease-[ease] hover:-translate-x-[3px] hover:bg-black/5"
          onClick={onVolver}
          aria-label="Volver a la selección de rol"
        >
          <PictogramaNavegacion accion="volver" className="size-[80%]! rounded-full" />
        </button>

        <BotonAccesibilidad />

        {/* Bloque central: pl alinea con el HIFI y pt lo baja un poco respecto al centro, como en el HIFI */}
        <div className="flex flex-col pl-[9.2vw] pt-[5.2vh] pb-[2.5vh]">
          {/* Cabecera: text-titulo y text-subtitulo escalan con el botón de accesibilidad */}
          <div className="mb-[2.4vh] text-left">
            <h2 className="mb-[0.6vh] text-titulo font-bold leading-tight text-black">
              Confirma que eres tú
            </h2>
            <p className="text-subtitulo font-normal italic text-black">
              Usa el método de acceso que te resulte más cómodo
            </p>
          </div>

          {/* Pictogramas */}
          {cargando_pictogramas ? (
            <p className="text-subtitulo italic text-black">Cargando pictogramas...</p>
          ) : pictogramas.length === 0 ? null : (
            <div className="grid w-full max-w-[620px] grid-cols-3 gap-x-[2.2vw] gap-y-[0.7vh]">
              {pictogramas.map((pic) => {
                const indice = seleccion.indexOf(pic.id);
                const orden = indice !== -1 ? indice + 1 : null;
                const bloqueadoPorLimite = limiteAlcanzado && indice === -1;

                return (
                  <div key={pic.id} className="flex flex-col items-center">
                    <div
                      className="mb-[0.2vh] flex h-[2.2vh] items-end text-subtitulo font-normal leading-none text-black"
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
                      className="anillo-foco flex aspect-square w-[clamp(74px,7.6vw,108px)] shrink-0 items-center justify-center rounded-xl border border-borde bg-white/60 p-[8%] disabled:cursor-not-allowed disabled:opacity-40"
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

          {/* Sin pictogramas (fallo de carga o alumno sin configurar) el error va aquí */}
          {!cargando_pictogramas && pictogramas.length === 0 && error && (
            <div role="alert" className="w-full max-w-[620px] rounded-xl border border-red-400 bg-red-100 px-3 py-2 text-[clamp(14px,1vw,18px)] font-semibold leading-snug text-red-700">
              {error}
            </div>
          )}

          {/* Verificación de selección y mensajes (debajo de los pictogramas, en flujo normal, sin pop-up) */}
          {!cargando_pictogramas && pictogramas.length > 0 && (
            <div className="mt-[1.4vh] flex w-full max-w-[620px] shrink-0 flex-col gap-2">
              <div className="flex min-h-[42px] flex-col justify-center gap-2">
                {seleccion.length > 0 && !verificando && (
                  <button
                    type="button"
                    onClick={borrarSeleccion}
                    disabled={seleccion.length === 0 || verificando}
                    className="anillo-foco inline-flex min-h-[42px] w-fit items-center gap-3 rounded-xl border-2 border-azul-oscuro bg-transparent px-5 py-2 text-boton font-bold text-azul-oscuro transition-colors hover:bg-azul-oscuro/10 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <PictogramaNavegacion accion="borrar" tamano="pequeno" className="rounded-md bg-white" />
                    Borrar selección
                  </button>
                )}
                {verificando && (
                  <p role="status" className="anillo-foco inline-flex min-h-[42px] w-fit items-center gap-3 rounded-xl border-2 border-azul-oscuro bg-transparent px-5 py-2 text-boton font-bold text-azul-oscuro transition-colors hover:bg-azul-oscuro/10 disabled:cursor-not-allowed disabled:opacity-40">
                    Comprobando secuencia...
                  </p>
                )}
              </div>

              {/* Error y aviso de espera */}
              <div className="flex w-full flex-col items-center gap-2">
                {/* Con 401 ya se muestra el mensaje de ayuda: no se repite el aviso */}
                {error && !ayudaLogin && (
                  <div role="alert" className="w-full rounded-xl border border-red-400 bg-red-100 px-3 py-2 text-[clamp(14px,1vw,18px)] font-semibold leading-snug text-red-700">
                    {error}
                  </div>
                )}
                {ayudaLogin ? (
                  <div className="w-full origin-top scale-[0.82] sm:scale-[0.88]">
                    <MensajeRefuerzo
                      variante="ayuda"
                      titulo={ayudaLogin.titulo}
                      descripcion={ayudaLogin.descripcion}
                      pictogramaSrc={ayudaLogin.pictogramaSrc}
                      pictogramaAlt={ayudaLogin.pictogramaAlt}
                      textoBoton={ayudaLogin.textoBoton}
                      iconoBoton={ayudaLogin.iconoBoton}
                      onAccion={() => {
                        setAyudaLogin(null);
                        setError('');
                        setSeleccion([]);
                      }}
                    />
                  </div>
                ) : espera.bloqueado ? (
                  <div
                    role="status"
                    className="w-full rounded-xl border border-amber-500 bg-amber-100 px-3 py-2 text-[clamp(14px,1vw,18px)] font-semibold leading-snug text-amber-900"
                  >
                    Espera unos segundos antes de volver a intentarlo.
                  </div>
                ) : null}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}