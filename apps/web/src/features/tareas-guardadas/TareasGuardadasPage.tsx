import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import type { Pictogram, SessionResponse, TaskTemplate } from '@agenda/shared';
import BotonPictograma from '../../components/ui/BotonPictograma';
import { Bloque, EsqueletoCarga } from '../../components/ui/Esqueleto';
import { ANCHOS_TEXTO } from '../../components/ui/anchosEsqueleto';
import { listarPictogramas } from '../../lib/api/pictograms';
import { eliminarTareaGuardada } from '../../lib/api/templates';
import { destinoTrasLogin } from '../auth/destino';
import { RUTA_NUEVA_TAREA_GUARDADA, rutaEditarTareaGuardada } from './tareasGuardadas';
import { useTareasGuardadas } from './useTareasGuardadas';

// Sin scroll: la lista se pagina con flechas, como el resto de la app. Caben tantas
// filas como permita la altura de la pantalla (y el tamaño de letra); 5 como mucho.
const POR_PAGINA = 5;

const claseBoton =
  'anillo-foco py-1.5 px-3 rounded-2xl border-2 text-gray-900 font-bold text-base shadow-xs transition cursor-pointer active:scale-[0.98] border-gray-900 bg-white/95 hover:bg-white';

function mensajeErrorBorrado(status: number): string {
  if (status === 401) return 'Tu sesión ha caducado. Vuelve a entrar';
  if (status === 404) return 'Esa tarea guardada ya no existe';
  if (status === 503) return 'Servicio no disponible';
  return 'No se pudo borrar la tarea guardada';
}

interface TareasGuardadasPageProps {
  sesion: SessionResponse;
}

/**
 * "Tareas guardadas": la biblioteca de tareas de cada adulto (tutor, profesor,
 * especialista o familiar). Aquí se crean, se modifican y se borran; se usan al
 * añadir una tarea en la agenda del alumno o al asignar tareas desde el panel del tutor.
 */
export default function TareasGuardadasPage({ sesion }: TareasGuardadasPageProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { tareas, cargando, error, recargar } = useTareasGuardadas(sesion);

  const [pagina, setPagina] = useState(0);
  const [porPagina, setPorPagina] = useState(POR_PAGINA);
  const listaRef = useRef<HTMLUListElement>(null);
  const [confirmandoId, setConfirmandoId] = useState<string | null>(null);
  const [borrandoId, setBorrandoId] = useState<string | null>(null);
  const [errorAccion, setErrorAccion] = useState('');
  const [exito, setExito] = useState(() => {
    const estado = location.state as { mensaje?: unknown } | null;
    return typeof estado?.mensaje === 'string' ? estado.mensaje : '';
  });

  // Imágenes de los pictogramas (el catálogo es público)
  const [pictogramas, setPictogramas] = useState<Record<string, Pictogram>>({});
  useEffect(() => {
    let cancelada = false;
    listarPictogramas()
      .then(async (res) => {
        if (cancelada || !res.ok) return;
        const datos: unknown = await res.json();
        if (cancelada || !Array.isArray(datos)) return;
        const mapa: Record<string, Pictogram> = {};
        for (const p of datos as Pictogram[]) mapa[p.id] = p;
        setPictogramas(mapa);
      })
      .catch(() => {});
    return () => {
      cancelada = true;
    };
  }, []);

  const totalPaginas = Math.max(1, Math.ceil(tareas.length / porPagina));
  const paginaSegura = Math.min(pagina, totalPaginas - 1);
  const visibles = useMemo(
    () => tareas.slice(paginaSegura * porPagina, (paginaSegura + 1) * porPagina),
    [tareas, paginaSegura, porPagina],
  );

  // Cuántas filas caben en el hueco que queda entre la cabecera y el botón «Crear»:
  // se mide antes de pintar (y al cambiar el tamaño de la ventana o de la letra),
  // así ninguna fila queda tapada por el botón ni por la paginación.
  useLayoutEffect(() => {
    const lista = listaRef.current;
    if (!lista) return;
    const medir = () => {
      const fila = lista.querySelector('li');
      if (!fila || lista.clientHeight === 0) return;
      const hueco = parseFloat(getComputedStyle(lista).rowGap) || 0;
      const caben = Math.floor((lista.clientHeight + hueco) / (fila.getBoundingClientRect().height + hueco));
      setPorPagina(Math.min(POR_PAGINA, Math.max(1, caben)));
    };
    medir();
    if (typeof ResizeObserver === 'undefined') return;
    const observador = new ResizeObserver(medir);
    observador.observe(lista);
    return () => observador.disconnect();
  }, [cargando, tareas.length]);

  const borrar = async (tarea: TaskTemplate) => {
    setErrorAccion('');
    setExito('');
    setBorrandoId(tarea.id);
    try {
      const response = await eliminarTareaGuardada(sesion.accessToken, tarea.id);
      if (!response.ok) {
        setErrorAccion(mensajeErrorBorrado(response.status));
        return;
      }
      setExito(`Se ha borrado «${tarea.title}». Las tareas que ya asignaste con ella no cambian.`);
      setConfirmandoId(null);
      recargar();
    } catch {
      setErrorAccion('No se pudo conectar con el servidor');
    } finally {
      setBorrandoId(null);
    }
  };

  return (
    <div className="h-screen w-screen overflow-hidden bg-[#F7F4E9] flex flex-col justify-between px-6 py-4">
      <header className="flex items-center justify-between w-full shrink-0 h-24">
        <div className="flex items-center gap-5">
          <img src="/logo-app-sin-fondo.png" alt="AnticipaTuDía" className="w-20 h-20 object-contain shrink-0" />
          <div>
            <h1 className="text-[42px] font-bold text-gray-900 leading-tight">Tareas guardadas</h1>
            <p className="text-lg italic text-gray-800">
              Prepáralas una vez y úsalas al añadir tareas a tus alumnos
            </p>
          </div>
        </div>
        <BotonPictograma
          accion="volver"
          texto="Inicio"
          tamano="pequeno"
          orientacion="horizontal"
          onClick={() => navigate(destinoTrasLogin(sesion) ?? '/')}
          className="anillo-foco px-5 py-2 rounded-2xl border-2 border-[#1B365D] bg-white hover:bg-[#F7F4E9] text-[#1B365D] text-xl font-bold"
        />
      </header>

      <main className="flex-1 min-h-0 max-w-5xl w-full mx-auto flex flex-col gap-3 py-2">
        {errorAccion && (
          <p role="alert" className="rounded-xl border border-red-400 bg-red-100 p-3 text-lg font-medium text-red-700">
            {errorAccion}
          </p>
        )}
        {exito && (
          <p role="status" className="rounded-xl border border-verde-agua bg-verde-agua/40 p-3 text-lg font-medium text-black">
            {exito}
          </p>
        )}

        {cargando ? (
          // Esqueleto con la forma de una página de la lista: pictograma, título, pasos y botones
          <div className="flex-1 min-h-0 overflow-hidden">
          <EsqueletoCarga texto="Cargando tareas guardadas…">
            <ul className="flex max-h-full flex-col gap-3 overflow-hidden">
              {ANCHOS_TEXTO.slice(0, POR_PAGINA).map((ancho) => (
                <li
                  key={ancho}
                  className="flex items-center justify-between gap-3 px-6 py-2.5 rounded-2xl border-2 border-[#4A779D]/30 bg-[#6D9DC5]/15"
                >
                  <div className="min-w-0 flex flex-1 items-center gap-4">
                    <Bloque className="size-pic-lista shrink-0 rounded-xl" />
                    <div className="min-w-0 flex-1">
                      <p className="text-2xl font-bold">
                        <Bloque className={`inline-block h-[0.9em] align-middle ${ancho}`} />
                      </p>
                      <p className="text-lg">
                        <Bloque className="inline-block h-[0.9em] w-[18%] align-middle" />
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <Bloque className="h-[calc(var(--spacing-pic-lista)+1rem)] w-[clamp(110px,9vw,140px)] rounded-2xl" />
                    <Bloque className="h-[calc(var(--spacing-pic-lista)+1rem)] w-[clamp(110px,9vw,140px)] rounded-2xl" />
                  </div>
                </li>
              ))}
            </ul>
          </EsqueletoCarga>
          </div>
        ) : error ? (
          <p role="alert" className="rounded-xl border border-red-400 bg-red-100 p-3 text-lg font-medium text-red-700">
            {error}
          </p>
        ) : tareas.length === 0 ? (
          <div className="flex-1 bg-white/80 border-2 border-dashed border-gray-300 rounded-2xl p-6 flex items-center justify-center text-center">
            <p className="text-2xl font-medium text-gray-700">
              Todavía no tienes tareas guardadas. Pulsa «Crear tarea guardada» abajo.
            </p>
          </div>
        ) : (
          <ul ref={listaRef} className="flex-1 min-h-0 overflow-hidden flex flex-col gap-3" aria-label="Tareas guardadas">
            {visibles.map((tarea) => {
              const pic = tarea.pictogramId ? pictogramas[tarea.pictogramId] : undefined;
              const confirmando = confirmandoId === tarea.id;
              const borrando = borrandoId === tarea.id;
              return (
                <li
                  key={tarea.id}
                  className="shrink-0 flex items-center justify-between gap-3 px-6 py-2.5 rounded-2xl border-2 border-[#4A779D] bg-[#6D9DC5]/40 shadow-sm"
                >
                  <div className="min-w-0 flex items-center gap-4">
                    {pic?.imageUrl && (
                      <img
                        src={pic.imageUrl}
                        alt={pic.name}
                        className="size-pic-lista rounded-xl object-contain bg-white border-2 border-gray-800 p-1 shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="text-2xl font-bold text-gray-900 truncate">{tarea.title}</p>
                      <p className="text-lg text-gray-800">
                        {tarea.steps.length === 0
                          ? 'Sin pasos'
                          : tarea.steps.length === 1
                            ? '1 paso'
                            : `${tarea.steps.length} pasos`}
                      </p>
                    </div>
                  </div>

                  {/* Doble verificación en la propia fila: sin ventanas emergentes */}
                  {confirmando ? (
                    <div className="flex items-center gap-2.5 shrink-0" role="group" aria-label={`Confirmar borrar ${tarea.title}`}>
                      <span className="text-lg font-bold text-gray-900">¿Borrarla?</span>
                      <BotonPictograma
                        accion="si"
                        tamano="pequeno"
                        orientacion="horizontal"
                        aria-label={`Sí, borrar ${tarea.title}`}
                        disabled={borrando}
                        onClick={() => void borrar(tarea)}
                        className={`${claseBoton} border-red-800 bg-red-100 hover:bg-red-200`}
                      />
                      <BotonPictograma
                        accion="no"
                        tamano="pequeno"
                        orientacion="horizontal"
                        aria-label={`No borrar ${tarea.title}`}
                        disabled={borrando}
                        onClick={() => setConfirmandoId(null)}
                        className={claseBoton}
                      />
                    </div>
                  ) : (
                    <div className="flex items-center gap-2.5 shrink-0">
                      <BotonPictograma
                        accion="editar"
                        tamano="pequeno"
                        orientacion="horizontal"
                        aria-label={`Editar ${tarea.title}`}
                        onClick={() =>
                          navigate(rutaEditarTareaGuardada(tarea.id), { state: { tareaGuardada: tarea } })
                        }
                        className={claseBoton}
                      />
                      <BotonPictograma
                        accion="borrar"
                        tamano="pequeno"
                        orientacion="horizontal"
                        aria-label={`Borrar ${tarea.title}`}
                        onClick={() => {
                          setErrorAccion('');
                          setExito('');
                          setConfirmandoId(tarea.id);
                        }}
                        className={claseBoton}
                      />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        {totalPaginas > 1 && (
          <div className="shrink-0 flex items-center justify-center gap-6">
            <div className="w-44 flex justify-end">
              {paginaSegura > 0 && (
                <BotonPictograma
                  accion="anterior"
                  tamano="pequeno"
                  orientacion="horizontal"
                  onClick={() => setPagina(paginaSegura - 1)}
                  className={claseBoton}
                />
              )}
            </div>
            <span className="text-lg font-semibold text-gray-800 whitespace-nowrap">
              Página {paginaSegura + 1} de {totalPaginas}
            </span>
            <div className="w-44 flex justify-start">
              {paginaSegura < totalPaginas - 1 && (
                <BotonPictograma
                  accion="siguiente"
                  tamano="pequeno"
                  orientacion="horizontal"
                  onClick={() => setPagina(paginaSegura + 1)}
                  className={claseBoton}
                />
              )}
            </div>
          </div>
        )}
      </main>

      <footer className="relative flex items-center justify-center shrink-0 h-16">
        <BotonPictograma
          accion="anadir"
          texto="Crear tarea guardada"
          orientacion="horizontal"
          tamano="pequeno"
          onClick={() => navigate(RUTA_NUEVA_TAREA_GUARDADA)}
          className="anillo-foco px-8 py-2.5 rounded-2xl bg-[#1B365D] hover:bg-[#132744] text-white text-2xl font-extrabold border-2 border-[#C69738] ring-4 ring-[#FBE7B4] shadow-lg transition cursor-pointer [&>img]:rounded-full [&>img]:bg-[#FBE7B4] [&>img]:p-1"
        />
      </footer>
    </div>
  );
}
